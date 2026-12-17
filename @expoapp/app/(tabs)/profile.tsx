import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Text } from '@neup/components/ui/text';
import { useAuthSession } from '@neup/auth/AuthSessionProvider';
import { useAppTheme, type ThemePreference } from '@/components/theme/AppThemeProvider';
import { BrandMark, Eyebrow, Surface } from '@/components/elements/legis-ui';

const THEME_OPTIONS: ThemePreference[] = ['System', 'Light', 'Dark'];

// Provide account entry and appearance controls for the Legis mobile workspace.
export default function ProfileScreen() {
  const { colors, preference, setPreference } = useAppTheme();
  const { authenticated } = useAuthSession();
  const router = useRouter();

  return (
    <SafeAreaView edges={['top']} style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.heading}><Eyebrow>YOUR WORKSPACE</Eyebrow><Text size={30} color={colors.text} style={styles.title}>Profile</Text><Text size={14} lineHeight={21} color={colors.muted}>Manage your Legis account and app preferences.</Text></View>
        <Surface style={styles.account}><BrandMark /><View style={styles.accountCopy}><Text size={16} color={colors.text} style={styles.sectionTitle}>{authenticated ? 'Your Legis account' : 'Sign in to Legis'}</Text><Text size={13} color={colors.muted}>{authenticated ? 'Your documents stay connected to your account.' : 'Sign in to access your personal legal workspace.'}</Text></View><Text onPress={() => router.push('/auth')} size={22} color={colors.muted}>›</Text></Surface>
        {!authenticated && <Text onPress={() => router.push('/auth')} style={[styles.signIn, { backgroundColor: colors.text }]}><Text size={14} color="#fff" style={styles.signInText}>Continue to sign in</Text></Text>}
        <View style={styles.section}><Eyebrow>APPEARANCE</Eyebrow><Text size={20} color={colors.text} style={styles.sectionTitle}>Choose your theme</Text><Surface style={styles.preferenceList}>{THEME_OPTIONS.map((option, index) => <View key={option} style={[styles.preferenceRow, index < THEME_OPTIONS.length - 1 && { borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth }]}><Text size={14} color={colors.text}>{option}</Text><Text onPress={() => setPreference(option)} size={14} color={preference === option ? colors.accent : colors.muted} style={styles.preferenceAction}>{preference === option ? '● Selected' : 'Select'}</Text></View>)}</Surface></View>
        <Surface style={styles.about}><Text size={14} color={colors.text} style={styles.sectionTitle}>About Legis</Text><Text size={13} lineHeight={19} color={colors.muted}>A calmer place to prepare, organize, and keep track of legal documents.</Text><Text size={12} color={colors.muted}>Neup Legis · Mobile workspace</Text></Surface>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 }, content: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 36, gap: 16 }, heading: { gap: 6, marginBottom: 5 }, title: { fontFamily: 'outfit.semiBold.ttf' }, account: { flexDirection: 'row', alignItems: 'center', gap: 13 }, accountCopy: { flex: 1, gap: 5 }, sectionTitle: { fontFamily: 'outfit.semiBold.ttf' }, signIn: { borderRadius: 15, padding: 15, alignItems: 'center', marginTop: -5 }, signInText: { fontFamily: 'outfit.semiBold.ttf' }, section: { gap: 9, marginTop: 8 }, preferenceList: { paddingHorizontal: 16, paddingVertical: 2 }, preferenceRow: { minHeight: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, preferenceAction: { fontFamily: 'outfit.semiBold.ttf' }, about: { gap: 8, marginTop: 4 },
});
