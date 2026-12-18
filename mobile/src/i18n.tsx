import React, { createContext, useContext, useMemo } from 'react';
import { getLocales, useLocales, type Locale } from 'expo-localization';

export type AppLocale = 'en' | 'pt-BR';

export const SUPPORTED_LOCALES: AppLocale[] = ['en', 'pt-BR'];

const en = {
  'lang.ptBR': 'PT-BR',
  'lang.english': 'English',
  'lang.portuguese': 'Portuguese (Brazil)',
  'lang.detect': 'Detect',
  'lang.chipAuto': '🔍 Auto',
  'lang.chipEnglish': '🇺🇸 English',
  'lang.engineMeta': '{language} · local execution (CPU)',

  'model.tiny': '~75 MB',
  'model.base': '~142 MB',
  'model.small': '~466 MB',
  'model.medium': '~1.5 GB',
  'model.largeV3': '~3 GB',

  'engine.downloadingModel': 'Downloading AI model…',
  'engine.downloadingVad': 'Downloading VAD…',
  'engine.loadingIntoMemory': 'Loading model into memory…',
  'engine.ready': 'Ready!',
  'engine.downloadFailed': 'Could not download the model. Check your connection.',
  'engine.invalidModelFile': 'Invalid model file (incomplete download).',

  'realtime.modelNotLoaded': 'Model not loaded. Wait for it to finish loading and try again.',
  'realtime.errorWith': 'Error: {error}',
  'realtime.startError': 'Could not start live transcription.',
  'transcriber.error': 'Could not transcribe this audio.',

  'home.aboutA11y': 'About the project',
  'home.aboutMessage': 'FeatherTranskript — local transcription with Whisper. GETMEP/UPE project.',
  'home.heroTitle': 'Transcribe audio without leaving your device',
  'home.heroSubtitle': 'Record live, import a file, or transcribe an existing recording — all offline.',
  'home.howToTranscribe': 'How to transcribe',
  'home.modeRecord': 'Record',
  'home.modeLive': 'Live',
  'home.modeImport': 'Import',
  'home.aiModel': 'AI model',
  'home.language': 'Language',
  'home.modelReadyTitle': 'Model {model} ready',
  'home.modelNotLoaded': 'Model not loaded',
  'home.modelReadySnackbar': 'Model {model} ready.',
  'home.preparingModel': 'Preparing model…',
  'home.modelDownloadOnce': 'The download happens once and is cached.',
  'home.loadAiModel': 'Load AI model',
  'home.importAudio': 'Import audio',
  'home.changeFile': 'Change file',
  'home.chooseFile': 'Choose file',
  'home.fileSelected': 'File selected',
  'home.importHelper': 'MP3, M4A, OGG, FLAC, WAV… the audio is converted on the device.',
  'home.transcribeFile': 'Transcribe file',
  'home.starting': 'Starting…',
  'home.savedTo': 'File saved to {path}',
  'home.transcribingEllipsis': 'Transcribing…',
  'home.loadModel': 'Load the model',
  'home.stop': 'Stop',
  'home.recordLive': 'Record live',
  'home.startRecording': 'Start recording',
  'home.editMeanwhile': 'you can edit the text meanwhile',
  'home.transcribingProgress': 'Transcribing · {elapsed}s',
  'home.transcription': 'Transcription',
  'home.word': 'word',
  'home.words': 'words',
  'home.text': 'Text',
  'home.withTimestamps': 'With timestamps',
  'home.timestampsHint': 'Timestamps appear at the end of the transcription.',
  'home.recognizedTextLabel': 'Recognized text (editable)',
  'home.saveTxt': 'Save .txt',
  'home.saveSrt': 'Save .srt',
  'home.supportProject': 'Support the project',
  'home.supportDesc': 'Your Pix keeps development and downloads running.',
  'home.copyPixA11y': 'Copy Pix code',
  'home.pixCopied': 'Pix code copied.',
  'home.copyPixKey': 'Copy Pix key',
  'home.pixTip': 'Random key · use the QR code or copy and paste',
  'home.supportKofi': 'Support on Ko-fi',
  'home.getmepName': 'GETMEP — Study Group on Theoretical and Methodological Issues in Education and Research',
  'home.getmepAffiliation': 'Affiliated with the University of Pernambuco (UPE).',
  'home.footerVersion': 'FeatherTranskript v{version} · OpenAI Whisper (on-device)',

  'home.errMicPermission': 'Microphone permission is required to record.',
  'home.errStartRecording': 'Could not start recording.',
  'home.errNoAudio': 'No audio was captured. Check the microphone.',
  'home.errRecordingTooShort': 'Recording too short — speak for a few seconds.',
  'home.errNoSpeech': 'No speech detected. Check that the microphone is free.',
  'home.errModelNotReady': 'The model is not ready yet.',
  'home.errImportTooShort': 'The file is too short to transcribe.',
  'home.errImportRead': 'Could not read this audio file.',
  'home.retry': 'Retry',
} as const;

