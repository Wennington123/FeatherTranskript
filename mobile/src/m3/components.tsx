import React, {
  createContext, useCallback, useContext, useEffect, useMemo, useRef, useState,
} from 'react';
import {
  Animated, Platform, Pressable, ScrollView, StyleSheet,
  Text, TextInput, View, type StyleProp, type TextInputProps, type TextStyle,
  type ViewStyle,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { withAlpha } from './colors';
import { useM3, type M3Theme } from './theme';

export type IconName = React.ComponentProps<typeof MaterialIcons>['name'];

/** Indicador de progresso circular que não depende da animação nativa do sistema. */
export function Spinner({ color, size = 18 }: { color: string; size?: number }) {
  const spin = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(spin, { toValue: 1, duration: 900, easing: (v) => v, useNativeDriver: false }),
    );
    loop.start();
    return () => loop.stop();
  }, [spin]);
  return (
    <Animated.View
      accessibilityRole="progressbar"
      style={{ transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}
    >
      <MaterialIcons name="autorenew" size={size} color={color} />
    </Animated.View>
  );
}

/* -------------------------------------------------------------------------- */
/* Button                                                                     */
/* -------------------------------------------------------------------------- */

export type ButtonVariant = 'filled' | 'tonal' | 'outlined' | 'text' | 'elevated';

function buttonPalette(variant: ButtonVariant, t: M3Theme) {
  const c = t.colors;
  switch (variant) {
    case 'tonal':
      return { bg: c.secondaryContainer, fg: c.onSecondaryContainer, border: undefined, shadow: false };
    case 'outlined':
      return { bg: 'transparent', fg: c.primary, border: c.outline, shadow: false };
    case 'text':
      return { bg: 'transparent', fg: c.primary, border: undefined, shadow: false };
    case 'elevated':
      return { bg: c.surfaceContainerLow, fg: c.primary, border: undefined, shadow: true };
    case 'filled':
    default:
      return { bg: c.primary, fg: c.onPrimary, border: undefined, shadow: false };
  }
}

export function Button({
  label, variant = 'filled', icon, onPress, disabled, loading, style, fullWidth,
}: {
  label: string;
  variant?: ButtonVariant;
  icon?: IconName;
  onPress?: () => void;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  fullWidth?: boolean;
}) {
  const t = useM3();
  const p = buttonPalette(variant, t);
  const inactive = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      disabled={inactive}
      onPress={onPress}
      android_ripple={{ color: withAlpha(p.fg, 0.12) }}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: p.bg },
        p.border ? { borderWidth: 1, borderColor: p.border } : null,
        p.shadow ? t.elevation.level1 : null,
        fullWidth && { alignSelf: 'stretch' },
        inactive && styles.disabled,
        Platform.OS === 'ios' && pressed && { opacity: 0.85 },
        style,
      ]}
    >
      {loading ? <Spinner color={p.fg} size={18} /> : icon ? <MaterialIcons name={icon} size={18} color={p.fg} /> : null}
      <Text style={[t.type.labelLarge, { color: p.fg }]} numberOfLines={1}>{label}</Text>
    </Pressable>
  );
}

/* -------------------------------------------------------------------------- */
/* Icon button                                                                */
/* -------------------------------------------------------------------------- */

export function IconButton({
  icon, onPress, label, variant = 'standard', size = 24, style,
}: {
  icon: IconName;
  onPress?: () => void;
  label: string;
  variant?: 'standard' | 'filled' | 'tonal' | 'outlined';
  size?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useM3();
  const c = t.colors;
  const palette = {
    standard: { bg: 'transparent', fg: c.onSurfaceVariant, border: undefined },
    filled: { bg: c.primary, fg: c.onPrimary, border: undefined },
    tonal: { bg: c.secondaryContainer, fg: c.onSecondaryContainer, border: undefined },
    outlined: { bg: 'transparent', fg: c.onSurfaceVariant, border: c.outline },
  }[variant];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      android_ripple={{ color: withAlpha(palette.fg, 0.12), borderless: true, radius: 24 }}
      style={({ pressed }) => [
        styles.iconButton,
        { backgroundColor: palette.bg },
        palette.border ? { borderWidth: 1, borderColor: palette.border } : null,
        Platform.OS === 'ios' && pressed && { opacity: 0.7 },
        style,
      ]}
    >
      <MaterialIcons name={icon} size={size} color={palette.fg} />
    </Pressable>
  );
}

