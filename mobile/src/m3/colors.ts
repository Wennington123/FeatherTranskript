// Gerado a partir do seed #4CAF50 (GETMEP) — Material Design 3, SchemeTonalSpot.
// Não editar à mão: regenere com @material/material-color-utilities.
export type M3ColorScheme = {
  primary: string;
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  secondary: string;
  onSecondary: string;
  secondaryContainer: string;
  onSecondaryContainer: string;
  tertiary: string;
  onTertiary: string;
  tertiaryContainer: string;
  onTertiaryContainer: string;
  error: string;
  onError: string;
  errorContainer: string;
  onErrorContainer: string;
  background: string;
  onBackground: string;
  surface: string;
  onSurface: string;
  surfaceVariant: string;
  onSurfaceVariant: string;
  surfaceDim: string;
  surfaceBright: string;
  surfaceContainerLowest: string;
  surfaceContainerLow: string;
  surfaceContainer: string;
  surfaceContainerHigh: string;
  surfaceContainerHighest: string;
  inverseSurface: string;
  inverseOnSurface: string;
  inversePrimary: string;
  outline: string;
  outlineVariant: string;
  shadow: string;
  scrim: string;
  surfaceTint: string;
};

export const lightScheme: M3ColorScheme = {
  primary: '#3B6939',
  onPrimary: '#FFFFFF',
  primaryContainer: '#BCF0B4',
  onPrimaryContainer: '#235024',
  secondary: '#52634F',
  onSecondary: '#FFFFFF',
  secondaryContainer: '#D5E8CF',
  onSecondaryContainer: '#3B4B38',
  tertiary: '#38656A',
  onTertiary: '#FFFFFF',
  tertiaryContainer: '#BCEBF0',
  onTertiaryContainer: '#1F4D52',
  error: '#BA1A1A',
  onError: '#FFFFFF',
  errorContainer: '#FFDAD6',
  onErrorContainer: '#93000A',
  background: '#F7FBF1',
  onBackground: '#191D17',
  surface: '#F7FBF1',
  onSurface: '#191D17',
  surfaceVariant: '#DEE5D8',
  onSurfaceVariant: '#424940',
  surfaceDim: '#D8DBD2',
  surfaceBright: '#F7FBF1',
  surfaceContainerLowest: '#FFFFFF',
  surfaceContainerLow: '#F1F5EC',
  surfaceContainer: '#ECEFE6',
  surfaceContainerHigh: '#E6E9E0',
  surfaceContainerHighest: '#E0E4DB',
  inverseSurface: '#2D322C',
  inverseOnSurface: '#EFF2E9',
  inversePrimary: '#A1D39A',
  outline: '#72796F',
  outlineVariant: '#C2C9BD',
  shadow: '#000000',
  scrim: '#000000',
  surfaceTint: '#3B6939',
};

export const darkScheme: M3ColorScheme = {
  primary: '#A1D39A',
  onPrimary: '#0A390F',
  primaryContainer: '#235024',
  onPrimaryContainer: '#BCF0B4',
  secondary: '#BACCB3',
  onSecondary: '#253423',
  secondaryContainer: '#3B4B38',
  onSecondaryContainer: '#D5E8CF',
  tertiary: '#A0CFD4',
  onTertiary: '#00363B',
  tertiaryContainer: '#1F4D52',
  onTertiaryContainer: '#BCEBF0',
  error: '#FFB4AB',
  onError: '#690005',
  errorContainer: '#93000A',
  onErrorContainer: '#FFDAD6',
  background: '#10140F',
  onBackground: '#E0E4DB',
  surface: '#10140F',
  onSurface: '#E0E4DB',
  surfaceVariant: '#424940',
  onSurfaceVariant: '#C2C9BD',
  surfaceDim: '#10140F',
  surfaceBright: '#363A34',
  surfaceContainerLowest: '#0B0F0A',
  surfaceContainerLow: '#191D17',
  surfaceContainer: '#1D211B',
  surfaceContainerHigh: '#272B25',
  surfaceContainerHighest: '#323630',
  inverseSurface: '#E0E4DB',
  inverseOnSurface: '#2D322C',
  inversePrimary: '#3B6939',
  outline: '#8C9388',
  outlineVariant: '#424940',
  shadow: '#000000',
  scrim: '#000000',
  surfaceTint: '#A1D39A',
};

/** Aplica alfa (0–1) a uma cor hex `#RRGGBB`. Usado nas state layers do MD3. */
export function withAlpha(hex: string, alpha: number): string {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
