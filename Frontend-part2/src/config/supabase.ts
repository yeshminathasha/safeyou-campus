import 'react-native-url-polyfill/auto';

import { createClient, type SupportedStorage } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import type { Database } from '@/types/database';

/**
 * Supabase's storage interface (getItem/setItem/removeItem) doesn't match
 * SecureStore's API (getItemAsync/setItemAsync/deleteItemAsync), so this
 * adapts one to the other. Tokens go through SecureStore, never AsyncStorage.
 */
class ExpoSecureStoreAdapter implements SupportedStorage {
  getItem(key: string): Promise<string | null> {
    return SecureStore.getItemAsync(key);
  }

  setItem(key: string, value: string): Promise<void> {
    return SecureStore.setItemAsync(key, value);
  }

  removeItem(key: string): Promise<void> {
    return SecureStore.deleteItemAsync(key);
  }
}

/**
 * SecureStore has no web implementation, so on Platform.OS === 'web' we fall
 * back to localStorage instead. This is NOT secure storage — localStorage is
 * plaintext and readable by any script on the page — and must never be
 * relied on beyond local dev testing. It exists purely so development can
 * proceed on web while Expo Go's current Play Store release hasn't caught up
 * with this project's Expo SDK 57 yet; drop this fallback (or gate it behind
 * a dev-only flag) once testing moves back to a real iOS/Android target.
 */
class WebLocalStorageAdapter implements SupportedStorage {
  getItem(key: string): string | null {
    return window.localStorage.getItem(key);
  }

  setItem(key: string, value: string): void {
    window.localStorage.setItem(key, value);
  }

  removeItem(key: string): void {
    window.localStorage.removeItem(key);
  }
}

const authStorage: SupportedStorage =
  Platform.OS === 'web' ? new WebLocalStorageAdapter() : new ExpoSecureStoreAdapter();

function requireEnvVar(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(
      `Missing ${name}. Set it in .env before starting the app — see .env.example.`
    );
  }
  if (value.toLowerCase().includes('placeholder')) {
    throw new Error(
      `${name} is still set to a placeholder value. Replace it in .env with your real Supabase project value before starting the app.`
    );
  }
  return value;
}

const supabaseUrl = requireEnvVar(
  'EXPO_PUBLIC_SUPABASE_URL',
  process.env.EXPO_PUBLIC_SUPABASE_URL
);
const supabaseAnonKey = requireEnvVar(
  'EXPO_PUBLIC_SUPABASE_ANON_KEY',
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY
);

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: authStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
