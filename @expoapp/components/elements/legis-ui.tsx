import React, { PropsWithChildren } from 'react';
import { LayoutChangeEvent, Pressable, StyleSheet, View, ViewStyle } from 'react-native';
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
export function Surface({ children, style, position = 'standalone' }: PropsWithChildren<{ style?: ViewStyle; position?: CardGroupPosition }>) {
  const { colors } = useAppTheme();
  return <View style={[styles.surface, cardPositionStyles[position], { backgroundColor: colors['background-card'] }, style]}>{children}</View>;
}

type CardGroupPosition = 'first' | 'middle' | 'last' | 'standalone';

// Arrange independent cards as one softly segmented group with responsive detachment.
export function CardGroup({ children, style }: PropsWithChildren<{ style?: ViewStyle }>) {
  const childList = React.Children.toArray(children);
  const [detachedKeys, setDetachedKeys] = React.useState<Set<React.Key>>(new Set());
  const setDetached = React.useCallback((key: React.Key, detached: boolean) => {
    setDetachedKeys((current) => {
      if (current.has(key) === detached) return current;
      const updated = new Set(current);
      detached ? updated.add(key) : updated.delete(key);
      return updated;
    });
  }, []);
  return <View style={[styles.cardGroup, style]}>{childList.map((child, index) => {
    const key = React.isValidElement(child) && child.key ? child.key : index;
    const groupPosition = detachedKeys.has(key) ? 'standalone' : getGroupPosition(childList, index, detachedKeys);
    const element = <CardGroupContext.Provider value={{ position: groupPosition, cardKey: key, onDetachedChange: (detached) => setDetached(key, detached) }}>{child}</CardGroupContext.Provider>;
    const separated = groupPosition === 'standalone';
    return <View key={key} style={{ marginTop: separated && index > 0 ? 12 : 0, marginBottom: separated && index < childList.length - 1 ? 12 : index < childList.length - 1 ? 4 : 0 }}>{element}</View>;
  })}</View>;
}

type CardGroupContextValue = { position: CardGroupPosition; cardKey: React.Key; onDetachedChange: (detached: boolean) => void };
const CardGroupContext = React.createContext<CardGroupContextValue | null>(null);

// Mark cards that exceed twice their initial height as visually detached.
export function SegmentedCard({ children, style, onPress }: PropsWithChildren<{ style?: ViewStyle; onPress?: () => void }>) {
  const { colors } = useAppTheme();
  const group = React.useContext(CardGroupContext);
  const position = group?.position ?? 'standalone';
  const [collapsedHeight, setCollapsedHeight] = React.useState<number | null>(null);
  const [expandedHeight, setExpandedHeight] = React.useState(0);
  const detached = collapsedHeight !== null && expandedHeight > collapsedHeight * 2;
  React.useEffect(() => { group?.onDetachedChange(detached); }, [detached, group?.cardKey, group?.onDetachedChange]);
  const onLayout = (event: LayoutChangeEvent) => {
    const height = event.nativeEvent.layout.height;
    setExpandedHeight(height);
    if (collapsedHeight === null) setCollapsedHeight(height);
  };
  const content = <View onLayout={onLayout} style={[styles.surface, cardPositionStyles[detached ? 'standalone' : position], { backgroundColor: colors['background-card'] }, style]}>{children}</View>;
  return onPress ? <Pressable onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.86 : 1 })}>{content}</Pressable> : content;
}

// Calculate visual segment boundaries around expanded cards.
function getGroupPosition(children: React.ReactNode[], index: number, detachedKeys: Set<React.Key>): CardGroupPosition {
  const key = React.isValidElement(children[index]) && children[index].key ? children[index].key : index;
  if (detachedKeys.has(key)) return 'standalone';
  const previousKey = index > 0 && React.isValidElement(children[index - 1]) && children[index - 1].key ? children[index - 1].key : index - 1;
  const nextKey = index < children.length - 1 && React.isValidElement(children[index + 1]) && children[index + 1].key ? children[index + 1].key : index + 1;
  if (index === 0 || detachedKeys.has(previousKey)) return index === children.length - 1 || detachedKeys.has(nextKey) ? 'standalone' : 'first';
  if (index === children.length - 1 || detachedKeys.has(nextKey)) return 'last';
  return 'middle';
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

const cardPositionStyles = StyleSheet.create({
  first: { borderTopLeftRadius: 24, borderTopRightRadius: 24, borderBottomLeftRadius: 6, borderBottomRightRadius: 6 },
  middle: { borderRadius: 6 },
  last: { borderTopLeftRadius: 6, borderTopRightRadius: 6, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
  standalone: { borderRadius: 24 },
});

const styles = StyleSheet.create({
  brandMark: { width: 38, height: 38, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  brandLetter: { fontFamily: 'outfit.bold.ttf' },
  eyebrow: { fontFamily: 'outfit.semiBold.ttf', letterSpacing: 1.4 },
  surface: { padding: 16 },
  cardGroup: { gap: 0 },
  pill: { borderRadius: 999, paddingHorizontal: 14, paddingVertical: 9, alignSelf: 'flex-start' },
  pillText: { fontFamily: 'outfit.semiBold.ttf' },
  documentMark: { width: 42, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  documentGlyph: { fontFamily: 'outfit.medium.ttf' },
});
