import * as FileSystem from 'expo-file-system';
import { initWhisper, initWhisperVad, libVersion } from 'whisper.rn';
import type { WhisperContext, WhisperVadContext } from 'whisper.rn';
import { Platform } from 'react-native';
import { t } from './i18n';

export type WhisperModelSize = 'tiny' | 'base' | 'small' | 'medium' | 'large-v3';

// Modelos multilíngue do whisper.cpp (HF: ggerganov/whisper.cpp)
const MODEL_URLS: Record<WhisperModelSize, string> = {
  tiny: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-tiny.bin',
  base: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base.bin',
  small: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-small.bin',
  medium: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-medium.bin',
  'large-v3': 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-large-v3.bin',
};

// O VAD vive no repositório ggml-org/whisper-vad (o antigo ggerganov/whisper.cpp não o hospeda mais).
const VAD_URL =
  'https://huggingface.co/ggml-org/whisper-vad/resolve/main/ggml-silero-v6.2.0.bin';

const MODELS_DIR = `${FileSystem.documentDirectory}models/`;

export function modelFileName(size: WhisperModelSize): string {
  return `ggml-${size}.bin`;
}

export function vadFileName(): string {
  return 'ggml-silero-v6.2.0.bin';
}

async function ensureDir(dir: string) {
  const info = await FileSystem.getInfoAsync(dir);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
  }
}

async function fileSize(path: string): Promise<number> {
  const info = await FileSystem.getInfoAsync(path);
  return info.exists && !info.isDirectory ? info.size ?? 0 : 0;
}

async function downloadFile(url: string, dest: string, onProgress?: (p: number) => void) {
  await ensureDir(MODELS_DIR);
  const downloadResumable = FileSystem.createDownloadResumable(
    url,
    dest,
    {},
    (progress) => {
      if (onProgress && progress.totalBytesExpectedToWrite > 0) {
        onProgress(progress.totalBytesWritten / progress.totalBytesExpectedToWrite);
      }
    },
  );
  const result = await downloadResumable.downloadAsync();
  if (!result || !result.uri) {
    throw new Error(t('engine.downloadFailed'));
  }
  // O servidor pode responder 200 com uma página de erro pequena — nunca aceitar isso como modelo.
  const size = await fileSize(dest);
  if (size < 100 * 1024) {
    await FileSystem.deleteAsync(dest, { idempotent: true });
    throw new Error(t('engine.invalidModelFile'));
  }
  return result.uri;
}

async function getModelPath(size: WhisperModelSize, onProgress?: (p: number) => void) {
  const local = `${MODELS_DIR}${modelFileName(size)}`;
  if ((await fileSize(local)) > 1024 * 1024) return local;
  await FileSystem.deleteAsync(local, { idempotent: true });
  return downloadFile(MODEL_URLS[size], local, onProgress);
}

async function getVadPath(onProgress?: (p: number) => void) {
  const local = `${MODELS_DIR}${vadFileName()}`;
  if ((await fileSize(local)) > 100 * 1024) return local;
  await FileSystem.deleteAsync(local, { idempotent: true });
  return downloadFile(VAD_URL, local, onProgress);
}

export interface LoadedEngine {
  whisper: WhisperContext;
  vad: WhisperVadContext;
  size: WhisperModelSize;
}

export const WhisperEngine = {
  libVersion,

  /** True quando modelo + VAD já estão no aparelho (nenhum download necessário). */
  async isCached(size: WhisperModelSize): Promise<boolean> {
    const model = await fileSize(`${MODELS_DIR}${modelFileName(size)}`);
    const vad = await fileSize(`${MODELS_DIR}${vadFileName()}`);
    return model > 1024 * 1024 && vad > 100 * 1024;
  },

  /**
   * Carrega o modelo. Com `cacheOnly`, não baixa nada: retorna null se não estiver em cache.
   */
  async load(
    size: WhisperModelSize,
    onProgress?: (stage: string, p: number) => void,
    options: { cacheOnly?: boolean } = {},
  ): Promise<LoadedEngine | null> {
    if (options.cacheOnly && !(await WhisperEngine.isCached(size))) return null;

    onProgress?.(t('engine.downloadingModel'), 0);
    const whisperPath = await getModelPath(size, (p) => onProgress?.(t('engine.downloadingModel'), p * 0.7));
    onProgress?.(t('engine.downloadingVad'), 0.72);
    const vadPath = await getVadPath((p) => onProgress?.(t('engine.downloadingVad'), 0.72 + p * 0.18));

    onProgress?.(t('engine.loadingIntoMemory'), 0.92);
    const whisper = await initWhisper({ filePath: whisperPath });
    const vad = await initWhisperVad({
      filePath: vadPath,
      useGpu: Platform.OS === 'ios',
      nThreads: 4,
    });
    onProgress?.(t('engine.ready'), 1);
    return { whisper, vad, size };
  },
};
