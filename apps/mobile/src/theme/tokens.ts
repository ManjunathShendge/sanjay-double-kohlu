// Mirrors the logo palette and typography in the web app's src/app/globals.css.
export const theme = {
  colors: {
    background: '#F8F4EC',
    surface: '#FFFDF8',
    parchment: '#EFE7D6',
    text: '#161A2E',
    muted: '#63667A',
    primary: '#13205A',
    primaryDeep: '#0B1438',
    primarySoft: '#E9EBF4',
    onPrimary: '#FFFFFF',
    border: '#E4DAC5',
    gold: '#C9A24A',
    goldLight: '#E6C97A',
    accent: '#85641A',
    accentSoft: '#F3E8CC',
    error: '#A3191F',
  },
  font: {
    display: 'CormorantGaramond_600SemiBold',
    displayBold: 'CormorantGaramond_700Bold',
    body: 'Jost_400Regular',
    medium: 'Jost_500Medium',
    semibold: 'Jost_600SemiBold',
  },
  space: { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 },
  radius: { card: 18, control: 14, pill: 999 },
} as const;
