import { useCallback, useRef, useState } from 'react';
import { Audio } from 'expo-av';
import RNFS from 'react-native-fs';
import LiveAudioStream from '@fugood/react-native-audio-pcm-stream';
import type { WhisperContext } from 'whisper.rn';
import type { WhisperModelSize } from './WhisperEngine';
import { appendPcm, base64ByteLength, createWav, finishWav, WAV_SAMPLE_RATE } from './wavFile';

export type LangOption = 'pt' | 'en' | 'auto';

const MIN_SECONDS = 0.4;

/**
 * Grava PCM cru (16 kHz, mono) e escreve um WAV de verdade — o whisper.cpp
 * não decodifica m4a/AAC do expo-av.
 */
export function useRecording() {
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [result, setResult] = useState('');

  const pathRef = useRef<string | null>(null);
  const bytesRef = useRef(0);
  const writeQueue = useRef<Promise<void>>(Promise.resolve());
  const subscription = useRef<{ remove(): void } | null>(null);

  const start = useCallback(async () => {
    try {
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const path = `${RNFS.DocumentDirectoryPath}/recording_${Date.now()}.wav`;
      pathRef.current = path;
      bytesRef.current = 0;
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
        writeQueue.current = writeQueue.current
          .then(() => appendPcm(path, chunk))
          .catch((e) => console.error('Erro ao gravar áudio:', e));
      });

      LiveAudioStream.start();
      setIsRecording(true);
      setResult('');
    } catch (e) {
      console.error('Erro ao iniciar gravação:', e);
      setIsRecording(false);
    }
  }, []);

  const stopAndTranscribe = useCallback(
    async (whisper: WhisperContext | null, model: WhisperModelSize, lang: LangOption) => {
      const path = pathRef.current;
      if (!path) return;
      setIsRecording(false);
      setIsTranscribing(true);

      try {
        await LiveAudioStream.stop();
        subscription.current?.remove();
        subscription.current = null;
        await writeQueue.current;

        const dataBytes = bytesRef.current;
        await finishWav(path, dataBytes);
        pathRef.current = null;

        if (!whisper) {
          setResult('Modelo não carregado. Aguarde o carregamento e tente novamente.');
          return;
        }
        if (dataBytes < WAV_SAMPLE_RATE * 2 * MIN_SECONDS) {
          setResult('Gravação muito curta — segure alguns segundos antes de parar.');
          return;
        }

        await Audio.setAudioModeAsync({ allowsRecordingIOS: false, playsInSilentModeIOS: true });

        const { promise } = whisper.transcribe(path, {
          language: lang === 'auto' ? undefined : lang,
        });
        const { result: text } = await promise;
        setResult(text?.trim() ?? '');
      } catch (e) {
        console.error('Erro na transcrição:', e);
        setResult('Erro ao transcrever o áudio.');
      } finally {
        setIsTranscribing(false);
      }
    },
    [],
  );

  return { isRecording, isTranscribing, result, start, stopAndTranscribe, setResult };
}
