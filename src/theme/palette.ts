// Paleta do Cuidar+: as mesmas cores do app, suavizadas.
// Regra: fundos claros/neutros, cor forte só em ícones, selos e botões.

export type ThemeMode = 'auto' | 'light' | 'dark';

export type Palette = {
  bg: string;
  card: string;
  ink: string;
  mute: string;
  line: string;
  btn: string;
  onBtn: string;
  sos: string;
  onSos: string;
  blue: string;
  blueTint: string;
  teal: string;
  tealTint: string;
  amberInk: string;
  amberTint: string;
  rose: string;
  danger: string;
};

export const lightPalette: Palette = {
  bg: '#FAF6EF',
  card: '#FFFFFF',
  ink: '#1F2F46',
  mute: '#5B6678',
  line: '#E6DFD2',
  btn: '#2F7A71',
  onBtn: '#FFFFFF',
  sos: '#B0577A',
  onSos: '#FFFFFF',
  blue: '#3F6FB0',
  blueTint: '#E9F0FA',
  teal: '#2F7A71',
  tealTint: '#E5F2F0',
  amberInk: '#8A5A10',
  amberTint: '#FBF0DC',
  rose: '#B0577A',
  danger: '#B3261E',
};

export const darkPalette: Palette = {
  bg: '#121A26',
  card: '#1B2535',
  ink: '#EAF0F8',
  mute: '#A8B4C6',
  line: '#2B3A50',
  btn: '#7FCBC0',
  onBtn: '#0E1B2B',
  sos: '#E59BB8',
  onSos: '#2A0F1B',
  blue: '#8DB4EB',
  blueTint: '#1D2C45',
  teal: '#7FCBC0',
  tealTint: '#1E3A3A',
  amberInk: '#E0B060',
  amberTint: '#3A2F18',
  rose: '#E59BB8',
  danger: '#F2B8B5',
};
