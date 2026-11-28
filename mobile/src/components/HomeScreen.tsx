import React, { useEffect, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system';
import { MaterialIcons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import Constants from 'expo-constants';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WhisperEngine, type WhisperModelSize, type LoadedEngine } from '../WhisperEngine';
import { useMicrophonePermission } from '../Permissions';
import { useRecording, type LangOption } from '../useRecording';
import { useRealtime } from '../useRealtime';
import { useM3 } from '../m3/theme';
import {
  Button, Card, Divider, ExtendedFab, FilterChip, IconButton, LinearProgress,
  ListItem, Screen, SegmentedButtons, TextField, TopAppBar, useSnackbar,
} from '../m3/components';

type Mode = 'sequential' | 'realtime';
const brandMarkLight = Image.resolveAssetSource(require('../../assets/mark-deep.png')).uri;
const brandMarkDark = Image.resolveAssetSource(require('../../assets/mark-cream.png')).uri;
const iconSource = require('../../assets/icon.png');
const getmep = Image.resolveAssetSource(require('../../assets/getmeplogo.png')).uri;
const pixQr = Image.resolveAssetSource(require('../../assets/pix_qrcode.png')).uri;

const MODELS: { size: WhisperModelSize; hint: string }[] = [
  { size: 'tiny', hint: '~75 MB' },
  { size: 'base', hint: '~142 MB' },
  { size: 'small', hint: '~466 MB' },
  { size: 'medium', hint: '~1,5 GB' },
  { size: 'large-v3', hint: '~3 GB' },
];

const APP_VERSION = Constants.expoConfig?.version ?? '1.0.0';

const LANG_LABEL: Record<LangOption, string> = { pt: 'PT-BR', en: 'Inglês', auto: 'Detectar' };

export function HomeScreen() {
  const t = useM3();
  const insets = useSafeAreaInsets();
  const snackbar = useSnackbar();

  const { granted, request } = useMicrophonePermission();
  const [mode, setMode] = useState<Mode>('sequential');
  const [model, setModel] = useState<WhisperModelSize>('base');
  const [lang, setLang] = useState<LangOption>('pt');
  const [engine, setEngine] = useState<LoadedEngine | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadMsg, setLoadMsg] = useState('');
  const [progress, setProgress] = useState<number | null>(null);

  const rec = useRecording();
  const rt = useRealtime();
  const engineRef = useRef<LoadedEngine | null>(null);

  useEffect(() => {
    engineRef.current = engine;
  }, [engine]);

  const loadEngine = async () => {
    if (loading) return;
    setLoading(true);
    setProgress(null);
    setLoadMsg('Iniciando…');
    try {
      const eng = await WhisperEngine.load(model, (stage, p) => {
        setLoadMsg(stage);
        setProgress(Number.isFinite(p) ? p : null);
      });
      engineRef.current = eng;
      setEngine(eng);
      setProgress(1);
      snackbar.show(`Modelo ${model} pronto para uso.`);
    } catch (e) {
      snackbar.show('Não foi possível baixar o modelo. Verifique sua conexão.', { actionLabel: 'Tentar', onAction: loadEngine });
    } finally {
      setLoading(false);
    }
  };

  const ensureReady = async () => {
    if (granted !== true) {
      const ok = await request();
      if (!ok) {
        snackbar.show('É necessário permitir o microfone para gravar.');
        return false;
      }
    }
    if (!engineRef.current) {
      snackbar.show('Carregue o modelo de IA antes de gravar.', { actionLabel: 'Carregar', onAction: loadEngine });
      return false;
    }
    return true;
  };

  const onToggleRecord = async () => {
    if (!(await ensureReady())) return;
    const e = engineRef.current!;
    if (mode === 'sequential') {
      if (rec.isRecording) {
        await rec.stopAndTranscribe(e.whisper, model, lang);
      } else {
        await rec.start();
      }
    } else if (rt.isActive) {
      await rt.stop();
    } else {
      await rt.start(e.whisper, e.vad, lang);
    }
  };

  const resultText = mode === 'sequential' ? rec.result : rt.partial;
  const wordCount = resultText.trim() ? resultText.trim().split(/\s+/).length : 0;
  const busy = loading || rec.isTranscribing;
  const isCapturing = mode === 'sequential' ? rec.isRecording : rt.isActive;

  const exportFile = async (ext: 'txt' | 'srt') => {
    if (!resultText) return;
    const content = ext === 'txt' ? resultText : toSrt(resultText);
    const path = `${FileSystem.documentDirectory}transcricao_${Date.now()}.${ext}`;
    await FileSystem.writeAsStringAsync(path, content);
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(path);
    } else {
      snackbar.show(`Arquivo salvo em ${path}`);
    }
  };

  const fabLabel = busy
    ? (loading ? 'Carregando modelo…' : 'Transcrevendo…')
    : isCapturing
      ? (mode === 'sequential' ? 'Parar e transcrever' : 'Parar gravação')
      : (mode === 'sequential' ? 'Iniciar gravação' : 'Iniciar ao vivo');

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.surface }}>
      <TopAppBar
        title="FeatherTranskript"
        style={{ paddingTop: insets.top + 8, paddingBottom: 8, paddingLeft: 8 }}
        leading={
          <Image
            accessibilityIgnoresInvertColors
            source={iconSource}
            style={styles.appBarLogo}
          />
        }
        actions={
          <IconButton
            icon="help-outline"
            label="Sobre o projeto"
            onPress={() => snackbar.show('FeatherTranskript — transcrição local com Whisper. Projeto GETMEP/UPE.')}
          />
        }
      />

      <Screen>
        {/* Cabeçalho expressivo */}
        <View style={styles.hero}>
          <Text style={[t.type.headlineMedium, { color: t.colors.onSurface }]}>
            Transcreva áudio sem sair do aparelho
          </Text>
          <Text style={[t.type.bodyMedium, { color: t.colors.onSurfaceVariant }]}>
            Whisper roda offline no seu Android. Nenhum áudio é enviado para a nuvem.
          </Text>
        </View>

        {/* Configuração */}
        <Card variant="filled">
          <Text style={[t.type.titleMedium, { color: t.colors.onSurface }]}>Configuração</Text>

          <Text style={[t.type.labelLarge, styles.sectionLabel, { color: t.colors.onSurfaceVariant }]}>
            Modo de gravação
          </Text>
          <SegmentedButtons<Mode>
            value={mode}
            onChange={setMode}
            options={[
              { value: 'sequential', label: 'Gravar', icon: 'mic' },
              { value: 'realtime', label: 'Ao vivo', icon: 'graphic-eq' },
            ]}
          />

          <Text style={[t.type.labelLarge, styles.sectionLabel, { color: t.colors.onSurfaceVariant }]}>
            Modelo de IA
          </Text>
          <View style={styles.chipRow}>
            {MODELS.map((m) => (
              <FilterChip
                key={m.size}
                label={`${m.size} · ${m.hint}`}
                selected={model === m.size}
                onPress={() => setModel(m.size)}
                disabled={loading || isCapturing}
              />
            ))}
          </View>
          <Text style={[t.type.bodySmall, styles.helper, { color: t.colors.onSurfaceVariant }]}>
            Modelos maiores transcrevem melhor e consomem mais memória.
          </Text>

          <Text style={[t.type.labelLarge, styles.sectionLabel, { color: t.colors.onSurfaceVariant }]}>
            Idioma
          </Text>
          <View style={styles.chipRow}>
            <FilterChip label="🇧🇷 PT-BR" selected={lang === 'pt'} onPress={() => setLang('pt')} />
            <FilterChip label="🇺🇸 Inglês" selected={lang === 'en'} onPress={() => setLang('en')} />
            <FilterChip label="🔍 Automático" selected={lang === 'auto'} onPress={() => setLang('auto')} />
          </View>

          <Divider style={styles.divider} />

          <ListItem
            leading={engine ? 'check-circle' : loading ? 'downloading' : 'cloud-download'}
            title={engine ? `Modelo ${model} pronto` : loading ? 'Baixando modelo…' : 'Modelo não carregado'}
            description={
              engine
                ? `${LANG_LABEL[lang]} · execução local (CPU)`
                : loading
                  ? `${loadMsg}${progress != null ? ` · ${Math.round(progress * 100)}%` : ''}`
                  : 'O download acontece uma única vez e fica em cache.'
            }
          />

          {loading ? (
            <View style={styles.progressWrap}>
              <LinearProgress progress={progress ?? undefined} />
            </View>
          ) : null}

          {!engine ? (
            <Button
              label="Carregar modelo de IA"
              icon="download"
              variant="filled"
              loading={loading}
              onPress={loadEngine}
              fullWidth
              style={styles.cardAction}
            />
          ) : null}
        </Card>

        {/* Transcrição */}
        {resultText ? (
          <Card variant="outlined">
            <View style={styles.resultHeader}>
              <MaterialIcons name="article" size={20} color={t.colors.primary} />
              <Text style={[t.type.titleMedium, { color: t.colors.onSurface, flex: 1 }]}>
                Transcrição
              </Text>
              <Text style={[t.type.labelSmall, { color: t.colors.onSurfaceVariant }]}>
                {wordCount} {wordCount === 1 ? 'palavra' : 'palavras'}
              </Text>
            </View>
            <TextField
              label="Texto reconhecido (editável)"
              value={resultText}
              multiline
              minHeight={160}
              onChangeText={(v) => (mode === 'sequential' ? rec.setResult(v) : rt.setPartial(v))}
              containerColor={t.colors.surfaceContainerLow}
            />
            <View style={styles.resultActions}>
              <Button label="Salvar .txt" icon="description" variant="tonal" onPress={() => exportFile('txt')} style={{ flex: 1 }} />
              <Button label="Salvar .srt" icon="subtitles" variant="tonal" onPress={() => exportFile('srt')} style={{ flex: 1 }} />
            </View>
          </Card>
        ) : null}

        {/* Apoio Pix */}
        <Card variant="elevated">
          <View style={styles.pixHeader}>
            <View style={[styles.pixBadge, { backgroundColor: t.colors.tertiaryContainer }]}>
              <MaterialIcons name="favorite" size={20} color={t.colors.onTertiaryContainer} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[t.type.titleMedium, { color: t.colors.onSurface }]}>Apoie o projeto</Text>
              <Text style={[t.type.bodySmall, { color: t.colors.onSurfaceVariant }]}>
                Seu Pix mantém o desenvolvimento e os downloads no ar.
              </Text>
            </View>
          </View>
          <Image source={{ uri: pixQr }} style={styles.pixQr} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Copiar chave Pix"
            onPress={async () => {
              await Clipboard.setStringAsync('(74) 98821-7793');
              snackbar.show('Chave Pix copiada.');
            }}
            android_ripple={{ color: t.colors.primary }}
            style={({ pressed }) => [
              styles.pixKey,
              {
                backgroundColor: t.colors.surfaceContainerLowest,
                borderColor: t.colors.outlineVariant,
              },
              pressed && { opacity: 0.85 },
            ]}
          >
            <MaterialIcons name="content-copy" size={16} color={t.colors.onSurfaceVariant} />
            <Text selectable style={[t.type.bodyLarge, styles.pixKeyText, { color: t.colors.onSurface }]}>
              (74) 98821-7793
            </Text>
          </Pressable>
          <Text style={[t.type.bodySmall, styles.pixTip, { color: t.colors.onSurfaceVariant }]}>
            Qualquer valor é bem-vindo — obrigado por ajudar!
          </Text>
        </Card>

        {/* Rodapé institucional */}
        <Card variant="outlined">
          <View style={styles.logosRow}>
            <Image source={{ uri: t.dark ? brandMarkDark : brandMarkLight }} style={styles.footerLogo} />
            <MaterialIcons name="close" size={20} color={t.colors.onSurfaceVariant} />
            <View style={styles.footerGetmepWrap}>
              <Image source={{ uri: getmep }} style={styles.footerLogoGetmep} />
            </View>
          </View>
          <Divider style={styles.divider} />
          <Text style={[t.type.titleSmall, styles.center, { color: t.colors.onSurface }]}>
            GETMEP — Grupo de Estudos Teórico-Metodológicos em Educação e Pesquisa
          </Text>
          <Text style={[t.type.bodySmall, styles.center, { color: t.colors.onSurfaceVariant }]}>
            Vinculado à Universidade de Pernambuco (UPE).
          </Text>
          <Text style={[t.type.bodySmall, styles.center, { color: t.colors.onSurfaceVariant }]}>
            🌐 getmep-study.vercel.app · 📧 wenningtondiasx25@gmail.com
          </Text>
          <Text style={[t.type.labelSmall, styles.center, { color: t.colors.onSurfaceVariant, marginTop: 8 }]}>
            FeatherTranskript v{APP_VERSION} · OpenAI Whisper (on-device)
          </Text>
        </Card>
      </Screen>

      <ExtendedFab
        label={fabLabel}
        icon={busy ? 'hourglass-top' : isCapturing ? 'stop' : mode === 'sequential' ? 'mic' : 'graphic-eq'}
        loading={busy}
        disabled={busy}
        containerColor={isCapturing ? t.colors.errorContainer : busy ? t.colors.surfaceContainerHighest : t.colors.primaryContainer}
        contentColor={isCapturing ? t.colors.onErrorContainer : busy ? t.colors.onSurfaceVariant : t.colors.onPrimaryContainer}
        onPress={onToggleRecord}
        style={[styles.fab, { bottom: insets.bottom + 24 }]}
      />
    </View>
  );
}

