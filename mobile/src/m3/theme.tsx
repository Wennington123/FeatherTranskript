import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme, type TextStyle, type ViewStyle } from 'react-native';
import { darkScheme, lightScheme, type M3ColorScheme } from './colors';

/**
 * Escala tipográfica Material 3 (type scale baseline).
 * No Android a fonte padrão do sistema já é a Roboto, então não é preciso embarcar fontes.
 */
export const fontFamily = {
  regular: 'Manrope-Regular',
  medium: 'Manrope-Medium',
  bold: 'Manrope-Bold',
} as const;

export const typeScale = {
  displayLarge: { fontSize: 57, lineHeight: 64, letterSpacing: -0.25, fontFamily: 'Manrope-Regular' },
  displayMedium: { fontSize: 45, lineHeight: 52, letterSpacing: 0, fontFamily: 'Manrope-Regular' },
  displaySmall: { fontSize: 36, lineHeight: 44, letterSpacing: 0, fontFamily: 'Manrope-Regular' },
  headlineLarge: { fontSize: 32, lineHeight: 40, letterSpacing: 0, fontFamily: 'Manrope-Regular' },
  headlineMedium: { fontSize: 28, lineHeight: 36, letterSpacing: 0, fontFamily: 'Manrope-Regular' },
  headlineSmall: { fontSize: 24, lineHeight: 32, letterSpacing: 0, fontFamily: 'Manrope-Regular' },
  titleLarge: { fontSize: 22, lineHeight: 28, letterSpacing: 0, fontFamily: 'Manrope-Regular' },
  titleMedium: { fontSize: 16, lineHeight: 24, letterSpacing: 0.15, fontFamily: 'Manrope-Medium' },
  titleSmall: { fontSize: 14, lineHeight: 20, letterSpacing: 0.1, fontFamily: 'Manrope-Medium' },
  bodyLarge: { fontSize: 16, lineHeight: 24, letterSpacing: 0.5, fontFamily: 'Manrope-Regular' },
  bodyMedium: { fontSize: 14, lineHeight: 20, letterSpacing: 0.25, fontFamily: 'Manrope-Regular' },
  bodySmall: { fontSize: 12, lineHeight: 16, letterSpacing: 0.4, fontFamily: 'Manrope-Regular' },
  labelLarge: { fontSize: 14, lineHeight: 20, letterSpacing: 0.1, fontFamily: 'Manrope-Medium' },
  labelMedium: { fontSize: 12, lineHeight: 16, letterSpacing: 0.5, fontFamily: 'Manrope-Medium' },
  labelSmall: { fontSize: 11, lineHeight: 16, letterSpacing: 0.5, fontFamily: 'Manrope-Medium' },
} satisfies Record<string, TextStyle>;

export type M3TypeScale = typeof typeScale;

/** Shape tokens (dp). */
export const shape = {
  none: 0,
  extraSmall: 4,
  small: 8,
  medium: 12,
  large: 16,
  largeIncreased: 20,
  extraLarge: 28,
  extraExtraLarge: 48,
  full: 999,
} as const;

/** Espaçamento base do MD3 (sistema de 8dp). */
export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;

/** Elevação: combina tonal tint (surface) + sombra sutil. */
export const elevation = {
  level0: {} as ViewStyle,
  level1: { elevation: 1, shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 3, shadowOffset: { width: 0, height: 1 } } as ViewStyle,
  level2: { elevation: 3, shadowColor: '#000', shadowOpacity: 0.14, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } } as ViewStyle,
  level3: { elevation: 6, shadowColor: '#000', shadowOpacity: 0.16, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } } as ViewStyle,
} as const;

/** Motion (transições MD3, ms + curva emphasized). */
export const motion = {
  short1: 50,
  short2: 100,
  short4: 200,
  medium2: 300,
  long2: 500,
  emphasized: 'cubic-bezier(0.2, 0, 0, 1)',
} as const;

/** Opacidades de state layer (hover/focus/pressed) do MD3. */
export const stateLayer = { hover: 0.08, focus: 0.1, pressed: 0.12, dragged: 0.16 } as const;

export type M3Theme = {
  dark: boolean;
  colors: M3ColorScheme;
  type: M3TypeScale;
  shape: typeof shape;
  spacing: typeof spacing;
  elevation: typeof elevation;
  motion: typeof motion;
};

const buildTheme = (dark: boolean): M3Theme => ({
  dark,
  colors: dark ? darkScheme : lightScheme,
  type: typeScale,
  shape,
  spacing,
  elevation,
  motion,
});

const M3Context = createContext<M3Theme>(buildTheme(false));

export function M3Provider({
  children,
  mode = 'auto',
}: {
  children: React.ReactNode;
  /** 'auto' segue o tema do sistema (Android 10+). */
  mode?: 'auto' | 'light' | 'dark';
}) {
  const system = useColorScheme();
  const dark = mode === 'auto' ? system === 'dark' : mode === 'dark';
  const value = useMemo(() => buildTheme(dark), [dark]);
  return <M3Context.Provider value={value}>{children}</M3Context.Provider>;
}

export function useM3(): M3Theme {
  return useContext(M3Context);
}
