import type { TextStyle } from 'react-native';

export type Palette = {
  scheme: 'light' | 'dark';
  bg: string;
  surface: string;
  surfaceAlt: string;
  surfacePressed: string;
  text: string;
  textMuted: string;
  textFaint: string;
  border: string;
  primary: string;
  primaryPressed: string;
  primarySoft: string;
  onPrimary: string;
  success: string;
  successSoft: string;
  error: string;
  errorSoft: string;
  star: string;
  overlay: string;
  brandDark: string;
  onBrandDark: string;
  mapLand: string;
  mapRoad: string;
  mapRoadBorder: string;
  mapPark: string;
  shadow: string;
};

export const lightColors: Palette = {
  scheme: 'light',
  bg: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceAlt: '#F4F5F7',
  surfacePressed: '#ECEDF0',
  text: '#1C1C1E',
  textMuted: '#6E7079',
  textFaint: '#A0A3AD',
  border: '#E8E9ED',
  primary: '#FF7622',
  primaryPressed: '#E9640F',
  primarySoft: '#FFF1E7',
  onPrimary: '#FFFFFF',
  success: '#12A150',
  successSoft: '#E7F6EE',
  error: '#E5484D',
  errorSoft: '#FDECEC',
  star: '#FFB800',
  overlay: 'rgba(12,12,16,0.5)',
  brandDark: '#121223',
  onBrandDark: '#FFFFFF',
  mapLand: '#F5F4F1',
  mapRoad: '#FFFFFF',
  mapRoadBorder: '#ECE7DF',
  mapPark: '#C9EDD0',
  shadow: '#1C1C1E',
};

export const darkColors: Palette = {
  scheme: 'dark',
  bg: '#0E0E11',
  surface: '#18181D',
  surfaceAlt: '#232329',
  surfacePressed: '#2C2C33',
  text: '#F2F2F5',
  textMuted: '#A1A3AD',
  textFaint: '#6C6E78',
  border: '#2A2B32',
  primary: '#FF7A2E',
  primaryPressed: '#E9640F',
  primarySoft: '#36231A',
  onPrimary: '#FFFFFF',
  success: '#2BC46B',
  successSoft: '#15291E',
  error: '#FF6369',
  errorSoft: '#3A1B1D',
  star: '#FFC233',
  overlay: 'rgba(0,0,0,0.6)',
  brandDark: '#121223',
  onBrandDark: '#FFFFFF',
  mapLand: '#1D1E24',
  mapRoad: '#2B2C34',
  mapRoadBorder: '#33343D',
  mapPark: '#1F3426',
  shadow: '#000000',
};

export const radius = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 28,
};

export const type = {
  title: { fontSize: 28, fontWeight: '800', letterSpacing: -0.4 },
  h1: { fontSize: 24, fontWeight: '800', letterSpacing: -0.3 },
  h2: { fontSize: 20, fontWeight: '700', letterSpacing: -0.2 },
  h3: { fontSize: 17, fontWeight: '700' },
  body: { fontSize: 15, fontWeight: '400' },
  bodyStrong: { fontSize: 15, fontWeight: '600' },
  caption: { fontSize: 13, fontWeight: '400' },
  small: { fontSize: 12, fontWeight: '500' },
} satisfies Record<string, TextStyle>;

export const money = (value: number) => `${value.toLocaleString('ru-RU')} ₸`;