function toSrt(text: string): string {
  const lines = text.split('\n').filter(Boolean);
  return lines.map((l, i) => `${i + 1}\n00:00:0${i} --> 00:00:0${i + 1}\n${l}\n`).join('\n');
}

const styles = StyleSheet.create({
  appBarLogo: { width: 36, height: 36, borderRadius: 9, resizeMode: 'contain' },
  hero: { gap: 4, marginTop: 4 },
  sectionLabel: { marginTop: 16, marginBottom: 8 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  helper: { marginTop: 8 },
  divider: { marginVertical: 16 },
  progressWrap: { marginTop: 4, marginBottom: 4 },
  cardAction: { marginTop: 8 },
  resultHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  resultActions: { flexDirection: 'row', gap: 12, marginTop: 16 },
  pixHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  pixBadge: { width: 40, height: 40, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  pixQr: { width: 168, height: 168, alignSelf: 'center', borderRadius: 12, marginTop: 16, backgroundColor: '#fff' },
  pixKey: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    borderWidth: 1, borderRadius: 999, paddingVertical: 10, paddingHorizontal: 16, marginTop: 16,
  },
  pixKeyText: { fontFamily: 'monospace' },
  pixTip: { textAlign: 'center', marginTop: 12 },
  logosRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16 },
  footerLogo: { width: 48, height: 48, resizeMode: 'contain' },
  footerGetmepWrap: { backgroundColor: '#FFFFFF', borderRadius: 8, padding: 4 },
  footerLogoGetmep: { width: 100, height: 40, resizeMode: 'contain' },
  center: { textAlign: 'center', marginTop: 4 },
  fab: { position: 'absolute', right: 16 },
});
