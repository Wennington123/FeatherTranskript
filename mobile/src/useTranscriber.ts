import { useCallback, useEffect, useRef, useState } from 'react';
import type { WhisperContext } from 'whisper.rn';
import { transcribeWav, type Segment } from './transcribe';
import type { LangOption } from './useRecording';
import { t } from './i18n';

export function useTranscriber() {
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [segments, setSegments] = useState<Segment[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const stopRef = useRef<(() => Promise<void>) | null>(null);
  const startedAtRef = useRef(0);

  useEffect(() => {
    if (!isTranscribing) return;
    const id = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startedAtRef.current) / 1000));
    }, 500);
    return () => clearInterval(id);
  }, [isTranscribing]);

  const run = useCallback(
    async (whisper: WhisperContext, wavPath: string, lang: LangOption): Promise<Segment[]> => {
      setIsTranscribing(true);
      startedAtRef.current = Date.now();
      setElapsed(0);
      setProgress(0);
      setSegments([]);
      setError(null);
      console.log('[whisper] transcrevendo', wavPath);
      try {
        const job = transcribeWav(whisper, wavPath, lang === 'auto' ? undefined : lang, {
          onProgress: (p) => setProgress(p),
          onSegments: (s) => setSegments([...s]),
        });
        stopRef.current = job.stop;
        const result = await job.promise;
        const parsed: Segment[] = (result.segments ?? []).map((s) => ({
          text: s.text,
          t0: s.t0 * 10,
          t1: s.t1 * 10,
        }));
        setSegments(parsed);
        console.log(`[whisper] ok: ${parsed.length} trechos`);
        return parsed;
      } catch (e) {
        console.error('[whisper] falhou:', e);
        setError(t('transcriber.error'));
        return [];
      } finally {
        setIsTranscribing(false);
        stopRef.current = null;
      }
    },
    [],
  );

  const cancel = useCallback(async () => {
    await stopRef.current?.();
  }, []);

  const reset = useCallback(() => {
    setSegments([]);
    setProgress(0);
    setError(null);
  }, []);

  return { isTranscribing, progress, elapsed, segments, error, run, cancel, reset };
}
