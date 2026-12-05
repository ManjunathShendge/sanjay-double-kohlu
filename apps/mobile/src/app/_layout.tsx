import { CormorantGaramond_600SemiBold, CormorantGaramond_700Bold } from '@expo-google-fonts/cormorant-garamond';
import { Jost_400Regular, Jost_500Medium, Jost_600SemiBold } from '@expo-google-fonts/jost';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { AppProviders } from '@/providers/app-providers';
import { theme } from '@/theme/tokens';

export { ErrorBoundary } from 'expo-router';

// Each screen renders its own heading, so the native header only provides the back button.
export default function RootLayout() {
  const [loaded, error] = useFonts({ CormorantGaramond_600SemiBold, CormorantGaramond_700Bold, Jost_400Regular, Jost_500Medium, Jost_600SemiBold });
  if (!loaded && !error) return null;
  return (
    <AppProviders>
      <StatusBar style="dark" />
      <Stack screenOptions={{ title: '', headerShadowVisible: false, headerBackButtonDisplayMode: 'minimal',
        headerStyle: { backgroundColor: theme.colors.background }, headerTintColor: theme.colors.primary,
        contentStyle: { backgroundColor: theme.colors.background } }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      </Stack>
    </AppProviders>
  );
}
