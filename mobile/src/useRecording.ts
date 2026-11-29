import { useCallback, useRef, useState } from 'react';
import { Audio } from 'expo-av';
import RNFS from 'react-native-fs';
import LiveAudioStream from '@fugood/react-native-audio-pcm-stream';
import { appendPcm, base64ByteLength, chunkPeak, createWav, finishWav, WAV_SAMPLE_RATE } from './wavFile';

export type LangOption = 'pt' | 'en' | 'auto';

export type RecordingResult = { path: string; durationMs: number; peak: number };

const STOP_TIMEOUT_MS = 4000;

/** Captura PCM cru (16 kHz mono) e grava um WAV válido para o whisper.cpp. */
export function useRecording() {
  const [isRecording, setIsRecording] = useState(false);
  const pathRef = useRef<string | null>(null);
  const bytesRef = useRef(0);
  const peakRef = useRef(0);
  const startedAtRef = useRef(0);
  const writeQueue = useRef<Promise<void>>(Promise.resolve());
  const subscription = useRef<{ remove(): void } | null>(null);

  const start = useCallback(async () => {
    try {
      await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });

      const path = `${RNFS.DocumentDirectoryPath}/recording_${Date.now()}.wav`;
      pathRef.current = path;
      bytesRef.current = 0;
      peakRef.current = 0;
      writeQueue.current = Promise.resolve();
      await createWav(path);

      LiveAudioStream.init({
        sampleRate: WAV_SAMPLE_RATE,
        channels: 1,
        bitsPerSample: 16,
        audioSource: 6, // VOICE_RECOGNITION
        bufferSize: 4096,
      });

      subscription.current = LiveAudioStream.on('data', (chunk) => {
        if (!chunk) return;
        bytesRef.current += base64ByteLength(chunk);
        const peak = chunkPeak(chunk);
        if (peak > peakRef.current) peakRef.current = peak;
        writeQueue.current = writeQueue.current
          .then(() => appendPcm(path, chunk))
          .catch((e) => console.error('Erro ao gravar áudio:', e));
      });

      LiveAudioStream.start();
      startedAtRef.current = Date.now();
      setIsRecording(true);
      console.log('[rec] iniciada');
    } catch (e) {
      console.error('Erro ao iniciar gravação:', e);
      setIsRecording(false);
      throw e;
    }
  }, []);

  const stop = useCallback(async (): Promise<RecordingResult | null> => {
    const path = pathRef.current;
    if (!path) return null;
    console.log('[rec] parando…');
    setIsRecording(false);

    try {
      await Promise.race([
        LiveAudioStream.stop(),
        new Promise((resolve) => setTimeout(resolve, STOP_TIMEOUT_MS)),
      ]);
    } catch (e) {
      console.warn('[rec] stop falhou, seguindo com o áudio já gravado:', e);
    }

    subscription.current?.remove();
    subscription.current = null;
    await writeQueue.current;

    const dataBytes = bytesRef.current;
    pathRef.current = null;
    if (dataBytes === 0) {
      console.warn('[rec] nenhum bloco de áudio recebido');
      return null;
    }

    await finishWav(path, dataBytes);
    const durationMs = (dataBytes / (WAV_SAMPLE_RATE * 2)) * 1000;
    console.log(`[rec] pronto: ${(dataBytes / 1024).toFixed(0)} KB, ${(durationMs / 1000).toFixed(1)}s`);
    console.log(`[rec] pico: ${peakRef.current}`);
    return { path, durationMs, peak: peakRef.current };
  }, []);

  return { isRecording, start, stop };
}
