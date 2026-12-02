// Design tokens taken from the QOVRA Figma file.
export const colors = {
  background: '#F5F8F8',
  surface: '#FFFFFF',
  primary: '#0C5963',
  primarySoft: '#E6F2F3',
  primaryTint: '#E8F4F5',
  accent: '#0891B2',
  accentLight: '#11A3C4',
  text: '#16363D',
  textMuted: '#61777D',
  textSubtle: '#94A3B8',
  slate: '#1E293B',
  border: '#DDE7E8',
  borderStrong: '#C9D7D9',
  success: '#16A34A',
  successSoft: '#DCFCE7',
  warning: '#D97706',
  warningSoft: '#FEF3C7',
  danger: '#DC2626',
  dangerSoft: '#FEE2E2',
  medication: '#FCE4E4',
  medicationText: '#B42318',
  mental: '#EDE4FC',
  mentalText: '#6D28D9',
  telehealth: '#DDF5EA',
  telehealthText: '#047857',
  overlay: 'rgba(22, 54, 61, 0.45)',
  white: '#FFFFFF',
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 14,
  xl: 20,
  xxl: 28,
  pill: 999,
} as const;

export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

export const type = {
  display: { fontFamily: fonts.bold, fontSize: 28, lineHeight: 36, color: colors.text },
  title: { fontFamily: fonts.bold, fontSize: 22, lineHeight: 30, color: colors.text },
  heading: { fontFamily: fonts.semibold, fontSize: 18, lineHeight: 25, color: colors.text },
  label: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20, color: colors.text },
  body: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.textMuted },
  bodyStrong: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 20, color: colors.text },
  small: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, color: colors.textMuted },
  smallStrong: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 17, color: colors.text },
  button: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 23 },
} as const;

export const shadow = {
  card: {
    shadowColor: '#16363D',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  floating: {
    shadowColor: '#16363D',
    shadowOpacity: 0.12,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
} as const;
