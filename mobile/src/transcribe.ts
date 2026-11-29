import type { WhisperContext } from 'whisper.rn';

export type Segment = { text: string; t0: number; t1: number };

export type TranscribeHandlers = {
  onProgress?: (progress: number) => void;
  onSegments?: (segments: Segment[]) => void;
};

/** Transcreve um WAV 16 kHz com progresso e segmentos (t0/t1 em ms). */
export function transcribeWav(
  whisper: WhisperContext,
  path: string,
  language: string | undefined,
  handlers: TranscribeHandlers = {},
) {
  let latest: Segment[] = [];
  const { promise, stop } = whisper.transcribe(path, {
    language,
    // Temperatura 0 evita variação entre execuções; 4 threads é o melhor equilíbrio
    // nos big.LITTLE (mais threads que isso piora em aparelhos como o A32).
    temperature: 0,
    maxThreads: 4,
    onProgress: (p) => handlers.onProgress?.(Math.max(0, Math.min(100, p))),
    onNewSegments: (res) => {
      // whisper.cpp devolve os tempos em centésimos de segundo (10 ms) — convertemos para ms.
      latest = res.segments.map((s) => ({ text: s.text, t0: s.t0 * 10, t1: s.t1 * 10 }));
      handlers.onSegments?.(latest);
    },
  });
  return { promise, stop, getSegments: () => latest };
}

export function segmentsToText(segments: Segment[]): string {
  return segments
    .map((s) => s.text.trim())
    .filter(Boolean)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function clock(ms: number, withMillis = false): string {
  const total = Math.max(0, Math.round(ms));
  const h = Math.floor(total / 3_600_000);
  const m = Math.floor((total % 3_600_000) / 60_000);
  const s = Math.floor((total % 60_000) / 1000);
  const rest = total % 1000;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  const base = h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
  return withMillis ? `${base}.${String(rest).padStart(3, '0')}` : base;
}

/** Texto com marcação de tempo por trecho: [00:12] fala... */
export function segmentsToTimestamped(segments: Segment[]): string {
  return segments
    .filter((s) => s.text.trim())
    .map((s) => `[${clock(s.t0)}] ${s.text.trim()}`)
    .join('\n');
}

/** SRT com tempos reais. */
export function segmentsToSrt(segments: Segment[]): string {
  const lines = segments.filter((s) => s.text.trim());
  return lines
    .map((s, i) => `${i + 1}\n${clock(s.t0, true).replace('.', ',')} --> ${clock(s.t1, true).replace('.', ',')}\n${s.text.trim()}\n`)
    .join('\n');
}
