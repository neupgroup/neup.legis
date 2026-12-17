import { Stack } from 'expo-router';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppThemeProvider } from '@/components/theme/AppThemeProvider';
import { AuthSessionProvider } from '@neup/auth/AuthSessionProvider';
import outfitFonts from '@base/fonts/outfitfonts';
import OutfitBold from '@base/fonts/outfit.bold.ttf';
import OutfitMedium from '@base/fonts/outfit.medium.ttf';
import OutfitRegular from '@base/fonts/outfit.regular.ttf';
import OutfitSemiBold from '@base/fonts/outfit.semibold.ttf';

SplashScreen.preventAutoHideAsync();

// Load Legis typography before showing the first screen.
export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    [outfitFonts.regular]: OutfitRegular,
    [outfitFonts.medium]: OutfitMedium,
    [outfitFonts.semiBold]: OutfitSemiBold,
    [outfitFonts.bold]: OutfitBold,
  });

  useEffect(() => {
    if (fontsLoaded) void SplashScreen.hideAsync();
  }, [fontsLoaded]);

  if (!fontsLoaded) return null;

  return (
    <SafeAreaProvider>
      <AppThemeProvider>
        <AuthSessionProvider successRoute="/(tabs)/home">
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="templates/[slug]" options={{ presentation: 'card' }} />
            <Stack.Screen name="templates/[slug]/create" options={{ presentation: 'card' }} />
            <Stack.Screen name="documents/[slug]" options={{ presentation: 'card' }} />
            <Stack.Screen name="viewer/pdf" options={{ presentation: 'card', gestureEnabled: true }} />
            <Stack.Screen name="auth/index" options={{ presentation: 'modal' }} />
          </Stack>
        </AuthSessionProvider>
      </AppThemeProvider>
    </SafeAreaProvider>
  );
}
