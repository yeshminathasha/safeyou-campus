import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import supabase from '../config/supabase';

// Remote push notifications were removed from Expo Go with SDK 53 — only a
// development/production build can register tokens. Check before touching
// any expo-notifications API so Expo Go sessions never throw on login.
const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

export async function registerPushToken() {
  if (!Device.isDevice) return; // push tokens require a real device, not a simulator
  if (isExpoGo) {
    console.info('Push notifications skipped — running in Expo Go (use a development build).');
    return;
  }

  try {
    const { status: existing } = await Notifications.getPermissionsAsync();
    let finalStatus = existing;
    if (existing !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') return;

    const tokenData = await Notifications.getExpoPushTokenAsync();
    const { data: sessionData } = await supabase.auth.getSession();
    const uid = sessionData.session?.user.id;
    if (uid) {
      const { error } = await supabase.from('users').update({ push_token: tokenData.data }).eq('id', uid);
      if (error) console.warn('Failed to persist push token', error.message);
    }
  } catch (err) {
    console.warn('Push token registration skipped', err);
  }
}