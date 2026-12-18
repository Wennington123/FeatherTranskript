<div align="center">

<img src="brand/logo/lockup-horizontal.png" alt="FeatherTranskript — sua voz fica com você" width="640">

**Transcrição de áudio com OpenAI Whisper que roda 100% no seu aparelho.**
Sem conta, sem nuvem, sem anúncios: **sua voz fica com você.**

[![Licença: MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-3b6939?style=flat-square)](./LICENSE)
[![Android 7.0+](https://img.shields.io/badge/Android-7.0%2B-4caf50?style=flat-square&logo=android&logoColor=white)](https://github.com/Wennington123/FeatherTranskript/releases)
[![Expo SDK 52](https://img.shields.io/badge/Expo-SDK%2052-1b2a1d?style=flat-square&logo=expo&logoColor=white)](./mobile/package.json)
[![Whisper on-device](https://img.shields.io/badge/Whisper-on--device-38656a?style=flat-square)](./mobile/src/WhisperEngine.ts)
[![Site do projeto](https://img.shields.io/badge/site-oficial-3b6939?style=flat-square&logo=googlechrome&logoColor=white)](https://wennington123.github.io/FeatherTranskript/)
[![Ko-fi](https://img.shields.io/badge/Ko--fi-apoiar-ff5e5b?style=flat-square&logo=kofi&logoColor=white)](https://ko-fi.com/wenningtondaquino)

[🌐 Site do projeto](https://wennington123.github.io/FeatherTranskript/) ·
[⬇️ Releases](https://github.com/Wennington123/FeatherTranskript/releases) ·
[🔒 Privacidade](https://wennington123.github.io/FeatherTranskript/privacidade.html) ·
[📄 Licença MIT](./LICENSE)

</div>

---

## ✨ Destaques

| | |
| --- | --- |
| 🎙️ **Três modos no Android** | **Gravar** (mais preciso), **Ao vivo** (texto aparecendo enquanto você fala, com VAD) e **Importar** (MP3, M4A, OGG, FLAC, WAV… convertidos no aparelho). |
| 🖥️ **Desktop nativo** | Windows e Linux com interface Tkinter + `faster-whisper` (CPU, `tiny` → `large-v3`). |
| 🇬🇧🇧🇷 **Inglês base + português** | Interface do app em **inglês por padrão** e **português do Brasil** automático em aparelhos em português (seletor de idioma por app no Android 13+). Metadados da loja em `en-US` e `pt-BR`. |
| 📝 **Saída flexível** | Texto corrido ou com marcação de tempo, com exportação em `.txt` e `.srt` (tempos reais). |
| 🔒 **Privacidade total** | O áudio nunca é enviado. A internet é usada só para baixar o modelo de IA escolhido, no primeiro uso; depois tudo funciona offline. |
| 🎨 **Material Design 3** | Tema claro/escuro automático, tipografia Manrope e identidade própria — símbolo de pena fundida a som. |

<div align="center">
<table>
<tr>
<td align="center"><img src="docs/screenshots/home-pt.png" alt="FeatherTranskript em português do Brasil" width="260"></td>
<td align="center"><img src="docs/screenshots/home-en.png" alt="FeatherTranskript em inglês" width="260"></td>
</tr>
<tr>
<td align="center"><sub>Português (Brasil)</sub></td>
<td align="center"><sub>English (base / fallback)</sub></td>
</tr>
</table>
</div>

## ⬇️ Downloads

Todos os binários ficam em **[Releases](https://github.com/Wennington123/FeatherTranskript/releases)**.

| Plataforma | Arquivo | Observações |
| --- | --- | --- |
| 🤖 **Android 7.0+** | `FeatherTranskript-vX.Y.Z.apk` (tags `apk-v*`) | Assinado, pronto para instalar. `arm64-v8a` e `armeabi-v7a`. |
| 🪟 **Windows 10+** | `FeatherTranskript-vX-windows.exe` (tags `desktop-v*`) | Arquivo único — dê dois cliques. Não precisa instalar Python. |
| 🐧 **Linux (glibc ≥ 2.35)** | `FeatherTranskript-vX-linux.tar.gz` (tags `desktop-v*`) | Extraia e execute `./FeatherTranskript/FeatherTranskript`. |

> 💡 **Primeiro uso:** o modelo de IA (e o detector de voz, no Android) é baixado uma única vez do Hugging Face e fica em cache. Os modelos vão de ≈75 MB (`tiny`) a ≈3 GB (`large-v3`). Depois disso, tudo roda offline.

## 🚀 Como funciona

1. **Grave ou importe** — use o microfone no modo Gravar/Ao vivo ou escolha um arquivo de áudio.
2. **Escolha o modelo e o idioma** — `tiny`, `base`, `small`, `medium` ou `large-v3`; português (Brasil), inglês ou detecção automática.
3. **Transcreva e exporte** — o processamento acontece na CPU do aparelho, com Whisper (`faster-whisper` no desktop e `whisper.cpp` no Android). Edite o texto e salve em `.txt` ou `.srt`.

| Modelo | Tamanho aprox. | Indicado para |
| --- | --- | --- |
| `tiny` | ~75 MB | Testes rápidos e aparelhos modestos |
| `base` | ~142 MB | Uso geral (padrão) |
| `small` | ~466 MB | Melhor precisão com velocidade moderada |
| `medium` | ~1,5 GB | Entrevistas e áudios difíceis |
| `large-v3` | ~3 GB | Máxima precisão (aparelhos potentes) |

## 🔒 Privacidade e permissões

- **Nenhum áudio, texto ou dado pessoal sai do dispositivo.** Não há conta, telemetria, rastreadores nem anúncios.
- **Internet:** usada apenas para baixar o modelo de IA escolhido no primeiro uso (repositórios públicos do `whisper.cpp` no Hugging Face).
- **Microfone (Android):** solicitado somente quando você inicia uma gravação ou transcrição ao vivo.
- **Sem permissões desnecessárias:** o Android não pede armazenamento externo, mídia nem sobreposição de tela.

Leia também a [Política de Privacidade](https://wennington123.github.io/FeatherTranskript/privacidade.html) e os [Termos de uso](https://wennington123.github.io/FeatherTranskript/termos.html).

## 🗂️ Estrutura do projeto

| Pasta | Conteúdo |
| --- | --- |
| [`desktop/`](./desktop) | App desktop Python (Tkinter + `faster-whisper`), build `.exe` / `.tar.gz` |
| [`mobile/`](./mobile) | App Android Expo/React Native (`whisper.rn` + `whisper.cpp`), i18n e `expo-localization` |
| [`fastlane/`](./fastlane) | Metadados da loja: descrições, changelogs, ícone, banner e capturas em `en-US` e `pt-BR` |
| [`brand/`](./brand) | SVGs, mockups, fonte Manrope, guia de identidade e design language system |
| [`docs/`](./docs) | Site oficial (GitHub Pages) com downloads, privacidade, termos e licença |
| [`.github/workflows/`](./.github/workflows) | CI: build desktop e APK Android assinado, publicação em Releases |

## 🛠️ Desenvolvimento

### Mobile (Android)

Requisitos: Node.js 20+, JDK 17, Android SDK 35, NDK `26.1.10909125` e CMake `3.22.1`.

```bash
cd mobile
npm ci
npx expo prebuild --platform android --clean
npx expo run:android          # desenvolvimento
# ou APK release (sem assinatura):
cd android && ./gradlew assembleRelease
```

- A versão é definida em [`mobile/app.json`](./mobile/app.json) (`expo.version` e `expo.android.versionCode`).
- Para publicar: faça commit, crie e envie a tag `apk-vX.Y.Z` **igual à versão do `app.json`** — o workflow [`.github/workflows/build-apk.yml`](./.github/workflows/build-apk.yml) valida a correspondência, compila e publica o APK assinado na Release.
- Textos da interface ficam em [`mobile/src/i18n.tsx`](./mobile/src/i18n.tsx): inglês é a base e `pt-BR` é usado conforme o idioma do aparelho (demais idiomas caem em inglês).
- Metadados da loja (Fastlane): [`fastlane/metadata/android/`](./fastlane/metadata/android).

Detalhes adicionais em [`mobile/README.md`](./mobile/README.md).

### Desktop (Windows / Linux)

```bash
cd desktop
pip install -r requirements.txt
python app.py
```

O workflow [`.github/workflows/build-desktop.yml`](./.github/workflows/build-desktop.yml) gera os binários a cada tag `desktop-v*`. Detalhes em [`desktop/README.md`](./desktop/README.md).

## 💛 Apoie o projeto

O FeatherTranskript é gratuito e de código aberto. Se ele ajuda o seu trabalho ou pesquisa, considere apoiar:

- ☕ **Ko-fi:** [ko-fi.com/wenningtondaquino](https://ko-fi.com/wenningtondaquino)
- 💙 **Pix (chave aleatória):** QR Code e copia-e-cola no [site](https://wennington123.github.io/FeatherTranskript/#apoiar) e no app.

## 📄 Licença e identidade

Distribuído sob a **[Licença MIT](./LICENSE)**. Texto completo também no [site](https://wennington123.github.io/FeatherTranskript/licenca.html).

Fomentado pelo **GETMEP** — Grupo de Estudos Teórico-Metodológicos em Educação e Pesquisa, vinculado à **Universidade de Pernambuco (UPE)**.

- 🌐 https://getmep-study.vercel.app/
- 📧 wenningtondiasx25@gmail.com
- 🎨 Guia de Identidade Visual e Design Language System em [`brand/docs/`](./brand/docs)
