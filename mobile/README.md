# 🪶 FeatherTranskript — Mobile (Android APK)

App **Expo nativo** que grava áudio e transcreve **100% no dispositivo** (on-device),
usando [`whisper.rn`](https://github.com/mybigday/whisper.rn) (binding do `whisper.cpp`).
Nenhum dado de áudio sai do aparelho — privacidade total.

## Funcionalidades

- 🎙️ **3 modos**:
  - **Gravar**: grava o áudio → para → transcreve o arquivo (mais preciso).
  - **Ao vivo**: transcreve em tempo real enquanto grava (VAD + `RealtimeTranscriber`).
  - **Importar**: escolhe um áudio do celular (MP3, M4A, OGG, FLAC, WAV…), converte no aparelho para WAV 16 kHz mono e transcreve.
- 🌎 **Idiomas**: interface em **inglês (base/fallback)** e **português do Brasil** automático para aparelhos em português, com seletor de idioma por app no Android 13+ (`locales_config.xml` + `android:localeConfig`).
- 🧠 **Modelos**: `tiny`, `base`, `small`, `medium` e `large-v3`, baixados do Hugging Face no primeiro uso e armazenados em cache.
- 📝 **Saída**: texto corrido ou com marcação de tempo, exportável em `.txt` e `.srt`.
- 🎨 **Interface**: Material Design 3 (tema claro/escuro automático), tipografia Manrope.

## Stack

- `expo` SDK 52 + `react-native` 0.76
- `whisper.rn` — inferência Whisper on-device
- `@fugood/react-native-audio-pcm-stream` — captura PCM ao vivo
- `expo-av` — gravação de áudio e permissões
- `expo-localization` — detecção de idioma do aparelho
- `expo-document-picker`, `expo-file-system`, `expo-sharing`, `react-native-fs`

## Estrutura relevante

- `App.tsx` — providers (`M3Provider`, `I18nProvider`)
- `src/i18n.tsx` — dicionários `en` (base) e `pt-BR`, detecção via `expo-localization`
- `src/components/HomeScreen.tsx` — tela principal
- `src/WhisperEngine.ts` — download/cache/init do modelo e VAD
- `modules/audio-converter` — decodificação via MediaCodec → WAV 16 kHz mono
- `plugins/withAndroidCleanup.js` — `localeConfig` e remoção de permissões não usadas
- `plugins/withDayNightTheme.js` — tema nativo DayNight
- `fastlane/` (na raiz do repo) — descrições, changelogs, ícone, banner e capturas em `en-US` e `pt-BR`

## Pré-requisitos

- Node.js 20+
- JDK 17
- Android SDK 35, NDK `26.1.10909125` e CMake `3.22.1`

## Build local

```bash
cd mobile
npm ci
npx expo prebuild --platform android --clean   # gera android/ com plugins e i18n
npx expo run:android                           # desenvolvimento
# APK release (sem assinatura de loja):
cd android && ./gradlew assembleRelease
```

O `postinstall` aplica o `namespace` exigido pelo AGP 8 nos módulos nativos antigos
(`@fugood/react-native-audio-pcm-stream` e `react-native-fs`).

## Build e release via GitHub Actions

O workflow [`.github/workflows/build-apk.yml`](../.github/workflows/build-apk.yml) compila o
APK assinado no runner do GitHub e publica em **Releases**:

- A versão fica em [`app.json`](./app.json): `expo.version` e `expo.android.versionCode`.
- Crie a tag `apk-vX.Y.Z` igual a `expo.version` e faça push (`git tag apk-vX.Y.Z && git push origin apk-vX.Y.Z`).
- O workflow valida `tag == app.json`, roda `expo prebuild`, gera o APK para `arm64-v8a` e `armeabi-v7a` e publica `FeatherTranskript-vX.Y.Z.apk`.
- Disparo manual (`workflow_dispatch`) também usa os valores do `app.json` (não há mais `run_number` como versionCode).

## Testes e validação

```bash
npm ci
npx tsc -p tsconfig.check.json --noEmit
```

Para conferir o idioma no emulador/aparelho: ajuste o idioma do sistema para inglês,
português (Brasil) e outro idioma (deve cair em inglês); no Android 13+, teste também
Configurações → Apps → FeatherTranskript → Idioma.

## Modelos e privacidade

O modelo escolhido (`ggml-<size>.bin`) e o VAD (`ggml-silero-v6.2.0.bin`) são baixados
do Hugging Face somente quando o usuário toca em **Carregar modelo de IA** e ficam em
`FileSystem.documentDirectory/models/`. Todo o processamento acontece na CPU local.

Permissões finais do APK: `INTERNET`, `RECORD_AUDIO`, `MODIFY_AUDIO_SETTINGS` e
`ACCESS_NETWORK_STATE` (sem armazenamento externo, mídia, vibração ou sobreposição).
