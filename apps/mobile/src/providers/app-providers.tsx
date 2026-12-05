import NetInfo from '@react-native-community/netinfo';
import { focusManager, onlineManager, QueryClientProvider } from '@tanstack/react-query';
import { type PropsWithChildren, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { env } from '@/config/env';
import { createQueryClient } from '@/lib/query/client';
import { getSupabaseClient } from '@/lib/supabase/client';
import { AuthProvider } from '@/features/auth';

export function AppProviders({ children }: PropsWithChildren) {
  const [queryClient] = useState(createQueryClient);

  useEffect(() => {
    const supabase = env.supabase ? getSupabaseClient() : null;
    const updateAppState = (state: string | null | undefined) => {
      const active = state === 'active';
      focusManager.setFocused(active);
      if (active) supabase?.auth.startAutoRefresh();
      else supabase?.auth.stopAutoRefresh();
    };
    updateAppState(AppState.currentState);
    const appStateSubscription = AppState.addEventListener('change', updateAppState);
    const unsubscribeNetwork = NetInfo.addEventListener((state) => {
      onlineManager.setOnline(state.isConnected !== false && state.isInternetReachable !== false);
    });
    // Prevent cached customer data surviving a sign-out or account switch.
    const authSubscription = supabase?.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT' || event === 'SIGNED_IN') queryClient.clear();
    });
    return () => {
      appStateSubscription.remove();
      unsubscribeNetwork();
      authSubscription?.data.subscription.unsubscribe();
      supabase?.auth.stopAutoRefresh();
    };
  }, [queryClient]);

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}><AuthProvider>{children}</AuthProvider></QueryClientProvider>
    </SafeAreaProvider>
  );
}
