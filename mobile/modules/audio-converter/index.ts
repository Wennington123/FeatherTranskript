import { requireOptionalNativeModule } from 'expo';

export type DecodeResult = { path: string; durationMs: number };

const Native = requireOptionalNativeModule<{ decodeToWav(sourceUri: string, targetPath: string): Promise<DecodeResult> }>(
  'AudioConverter',
);

export const isDecoderAvailable = Native != null;

/** Converte qualquer áudio do Android para WAV PCM 16 kHz mono. */
export async function decodeToWav(sourceUri: string, targetPath: string): Promise<DecodeResult> {
  if (!Native) throw new Error('Decodificador de áudio indisponível neste build.');
  return Native.decodeToWav(sourceUri, targetPath);
}
