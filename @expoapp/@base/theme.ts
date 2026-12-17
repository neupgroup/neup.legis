export const Colors = {
  light: { 
    text: '#111100',
    background: '#F6F6F2',
    accent: '#927A3B'
  },
  dark: {
    text: '#F6F6F2',
    background: '#343413',
    accent: '#E2D2A0'
  },
} as const;

export type ThemeColor = keyof typeof Colors.light;
