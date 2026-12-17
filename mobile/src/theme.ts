// Mhandisi Makini design tokens for React Native. Use these; don't add new colours in screens.

export const colors = {
  yellow500: '#FFB800', // primary action only
  yellow600: '#E6A600', // pressed
  charcoal900: '#252A2D',
  charcoal800: '#343A3F',
  white: '#FFFFFF',
  canvas: '#F7F8F6',
  surface: '#FFFFFF',
  border: '#DCE1E5',
  text: '#252A2D',
  textMuted: '#5E6872',
  textSubtle: '#7B858E',
  success: '#168A56',
  successBg: '#E9F7EF',
  info: '#2667D9',
  infoBg: '#EAF1FF',
  warning: '#A96800',
  warningBg: '#FFF3DB',
  error: '#D64545',
  errorBg: '#FEEBEB',
  focus: '#2667D9',
} as const;

export const space = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 8: 32, 10: 40, 12: 48 } as const;

export const radius = { sm: 8, md: 12, lg: 16, pill: 999 } as const;

export const fonts = {
  heading: 'Manrope_800ExtraBold',
  headingBold: 'Manrope_700Bold',
  body: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  label: 'Inter_600SemiBold',
  bodyBold: 'Inter_700Bold',
} as const;

export const type = {
  h1: { fontFamily: fonts.heading, fontSize: 28, lineHeight: 36, color: colors.text },
  h2: { fontFamily: fonts.headingBold, fontSize: 22, lineHeight: 30, color: colors.text },
  title: { fontFamily: fonts.headingBold, fontSize: 18, lineHeight: 26, color: colors.text },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24, color: colors.text },
  small: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.textMuted },
  label: { fontFamily: fonts.label, fontSize: 14, lineHeight: 20, color: colors.text },
  caption: { fontFamily: fonts.bodyMedium, fontSize: 12, lineHeight: 16, color: colors.textMuted },
} as const;

export const touchTarget = 44;
export const inputHeight = 48;

export const shadowCard = {
  shadowColor: colors.charcoal900,
  shadowOpacity: 0.08,
  shadowRadius: 18,
  shadowOffset: { width: 0, height: 4 },
  elevation: 2,
} as const;