export type MessageKey = keyof typeof en;

const ptBR: Record<MessageKey, string> = {
  'lang.ptBR': 'PT-BR',
  'lang.english': 'Inglês',
  'lang.portuguese': 'Português (Brasil)',
  'lang.detect': 'Detectar',
  'lang.chipAuto': '🔍 Automático',
  'lang.chipEnglish': '🇺🇸 Inglês',
  'lang.engineMeta': '{language} · execução local (CPU)',

  'model.tiny': '~75 MB',
  'model.base': '~142 MB',
  'model.small': '~466 MB',
  'model.medium': '~1,5 GB',
  'model.largeV3': '~3 GB',

  'engine.downloadingModel': 'Baixando modelo de IA…',
  'engine.downloadingVad': 'Baixando VAD…',
  'engine.loadingIntoMemory': 'Carregando modelo na memória…',
  'engine.ready': 'Pronto!',
  'engine.downloadFailed': 'Não foi possível baixar o modelo. Verifique sua conexão.',
  'engine.invalidModelFile': 'Arquivo do modelo inválido (download incompleto).',

  'realtime.modelNotLoaded': 'Modelo não carregado. Aguarde o carregamento e tente novamente.',
  'realtime.errorWith': 'Erro: {error}',
  'realtime.startError': 'Erro ao iniciar transcrição ao vivo.',
  'transcriber.error': 'Não foi possível transcrever este áudio.',

  'home.aboutA11y': 'Sobre o projeto',
  'home.aboutMessage': 'FeatherTranskript — transcrição local com Whisper. Projeto GETMEP/UPE.',
  'home.heroTitle': 'Transcreva áudio sem sair do aparelho',
  'home.heroSubtitle': 'Grave ao vivo, importe um arquivo ou transcreva uma gravação — tudo offline.',
  'home.howToTranscribe': 'Como transcrever',
  'home.modeRecord': 'Gravar',
  'home.modeLive': 'Ao vivo',
  'home.modeImport': 'Importar',
  'home.aiModel': 'Modelo de IA',
  'home.language': 'Idioma',
  'home.modelReadyTitle': 'Modelo {model} pronto',
  'home.modelNotLoaded': 'Modelo não carregado',
  'home.modelReadySnackbar': 'Modelo {model} pronto.',
  'home.preparingModel': 'Preparando modelo…',
  'home.modelDownloadOnce': 'O download acontece uma única vez e fica em cache.',
  'home.loadAiModel': 'Carregar modelo de IA',
  'home.importAudio': 'Importar áudio',
  'home.changeFile': 'Trocar arquivo',
  'home.chooseFile': 'Escolher arquivo',
  'home.fileSelected': 'Arquivo selecionado',
  'home.importHelper': 'MP3, M4A, OGG, FLAC, WAV… o áudio é convertido no próprio aparelho.',
  'home.transcribeFile': 'Transcrever arquivo',
  'home.starting': 'Iniciando…',
  'home.savedTo': 'Arquivo salvo em {path}',
  'home.transcribingEllipsis': 'Transcrevendo…',
  'home.loadModel': 'Carregue o modelo',
  'home.stop': 'Parar',
  'home.recordLive': 'Gravar ao vivo',
  'home.startRecording': 'Iniciar gravação',
  'home.editMeanwhile': 'pode editar o texto enquanto isso',
  'home.transcribingProgress': 'Transcrevendo · {elapsed}s',
  'home.transcription': 'Transcrição',
  'home.word': 'palavra',
  'home.words': 'palavras',
  'home.text': 'Texto',
  'home.withTimestamps': 'Com tempos',
  'home.timestampsHint': 'Os tempos aparecem ao final da transcrição.',
  'home.recognizedTextLabel': 'Texto reconhecido (editável)',
  'home.saveTxt': 'Salvar .txt',
  'home.saveSrt': 'Salvar .srt',
  'home.supportProject': 'Apoie o projeto',
  'home.supportDesc': 'Seu Pix mantém o desenvolvimento e os downloads no ar.',
  'home.copyPixA11y': 'Copiar código Pix',
  'home.pixCopied': 'Código Pix copiado.',
  'home.copyPixKey': 'Copiar chave Pix',
  'home.pixTip': 'Chave aleatória · use o QR ou o copia e cola',
  'home.supportKofi': 'Apoiar no Ko-fi',
  'home.getmepName': 'GETMEP — Grupo de Estudos Teórico-Metodológicos em Educação e Pesquisa',
  'home.getmepAffiliation': 'Vinculado à Universidade de Pernambuco (UPE).',
  'home.footerVersion': 'FeatherTranskript v{version} · OpenAI Whisper (on-device)',

  'home.errMicPermission': 'É necessário permitir o microfone para gravar.',
  'home.errStartRecording': 'Não foi possível iniciar a gravação.',
  'home.errNoAudio': 'Nenhum áudio foi capturado. Verifique o microfone.',
  'home.errRecordingTooShort': 'Gravação muito curta — fale por alguns segundos.',
  'home.errNoSpeech': 'Nenhuma fala detectada. Verifique se o microfone está livre.',
  'home.errModelNotReady': 'O modelo ainda não está pronto.',
  'home.errImportTooShort': 'O arquivo é curto demais para transcrever.',
  'home.errImportRead': 'Não consegui ler esse arquivo de áudio.',
  'home.retry': 'Tentar',
};

