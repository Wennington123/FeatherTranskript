import React, { useEffect, useRef, useState } from 'react';
import { Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system';
import * as DocumentPicker from 'expo-document-picker';
import * as Clipboard from 'expo-clipboard';
import RNFS from 'react-native-fs';
import { MaterialIcons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WhisperEngine, type WhisperModelSize, type LoadedEngine } from '../WhisperEngine';
import { useMicrophonePermission } from '../Permissions';
import { useRecording, type LangOption } from '../useRecording';
import { useRealtime } from '../useRealtime';
import { useTranscriber } from '../useTranscriber';
import { segmentsToSrt, segmentsToText, segmentsToTimestamped } from '../transcribe';
import { decodeToWav } from '../../modules/audio-converter';
import { useM3 } from '../m3/theme';
import { useI18n, defaultTranscriptionLang, type MessageKey } from '../i18n';
import {
  Button, Card, Divider, ExtendedFab, FilterChip, IconButton, LinearProgress,
  ListItem, Screen, SegmentedButtons, TextField, TopAppBar, useSnackbar,
} from '../m3/components';

type Source = 'live' | 'record' | 'import';
type OutputFormat = 'text' | 'timed';

const iconSource = require('../../assets/icon.png');
const brandMarkLight = Image.resolveAssetSource(require('../../assets/mark-deep.png')).uri;
const brandMarkDark = Image.resolveAssetSource(require('../../assets/mark-cream.png')).uri;
const getmep = Image.resolveAssetSource(require('../../assets/getmeplogo.png')).uri;
const pixQr = Image.resolveAssetSource(require('../../assets/pix_qrcode.png')).uri;
// Chave Pix aleatória (BR Code válido) — nunca exibir o telefone do autor.
const PIX_CODE = '00020126580014br.gov.bcb.pix01368eb4ec02-4a67-42b1-b3dc-6243efcd426a5204000053039865802BR5907YooFree6006RECIFE62070503***63042CC1';

const APP_VERSION = Constants.expoConfig?.version ?? '1.0.0';
const KOFI_URL = 'https://ko-fi.com/wenningtondaquino';

const MODELS: { size: WhisperModelSize; hintKey: MessageKey }[] = [
  { size: 'tiny', hintKey: 'model.tiny' },
  { size: 'base', hintKey: 'model.base' },
  { size: 'small', hintKey: 'model.small' },
  { size: 'medium', hintKey: 'model.medium' },
  { size: 'large-v3', hintKey: 'model.largeV3' },
];

type PickedFile = { uri: string; name: string; size?: number };

export function HomeScreen() {
  const t = useM3();
  const { t: msg, locale } = useI18n();
  const insets = useSafeAreaInsets();
  const snackbar = useSnackbar();

  const LANG_LABEL: Record<LangOption, string> = {
    pt: msg('lang.ptBR'),
    en: msg('lang.english'),
    auto: msg('lang.detect'),
  };

  const { granted, request } = useMicrophonePermission();
  const [source, setSource] = useState<Source>('record');
  const [format, setFormat] = useState<OutputFormat>('text');
  const [model, setModel] = useState<WhisperModelSize>('base');
  const [lang, setLang] = useState<LangOption>(() => defaultTranscriptionLang(locale));
  const [engine, setEngine] = useState<LoadedEngine | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadMsg, setLoadMsg] = useState('');
  const [loadProgress, setLoadProgress] = useState<number | null>(null);
  const [picked, setPicked] = useState<PickedFile | null>(null);
  const [manualText, setManualText] = useState<string | null>(null);

  const rec = useRecording();
  const rt = useRealtime();
  const tr = useTranscriber();
  const engineRef = useRef<LoadedEngine | null>(null);

  useEffect(() => {
    engineRef.current = engine;
  }, [engine]);

  // Carrega silenciosamente o modelo quando ele já está no aparelho.
  useEffect(() => {
    let alive = true;
    if (engineRef.current?.size === model) return;
    setLoading(true);
    setLoadProgress(null);
    WhisperEngine.load(model, (stage, p) => {
      if (!alive) return;
      setLoadMsg(stage);
      setLoadProgress(p);
    }, { cacheOnly: true })
      .then((eng) => {
        if (!alive) return;
        if (eng) {
          engineRef.current = eng;
          setEngine(eng);
        } else {
          engineRef.current = null;
          setEngine(null);
        }
      })
      .catch(() => {
        if (alive) setEngine(null);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [model]);

  const loadEngine = async (): Promise<LoadedEngine | null> => {
    if (loading) return engineRef.current;
    setLoading(true);
    setLoadProgress(null);
    setLoadMsg(msg('home.starting'));
    try {
      const eng = await WhisperEngine.load(model, (stage, p) => {
        setLoadMsg(stage);
        setLoadProgress(Number.isFinite(p) ? p : null);
      });
      if (eng) {
        engineRef.current = eng;
        setEngine(eng);
        snackbar.show(msg('home.modelReadySnackbar', { model }));
      }
      return eng;
    } catch (e) {
      console.error('[engine] carga falhou:', e);
      snackbar.show(msg('engine.downloadFailed'), {
        actionLabel: msg('home.retry'),
        onAction: loadEngine,
      });
      return null;
    } finally {
      setLoading(false);
    }
  };

  const ensureEngine = async (): Promise<LoadedEngine | null> => {
    if (engineRef.current) return engineRef.current;
    return loadEngine();
  };

  const ensureMic = async (): Promise<boolean> => {
    if (granted === true) return true;
    const ok = await request();
    if (!ok) snackbar.show(msg('home.errMicPermission'));
    return ok;
  };

  const startRecording = async () => {
    if (!(await ensureMic())) return;
    if (!(await ensureEngine())) return;
    tr.reset();
    setManualText(null);
    try {
      await rec.start();
    } catch {
      snackbar.show(msg('home.errStartRecording'));
    }
  };

  const stopRecording = async () => {
    const result = await rec.stop();
    const eng = engineRef.current;
    if (!result) {
      snackbar.show(msg('home.errNoAudio'));
      return;
    }
    if (result.durationMs < 400) {
      snackbar.show(msg('home.errRecordingTooShort'));
      return;
    }
    if (result.peak < 500) {
      snackbar.show(msg('home.errNoSpeech'));
      return;
    }
    if (!eng) {
      snackbar.show(msg('home.errModelNotReady'));
      return;
    }
    await tr.run(eng.whisper, result.path, lang);
  };

  const toggleRecording = async () => {
    if (tr.isTranscribing) return;
    if (rec.isRecording) await stopRecording();
    else await startRecording();
  };

  const toggleLive = async () => {
    const eng = await ensureEngine();
    if (!eng) return;
    if (rt.isActive) {
      await rt.stop();
      return;
    }
    if (!(await ensureMic())) return;
    tr.reset();
    setManualText(null);
    await rt.start(eng.whisper, eng.vad, lang);
  };

  const pickFile = async () => {
    const res = await DocumentPicker.getDocumentAsync({ type: 'audio/*', copyToCacheDirectory: true });
    if (res.canceled || !res.assets?.[0]) return;
    const asset = res.assets[0];
    setPicked({ uri: asset.uri, name: asset.name, size: asset.size ?? undefined });
    tr.reset();
    setManualText(null);
  };

  const transcribeImported = async () => {
    if (!picked) return;
    const eng = await ensureEngine();
    if (!eng) return;
    try {
      const target = `${RNFS.DocumentDirectoryPath}/import_${Date.now()}.wav`;
      const decoded = await decodeToWav(picked.uri, target);
      console.log(`[import] ${picked.name} → ${(decoded.durationMs / 1000).toFixed(1)}s`);
      if (decoded.durationMs < 400) {
        snackbar.show(msg('home.errImportTooShort'));
        return;
      }
      await tr.run(eng.whisper, decoded.path, lang);
    } catch (e) {
      console.error('[import] falhou:', e);
      snackbar.show(msg('home.errImportRead'));
    }
  };

  const plainText = tr.segments.length > 0 ? segmentsToText(tr.segments) : source === 'live' ? rt.partial : '';
  const timedText = tr.segments.length > 0 ? segmentsToTimestamped(tr.segments) : '';
  const displayText = format === 'timed' ? timedText : manualText ?? plainText;
  const wordCount = plainText.trim() ? plainText.trim().split(/\s+/).length : 0;
  const isCapturing = source === 'live' ? rt.isActive : rec.isRecording;
  const busy = tr.isTranscribing;

  const exportFile = async (ext: 'txt' | 'srt') => {
    const content = ext === 'txt' ? displayText : segmentsToSrt(tr.segments);
    if (!content) return;
    const path = `${FileSystem.documentDirectory}transcricao_${Date.now()}.${ext}`;
    await FileSystem.writeAsStringAsync(path, content);
    if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(path);
    else snackbar.show(msg('home.savedTo', { path }));
  };

  const fabLabel = busy
    ? msg('home.transcribingEllipsis')
    : loading
      ? msg('home.preparingModel')
      : !engine
        ? msg('home.loadModel')
        : isCapturing
          ? msg('home.stop')
          : source === 'live'
            ? msg('home.recordLive')
            : msg('home.startRecording');

  const onFab = () => {
    if (busy) return;
    if (!engine) {
      loadEngine();
      return;
    }
    if (source === 'live') toggleLive();
    else toggleRecording();
  };

  const formatSize = (bytes?: number) => {
    if (!bytes) return undefined;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.surface }}>
      <TopAppBar
        title="FeatherTranskript"
        style={{ paddingTop: insets.top + 8, paddingBottom: 8, paddingLeft: 8 }}
        leading={<Image accessibilityIgnoresInvertColors source={iconSource} style={styles.appBarLogo} />}
        actions={
          <IconButton
            icon="help-outline"
            label={msg('home.aboutA11y')}
            onPress={() => snackbar.show(msg('home.aboutMessage'))}
          />
        }
      />

      <Screen>
        <View style={styles.hero}>
          <Text style={[t.type.headlineMedium, { color: t.colors.onSurface }]}>
            {msg('home.heroTitle')}
          </Text>
          <Text style={[t.type.bodyMedium, { color: t.colors.onSurfaceVariant }]}>
            {msg('home.heroSubtitle')}
          </Text>
        </View>

        <Card variant="filled">
          <Text style={[t.type.titleMedium, { color: t.colors.onSurface }]}>{msg('home.howToTranscribe')}</Text>
          <SegmentedButtons<Source>
            value={source}
            onChange={(v) => {
              setSource(v);
              setFormat('text');
              setManualText(null);
            }}
            options={[
              { value: 'record', label: msg('home.modeRecord'), icon: 'mic' },
              { value: 'live', label: msg('home.modeLive'), icon: 'graphic-eq' },
              { value: 'import', label: msg('home.modeImport'), icon: 'folder-open' },
            ]}
            style={styles.modeSegment}
          />

          <Text style={[t.type.labelLarge, styles.sectionLabel, { color: t.colors.onSurfaceVariant }]}>
            {msg('home.aiModel')}
          </Text>
          <View style={styles.chipRow}>
            {MODELS.map((m) => (
              <FilterChip
                key={m.size}
                label={`${m.size} · ${msg(m.hintKey)}`}
                selected={model === m.size}
                onPress={() => setModel(m.size)}
                disabled={loading || isCapturing || busy}
              />
            ))}
          </View>

          <Text style={[t.type.labelLarge, styles.sectionLabel, { color: t.colors.onSurfaceVariant }]}>
            {msg('home.language')}
          </Text>
          <View style={styles.chipRow}>
            <FilterChip label={`🇧🇷 ${msg('lang.ptBR')}`} selected={lang === 'pt'} onPress={() => setLang('pt')} disabled={busy} />
            <FilterChip label={msg('lang.chipEnglish')} selected={lang === 'en'} onPress={() => setLang('en')} disabled={busy} />
            <FilterChip label={msg('lang.chipAuto')} selected={lang === 'auto'} onPress={() => setLang('auto')} disabled={busy} />
          </View>

          <Divider style={styles.divider} />

          <ListItem
            leading={engine ? 'check-circle' : loading ? 'downloading' : 'cloud-download'}
            title={
              engine
                ? msg('home.modelReadyTitle', { model: engine.size })
                : loading
                  ? msg('home.preparingModel')
                  : msg('home.modelNotLoaded')
            }
            description={
              engine
                ? msg('lang.engineMeta', { language: LANG_LABEL[lang] })
                : loading
                  ? `${loadMsg}${loadProgress != null ? ` · ${Math.round(loadProgress * 100)}%` : ''}`
                  : msg('home.modelDownloadOnce')
            }
          />

          {loading ? (
            <View style={styles.progressWrap}>
              <LinearProgress progress={loadProgress ?? undefined} />
            </View>
          ) : null}

          {!engine && !loading ? (
            <Button
              label={msg('home.loadAiModel')}
              icon="download"
              variant="filled"
              onPress={loadEngine}
              fullWidth
              style={styles.cardAction}
            />
          ) : null}
        </Card>

        {source === 'import' ? (
          <Card variant="outlined">
            <View style={styles.resultHeader}>
              <MaterialIcons name="folder-open" size={20} color={t.colors.primary} />
              <Text style={[t.type.titleMedium, { color: t.colors.onSurface, flex: 1 }]}>{msg('home.importAudio')}</Text>
            </View>
            <Button
              label={picked ? msg('home.changeFile') : msg('home.chooseFile')}
              icon="audio-file"
              variant="tonal"
              onPress={pickFile}
              fullWidth
              disabled={busy}
            />
            {picked ? (
              <ListItem
                leading="insert-drive-file"
                title={picked.name}
                description={formatSize(picked.size) ?? msg('home.fileSelected')}
              />
            ) : (
              <Text style={[t.type.bodySmall, styles.helper, { color: t.colors.onSurfaceVariant }]}>
                {msg('home.importHelper')}
              </Text>
            )}
            <Button
              label={msg('home.transcribeFile')}
              icon="play-arrow"
              variant="filled"
              onPress={transcribeImported}
              disabled={!picked || busy || loading}
              loading={busy}
              fullWidth
              style={styles.cardAction}
            />
            {busy ? (
              <View style={styles.progressWrap}>
                <LinearProgress progress={tr.progress / 100} />
                <Text style={[t.type.labelSmall, styles.progressLabel, { color: t.colors.onSurfaceVariant }]}>
                  {tr.progress > 0 ? `${Math.round(tr.progress)}% · ` : ''}{tr.elapsed}s · {msg('home.editMeanwhile')}
                </Text>
              </View>
            ) : null}
          </Card>
        ) : null}

        {displayText || busy ? (
          <Card variant="outlined">
            <View style={styles.resultHeader}>
              <MaterialIcons name="article" size={20} color={t.colors.primary} />
              <Text style={[t.type.titleMedium, { color: t.colors.onSurface, flex: 1 }]}>{msg('home.transcription')}</Text>
              <Text style={[t.type.labelSmall, { color: t.colors.onSurfaceVariant }]}>
                {wordCount} {wordCount === 1 ? msg('home.word') : msg('home.words')}
              </Text>
            </View>

            {busy ? (
              <View style={styles.progressWrap}>
                <LinearProgress progress={tr.progress / 100} />
                <Text style={[t.type.labelSmall, styles.progressLabel, { color: t.colors.onSurfaceVariant }]}>
                  {msg('home.transcribingProgress', { elapsed: tr.elapsed })}{tr.progress > 0 ? ` · ${Math.round(tr.progress)}%` : ''}
                </Text>
              </View>
            ) : null}

            <SegmentedButtons<OutputFormat>
              value={format}
              onChange={setFormat}
              options={[
                { value: 'text', label: msg('home.text') },
                { value: 'timed', label: msg('home.withTimestamps'), disabled: source === 'live' },
              ]}
              style={{ marginBottom: 12 }}
            />

            {format === 'timed' ? (
              <View style={[styles.timedBox, { backgroundColor: t.colors.surfaceContainerLow, borderColor: t.colors.outlineVariant }]}>
                <Text selectable style={[t.type.bodyMedium, { color: t.colors.onSurface }]}>
                  {timedText || msg('home.timestampsHint')}
                </Text>
              </View>
            ) : (
              <TextField
                label={msg('home.recognizedTextLabel')}
                value={displayText}
                multiline
                minHeight={150}
                onChangeText={(v) => setManualText(v)}
                containerColor={t.colors.surfaceContainerLow}
              />
            )}

            <View style={styles.resultActions}>
              <Button
                label={msg('home.saveTxt')}
                icon="description"
                variant="tonal"
                onPress={() => exportFile('txt')}
                disabled={!displayText}
                style={{ flex: 1 }}
              />
              <Button
                label={msg('home.saveSrt')}
                icon="subtitles"
                variant="tonal"
                onPress={() => exportFile('srt')}
                disabled={tr.segments.length === 0}
                style={{ flex: 1 }}
              />
            </View>
          </Card>
        ) : null}

        <Card variant="elevated">
          <View style={styles.pixHeader}>
            <View style={[styles.pixBadge, { backgroundColor: t.colors.tertiaryContainer }]}>
              <MaterialIcons name="favorite" size={20} color={t.colors.onTertiaryContainer} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[t.type.titleMedium, { color: t.colors.onSurface }]}>{msg('home.supportProject')}</Text>
              <Text style={[t.type.bodySmall, { color: t.colors.onSurfaceVariant }]}>
                {msg('home.supportDesc')}
              </Text>
            </View>
          </View>
          <Image source={{ uri: pixQr }} style={styles.pixQr} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={msg('home.copyPixA11y')}
            onPress={async () => {
              await Clipboard.setStringAsync(PIX_CODE);
              snackbar.show(msg('home.pixCopied'));
            }}
            android_ripple={{ color: t.colors.primary }}
            style={({ pressed }) => [
              styles.pixKey,
              { backgroundColor: t.colors.surfaceContainerLowest, borderColor: t.colors.outlineVariant },
              pressed && { opacity: 0.85 },
            ]}
          >
            <MaterialIcons name="content-copy" size={16} color={t.colors.onSurfaceVariant} />
            <Text style={[t.type.labelLarge, styles.pixKeyText, { color: t.colors.onSurface }]}>
              {msg('home.copyPixKey')}
            </Text>
          </Pressable>
          <Text style={[t.type.bodySmall, styles.pixTip, { color: t.colors.onSurfaceVariant }]}>
            {msg('home.pixTip')}
          </Text>
          <Button
            label={msg('home.supportKofi')}
            icon="local-cafe"
            variant="tonal"
            onPress={() => Linking.openURL(KOFI_URL)}
            fullWidth
            style={styles.cardAction}
          />
        </Card>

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
            {msg('home.getmepName')}
          </Text>
          <Text style={[t.type.bodySmall, styles.center, { color: t.colors.onSurfaceVariant }]}>
            {msg('home.getmepAffiliation')}
          </Text>
          <Text style={[t.type.bodySmall, styles.center, { color: t.colors.onSurfaceVariant }]}>
            🌐 getmep-study.vercel.app · 📧 wenningtondiasx25@gmail.com
          </Text>
          <Text style={[t.type.labelSmall, styles.center, { color: t.colors.onSurfaceVariant, marginTop: 8 }]}>
            {msg('home.footerVersion', { version: APP_VERSION })}
          </Text>
        </Card>
      </Screen>

      {source !== 'import' ? (
        <ExtendedFab
          label={fabLabel}
          icon={busy ? 'hourglass-top' : isCapturing ? 'stop' : source === 'live' ? 'graphic-eq' : 'mic'}
          loading={busy || loading}
          disabled={busy}
          containerColor={
            isCapturing ? t.colors.errorContainer : busy || loading ? t.colors.surfaceContainerHighest : t.colors.primaryContainer
          }
          contentColor={
            isCapturing ? t.colors.onErrorContainer : busy || loading ? t.colors.onSurfaceVariant : t.colors.onPrimaryContainer
          }
          onPress={onFab}
          style={[styles.fab, { bottom: insets.bottom + 24 }]}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  appBarLogo: { width: 36, height: 36, borderRadius: 9, resizeMode: 'contain' },
  hero: { gap: 4, marginTop: 4 },
  modeSegment: { marginTop: 12, marginBottom: 4 },
  sectionLabel: { marginTop: 16, marginBottom: 8 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  helper: { marginTop: 8 },
  divider: { marginVertical: 16 },
  progressWrap: { marginTop: 8, gap: 4 },
  progressLabel: { marginTop: 2 },
  cardAction: { marginTop: 12 },
  resultHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  resultActions: { flexDirection: 'row', gap: 12, marginTop: 16 },
  timedBox: { borderWidth: 1, borderRadius: 12, padding: 12, minHeight: 150 },
  pixHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  pixBadge: { width: 40, height: 40, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  pixQr: { width: 168, height: 168, alignSelf: 'center', borderRadius: 12, marginTop: 16, backgroundColor: '#fff' },
  pixKey: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    borderWidth: 1, borderRadius: 999, paddingVertical: 10, paddingHorizontal: 16, marginTop: 16,
  },
  pixKeyText: {},
  pixTip: { textAlign: 'center', marginTop: 12 },
  logosRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16 },
  footerLogo: { width: 48, height: 48, resizeMode: 'contain' },
  footerGetmepWrap: { backgroundColor: '#FFFFFF', borderRadius: 8, padding: 4 },
  footerLogoGetmep: { width: 100, height: 40, resizeMode: 'contain' },
  center: { textAlign: 'center', marginTop: 4 },
  fab: { position: 'absolute', right: 16 },
});