/* -------------------------------------------------------------------------- */
/* Top app bar                                                                */
/* -------------------------------------------------------------------------- */

export function TopAppBar({
  title, leading, actions, style,
}: {
  title: string;
  leading?: React.ReactNode;
  actions?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useM3();
  return (
    <View style={[styles.topAppBar, { backgroundColor: t.colors.surface }, style]}>
      {leading ? <View style={styles.appBarLeading}>{leading}</View> : null}
      <Text
        accessibilityRole="header"
        style={[t.type.titleLarge, { color: t.colors.onSurface, flex: 1 }]}
        numberOfLines={1}
      >
        {title}
      </Text>
      {actions ? <View style={styles.appBarActions}>{actions}</View> : null}
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* Card                                                                       */
/* -------------------------------------------------------------------------- */

export function Card({
  children, variant = 'filled', style, contentStyle, onPress,
}: {
  children: React.ReactNode;
  variant?: 'filled' | 'outlined' | 'elevated';
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  onPress?: () => void;
}) {
  const t = useM3();
  const c = t.colors;
  const container = {
    filled: { backgroundColor: c.surfaceContainerHighest, ...t.elevation.level0 },
    outlined: { backgroundColor: c.surface, borderWidth: 1, borderColor: c.outlineVariant },
    elevated: { backgroundColor: c.surfaceContainerLow, ...t.elevation.level1 },
  }[variant];

  const base: StyleProp<ViewStyle> = [
    styles.card,
    { borderRadius: t.shape.medium },
    container,
    style,
  ];

  if (!onPress) {
    return <View style={[base, contentStyle]}>{children}</View>;
  }
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      android_ripple={{ color: withAlpha(c.onSurface, 0.12) }}
      style={({ pressed }) => [base, Platform.OS === 'ios' && pressed && { opacity: 0.9 }, contentStyle]}
    >
      {children}
    </Pressable>
  );
}

/* -------------------------------------------------------------------------- */
/* Segmented buttons                                                          */
/* -------------------------------------------------------------------------- */

export function SegmentedButtons<T extends string>({
  options, value, onChange, style,
}: {
  options: { value: T; label: string; icon?: IconName; disabled?: boolean }[];
  value: T;
  onChange: (v: T) => void;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useM3();
  const c = t.colors;
  return (
    <View
      accessibilityRole="tablist"
      style={[styles.segmented, { borderColor: c.outline, borderRadius: t.shape.full }, style]}
    >
      {options.map((opt, i) => {
        const selected = opt.value === value;
        const fg = selected ? c.onSecondaryContainer : c.onSurface;
        return (
          <Pressable
            key={opt.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={opt.label}
            disabled={opt.disabled}
            onPress={() => onChange(opt.value)}
            android_ripple={{ color: withAlpha(fg, 0.12) }}
            style={({ pressed }) => [
              styles.segment,
              i === 0 && { borderTopLeftRadius: t.shape.full, borderBottomLeftRadius: t.shape.full },
              i === options.length - 1 && { borderTopRightRadius: t.shape.full, borderBottomRightRadius: t.shape.full },
              i > 0 && { borderLeftWidth: 1, borderLeftColor: c.outline },
              selected && { backgroundColor: c.secondaryContainer },
              opt.disabled && styles.disabled,
              Platform.OS === 'ios' && pressed && { opacity: 0.85 },
            ]}
          >
            {selected ? <MaterialIcons name="check" size={18} color={fg} /> : null}
            <Text style={[t.type.labelLarge, { color: fg }]} numberOfLines={1}>{opt.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* Filter chip                                                                */
/* -------------------------------------------------------------------------- */

export function FilterChip({
  label, selected, onPress, disabled,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  disabled?: boolean;
}) {
  const t = useM3();
  const c = t.colors;
  const fg = selected ? c.onSecondaryContainer : c.onSurfaceVariant;
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected, disabled: !!disabled }}
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      android_ripple={{ color: withAlpha(fg, 0.12) }}
      style={({ pressed }) => [
        styles.chip,
        { borderRadius: t.shape.small, borderColor: selected ? 'transparent' : c.outline },
        selected ? { backgroundColor: c.secondaryContainer } : null,
        disabled && styles.disabled,
        Platform.OS === 'ios' && pressed && { opacity: 0.85 },
      ]}
    >
      {selected ? <MaterialIcons name="check" size={16} color={fg} /> : null}
      <Text style={[t.type.labelLarge, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

/* -------------------------------------------------------------------------- */
/* Text field (filled)                                                        */
/* -------------------------------------------------------------------------- */

export function TextField({
  label, value, onChangeText, minHeight = 56, multiline, containerColor, inputStyle, ...rest
}: TextInputProps & {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  minHeight?: number;
  containerColor?: string;
  inputStyle?: StyleProp<TextStyle>;
}) {
  const t = useM3();
  const c = t.colors;
  const [focused, setFocused] = useState(false);
  return (
    <View
      style={[
        styles.textField,
        {
          backgroundColor: containerColor ?? c.surfaceContainerHighest,
          borderBottomColor: focused ? c.primary : c.onSurfaceVariant,
          borderRadius: t.shape.extraSmall,
        },
      ]}
    >
      <Text style={[t.type.labelSmall, { color: focused ? c.primary : c.onSurfaceVariant }]}>
        {label}
      </Text>
      <TextInput
        {...rest}
        value={value}
        onChangeText={onChangeText}
        multiline={multiline}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholderTextColor={withAlpha(c.onSurfaceVariant, 0.7)}
        accessibilityLabel={label}
        style={[
          t.type.bodyLarge,
          { color: c.onSurface, padding: 0, minHeight, textAlignVertical: multiline ? 'top' : 'center' },
          inputStyle,
        ]}
      />
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* Progress + divider                                                         */
/* -------------------------------------------------------------------------- */

export function LinearProgress({ progress }: { progress?: number }) {
  const t = useM3();
  const c = t.colors;
  const slide = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (progress != null) return;
    const loop = Animated.loop(
      Animated.timing(slide, { toValue: 1, duration: 1400, useNativeDriver: true }),
    );
    loop.start();
    return () => loop.stop();
  }, [progress, slide]);

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={progress != null ? { min: 0, max: 100, now: Math.round(progress * 100) } : undefined}
      style={[styles.linearTrack, { backgroundColor: withAlpha(c.primary, 0.24) }]}
    >
      {progress == null ? (
        <Animated.View
          style={{
            width: '40%',
            height: '100%',
            backgroundColor: c.primary,
            borderRadius: t.shape.full,
            transform: [
              {
                translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [-160, 420] }),
              },
            ],
          }}
        />
      ) : (
        <View
          style={{
            width: `${Math.max(2, Math.min(100, progress * 100))}%`,
            height: '100%',
            backgroundColor: c.primary,
            borderRadius: t.shape.full,
          }}
        />
      )}
    </View>
  );
}

export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  const t = useM3();
  return <View style={[{ height: 1, backgroundColor: t.colors.outlineVariant }, style]} />;
}

/* -------------------------------------------------------------------------- */
/* Extended FAB                                                               */
/* -------------------------------------------------------------------------- */

export function ExtendedFab({
  label, icon, onPress, loading, disabled, containerColor, contentColor, style,
}: {
  label: string;
  icon: IconName;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  containerColor?: string;
  contentColor?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useM3();
  const c = t.colors;
  const bg = containerColor ?? c.primaryContainer;
  const fg = contentColor ?? c.onPrimaryContainer;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled, busy: !!loading }}
      disabled={disabled}
      onPress={onPress}
      android_ripple={{ color: withAlpha(fg, 0.12) }}
      style={({ pressed }) => [
        styles.fab,
        { backgroundColor: bg, borderRadius: t.shape.large },
        t.elevation.level2,
        disabled && !loading && styles.disabled,
        Platform.OS === 'ios' && pressed && { opacity: 0.9 },
        style,
      ]}
    >
      {loading ? <Spinner color={fg} size={22} /> : <MaterialIcons name={icon} size={24} color={fg} />}
      <Text style={[t.type.labelLarge, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

/* -------------------------------------------------------------------------- */
/* List item                                                                  */
/* -------------------------------------------------------------------------- */

export function ListItem({
  leading, title, description, trailing, style,
}: {
  leading?: IconName;
  title: string;
  description?: string;
  trailing?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useM3();
  const c = t.colors;
  return (
    <View style={[styles.listItem, style]}>
      {leading ? (
        <View style={[styles.listLeading, { backgroundColor: withAlpha(c.primary, 0.12) }]}>
          <MaterialIcons name={leading} size={20} color={c.primary} />
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        <Text style={[t.type.bodyLarge, { color: c.onSurface }]}>{title}</Text>
        {description ? (
          <Text style={[t.type.bodyMedium, { color: c.onSurfaceVariant }]}>{description}</Text>
        ) : null}
      </View>
      {trailing}
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* Snackbar                                                                   */
/* -------------------------------------------------------------------------- */

type SnackbarOptions = { actionLabel?: string; onAction?: () => void; duration?: number };
type SnackbarState = { id: number; message: string; actionLabel?: string; onAction?: () => void };

const SnackbarContext = createContext<{ show: (message: string, options?: SnackbarOptions) => void }>({
  show: () => {},
});

export function useSnackbar() {
  return useContext(SnackbarContext);
}

export function SnackbarProvider({ children }: { children: React.ReactNode }) {
  const t = useM3();
  const insets = useSafeAreaInsets();
  const [snack, setSnack] = useState<SnackbarState | null>(null);
  const anim = useRef(new Animated.Value(0)).current;
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hide = useCallback(() => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
    Animated.timing(anim, { toValue: 0, duration: 150, useNativeDriver: true }).start(({ finished }) => {
      if (finished) setSnack(null);
    });
  }, [anim]);

  const show = useCallback(
    (message: string, options?: SnackbarOptions) => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
      setSnack({ id: Date.now(), message, actionLabel: options?.actionLabel, onAction: options?.onAction });
      Animated.timing(anim, { toValue: 1, duration: 200, useNativeDriver: true }).start();
      hideTimer.current = setTimeout(hide, options?.duration ?? 4500);
    },
    [anim, hide],
  );

  useEffect(() => () => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
  }, []);

  const value = useMemo(() => ({ show }), [show]);

  return (
    <SnackbarContext.Provider value={value}>
      <View style={{ flex: 1 }}>
        {children}
        {snack ? (
          <Animated.View
            pointerEvents="box-none"
            style={[
              styles.snackbarWrap,
              { bottom: insets.bottom + 88, opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] },
            ]}
          >
            <View
              accessibilityLiveRegion="polite"
              style={[styles.snackbar, { backgroundColor: t.colors.inverseSurface, borderRadius: t.shape.extraSmall }, t.elevation.level3]}
            >
              <Text style={[t.type.bodyMedium, { color: t.colors.inverseOnSurface, flex: 1 }]}>
                {snack.message}
              </Text>
              {snack.actionLabel ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => { snack.onAction?.(); hide(); }}
                  android_ripple={{ color: withAlpha(t.colors.inversePrimary, 0.16) }}
                  style={styles.snackbarAction}
                >
                  <Text style={[t.type.labelLarge, { color: t.colors.inversePrimary }]}>
                    {snack.actionLabel}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          </Animated.View>
        ) : null}
      </View>
    </SnackbarContext.Provider>
  );
}

/* -------------------------------------------------------------------------- */
/* Styles                                                                     */
/* -------------------------------------------------------------------------- */

export function Screen({
  children, style,
}: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const t = useM3();
  return (
    <ScrollView
      style={[{ flex: 1, backgroundColor: t.colors.surface }, style]}
      contentContainerStyle={styles.screenContent}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 40,
    paddingHorizontal: 24,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    overflow: 'hidden',
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  topAppBar: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 4,
    gap: 4,
  },
  appBarLeading: { marginRight: 4 },
  appBarActions: { flexDirection: 'row', alignItems: 'center' },
  card: { overflow: 'hidden', padding: 16 },
  segmented: { flexDirection: 'row', borderWidth: 1, overflow: 'hidden' },
  segment: {
    flex: 1,
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 8,
  },
  chip: {
    minHeight: 32,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    overflow: 'hidden',
  },
  textField: { borderBottomWidth: 1, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12, gap: 2 },
  linearTrack: { height: 4, borderRadius: 999, overflow: 'hidden', justifyContent: 'center' },
  fab: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    overflow: 'hidden',
  },
  listItem: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  listLeading: { width: 32, height: 32, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  snackbarWrap: { position: 'absolute', left: 16, right: 16 },
  snackbar: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  snackbarAction: { paddingHorizontal: 8, paddingVertical: 6, borderRadius: 999, overflow: 'hidden' },
  screenContent: { padding: 16, paddingBottom: 120, gap: 16 },
  disabled: { opacity: 0.38 },
});