const dictionaries: Record<AppLocale, Record<MessageKey, string>> = {
  en,
  'pt-BR': ptBR,
};

type TranslateParams = Record<string, string | number>;

export function resolveLocale(locales: Pick<Locale, 'languageCode' | 'languageTag'>[]): AppLocale {
  for (const locale of locales) {
    const code = (locale.languageCode ?? locale.languageTag?.split('-')[0] ?? '').toLowerCase();
    if (code === 'pt') return 'pt-BR';
    if (code === 'en') return 'en';
  }
  return 'en';
}

export function translate(locale: AppLocale, key: MessageKey, params?: TranslateParams): string {
  const template = dictionaries[locale][key] ?? en[key];
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (_, name: string) =>
    params[name] != null ? String(params[name]) : `{${name}}`,
  );
}

/** Tradução fora de componentes React (usa o idioma atual do aparelho). */
export function t(key: MessageKey, params?: TranslateParams): string {
  return translate(resolveLocale(getLocales()), key, params);
}

export function defaultTranscriptionLang(locale: AppLocale): 'pt' | 'en' {
  return locale === 'pt-BR' ? 'pt' : 'en';
}

type I18nValue = {
  locale: AppLocale;
  t: (key: MessageKey, params?: TranslateParams) => string;
};

const I18nContext = createContext<I18nValue>({
  locale: 'en',
  t: (key, params) => translate('en', key, params),
});

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const deviceLocales = useLocales();
  const locale = resolveLocale(deviceLocales);
  const value = useMemo<I18nValue>(
    () => ({ locale, t: (key, params) => translate(locale, key, params) }),
    [locale],
  );
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  return useContext(I18nContext);
}
