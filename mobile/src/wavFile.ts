/**
 * Monta um arquivo WAV (PCM 16 bits, mono, 16 kHz) a partir dos blocos
 * base64 emitidos pelo stream de áudio — o formato que o whisper.cpp espera.
 */
import RNFS from 'react-native-fs';

export const WAV_SAMPLE_RATE = 16000;
export const WAV_CHANNELS = 1;
export const WAV_BITS = 16;

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

export function bytesToBase64(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const b1 = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const b2 = i + 2 < bytes.length ? bytes[i + 2] : 0;
    out += B64[b0 >> 2];
    out += B64[((b0 & 3) << 4) | (b1 >> 4)];
    out += i + 1 < bytes.length ? B64[((b1 & 15) << 2) | (b2 >> 6)] : '=';
    out += i + 2 < bytes.length ? B64[b2 & 63] : '=';
  }
  return out;
}

/** Decodifica base64 em bytes (o Hermes não garante atob). */
export function base64ToBytes(b64: string): Uint8Array {
  const clean = b64.replace(/[^A-Za-z0-9+/]/g, '');
  const out = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let o = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const c0 = B64.indexOf(clean[i]);
    const c1 = B64.indexOf(clean[i + 1]);
    const c2 = B64.indexOf(clean[i + 2]);
    const c3 = B64.indexOf(clean[i + 3]);
    if (c1 < 0) break;
    const n = (c0 << 18) | (c1 << 12) | ((c2 < 0 ? 0 : c2) << 6) | (c3 < 0 ? 0 : c3);
    out[o++] = (n >> 16) & 0xff;
    if (c2 >= 0) out[o++] = (n >> 8) & 0xff;
    if (c3 >= 0) out[o++] = n & 0xff;
  }
  return out.subarray(0, o);
}

/** Pico absoluto (0–32767) de um bloco PCM 16-bit little-endian em base64. */
export function chunkPeak(b64: string): number {
  const bytes = base64ToBytes(b64);
  let peak = 0;
  for (let i = 0; i + 1 < bytes.length; i += 2) {
    const sample = (bytes[i] | (bytes[i + 1] << 8)) << 16 >> 16;
    const abs = Math.abs(sample);
    if (abs > peak) peak = abs;
  }
  return peak;
}

/** Tamanho em bytes de um bloco base64 (ignora padding). */
export function base64ByteLength(b64: string): number {
  const pad = b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0;
  return (b64.length / 4) * 3 - pad;
}

function header(dataBytes: number): Uint8Array {
  const byteRate = (WAV_SAMPLE_RATE * WAV_CHANNELS * WAV_BITS) / 8;
  const blockAlign = (WAV_CHANNELS * WAV_BITS) / 8;
  const h = new Uint8Array(44);
  const view = new DataView(h.buffer);
  const ascii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i += 1) h[offset + i] = text.charCodeAt(i);
  };
  ascii(0, 'RIFF');
  view.setUint32(4, 36 + dataBytes, true);
  ascii(8, 'WAVE');
  ascii(12, 'fmt ');
  view.setUint32(16, 16, true); // tamanho do bloco fmt
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, WAV_CHANNELS, true);
  view.setUint32(24, WAV_SAMPLE_RATE, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, WAV_BITS, true);
  ascii(36, 'data');
  view.setUint32(40, dataBytes, true);
  return h;
}

/** Cria o arquivo com cabeçalho vazio (tamanhos corrigidos no final). */
export async function createWav(path: string): Promise<void> {
  await RNFS.writeFile(path, bytesToBase64(header(0)), 'base64');
}

/** Anexa um bloco PCM cru (já em base64). */
export async function appendPcm(path: string, chunkBase64: string): Promise<void> {
  await RNFS.appendFile(path, chunkBase64, 'base64');
}

/** Reescreve os campos de tamanho do cabeçalho com o total gravado. */
export async function finishWav(path: string, dataBytes: number): Promise<void> {
  const h = header(dataBytes);
  await RNFS.write(path, bytesToBase64(h.slice(4, 8)), 4, 'base64');
  await RNFS.write(path, bytesToBase64(h.slice(40, 44)), 40, 'base64');
}
