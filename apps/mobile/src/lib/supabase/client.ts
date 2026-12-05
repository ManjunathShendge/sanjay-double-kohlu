import 'react-native-url-polyfill/auto';

import { createClient, processLock, type SupabaseClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';

import { env } from '@/config/env';

let client: SupabaseClient | undefined;

export function getSupabaseClient(): SupabaseClient {
  if (!env.supabase) throw new Error('Public Supabase configuration is missing or invalid.');
  client ??= createClient(env.supabase.url, env.supabase.publishableKey, {
    auth: {
      storage: {
        getItem: (key) => SecureStore.getItemAsync(key),
        setItem: (key, value) => SecureStore.setItemAsync(key, value),
        removeItem: (key) => SecureStore.deleteItemAsync(key),
      },
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
      flowType: 'pkce',
      lock: processLock,
    },
  });
  return client;
}
