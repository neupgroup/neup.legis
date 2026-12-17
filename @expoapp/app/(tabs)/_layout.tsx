import { NativeTabs } from 'expo-router/native-tabs';
import { useAppTheme } from '@/components/theme/AppThemeProvider';

// Keep the primary Legis destinations in the native tab bar.
export default function TabLayout() {
  const { colors } = useAppTheme();
  return (
    <NativeTabs
      backgroundColor={colors['background--lvl1']}
      iconColor={{ default: colors.muted, selected: colors.text }}
      rippleColor={`${colors.accent}24`}
      indicatorColor={colors.subtle}
      labelVisibilityMode="labeled"
      labelStyle={{
        default: { color: colors.muted, fontFamily: 'outfit.medium.ttf', fontSize: 12 },
        selected: { color: colors.text, fontFamily: 'outfit.medium.ttf', fontSize: 12 },
      }}
    >
      <NativeTabs.Trigger name="home">
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'house', selected: 'house.fill' }} md="home" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="documents">
        <NativeTabs.Trigger.Label>Documents</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'doc.text', selected: 'doc.text.fill' }} md="description" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="templates">
        <NativeTabs.Trigger.Label>Templates</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'square.grid.2x2', selected: 'square.grid.2x2.fill' }} md="grid_view" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="profile">
        <NativeTabs.Trigger.Label>Profile</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'person.crop.circle', selected: 'person.crop.circle.fill' }} md="person" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
