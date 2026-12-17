import { PropsWithChildren } from 'react';
import { Pressable, StyleSheet, View, ViewStyle } from 'react-native';
import { Text } from '@neup/components/ui/text';
import { useAppTheme } from '@/components/theme/AppThemeProvider';

// Render the compact Legis wordmark used by the reference app's section headers.
export function BrandMark() {
  const { colors } = useAppTheme();
  return <View style={[styles.brandMark, { backgroundColor: colors.text }]}><Text size={17} color="#fff" style={styles.brandLetter}>L</Text></View>;
}

// Display a small uppercase section label with the app's Outfit typography.
export function Eyebrow({ children }: PropsWithChildren) {
  const { colors } = useAppTheme();
  return <Text size={11} color={colors.muted} style={styles.eyebrow}>{children}</Text>;
}

// Render a reusable rounded surface that follows the selected color scheme.
export function Surface({ children, style }: PropsWithChildren<{ style?: ViewStyle }>) {
  const { colors } = useAppTheme();
  return <View style={[styles.surface, { backgroundColor: colors['background-card'], borderColor: colors.border }, style]}>{children}</View>;
}

// Render a pill action using the app's soft accent treatment.
export function ActionPill({ label, onPress, muted = false }: { label: string; onPress: () => void; muted?: boolean }) {
  const { colors } = useAppTheme();
  return <Pressable onPress={onPress} style={({ pressed }) => [styles.pill, { backgroundColor: muted ? colors['background--lvl1'] : colors.subtle, opacity: pressed ? 0.75 : 1 }]}><Text size={13} color={colors.text} style={styles.pillText}>{label}</Text></Pressable>;
}

// Draw a document mark from native text glyphs so the UI works on iOS and Android.
export function DocumentMark({ tone = 'green' }: { tone?: 'green' | 'amber' | 'blue' }) {
  const { colors } = useAppTheme();
  const palette = tone === 'amber' ? ['#f6eedb', '#98783b'] : tone === 'blue' ? ['#e6eff0', '#50777c'] : [colors.subtle, colors.accent];
  return <View style={[styles.documentMark, { backgroundColor: palette[0] }]}><Text size={19} color={palette[1]} style={styles.documentGlyph}>▤</Text></View>;
}

const styles = StyleSheet.create({
  brandMark: { width: 38, height: 38, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  brandLetter: { fontFamily: 'outfit.bold.ttf' },
  eyebrow: { fontFamily: 'outfit.semiBold.ttf', letterSpacing: 1.4 },
  surface: { borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, padding: 18 },
  pill: { borderRadius: 999, paddingHorizontal: 14, paddingVertical: 9, alignSelf: 'flex-start' },
  pillText: { fontFamily: 'outfit.semiBold.ttf' },
  documentMark: { width: 42, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  documentGlyph: { fontFamily: 'outfit.medium.ttf' },
});
