import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, ScrollView, Alert } from 'react-native';
import type { RealtimeChannel } from '@supabase/supabase-js';
import supabase from '../../config/supabase';
import { logout } from '../../services/authService';
import { stopLocationHeartbeat } from '../../services/locationService';
import { AppUser } from '../../types/user';

function toAppUser(row: Record<string, unknown>): AppUser {
  return {
    uid: String(row.id),
    fullName: String(row.full_name ?? ''),
    studentId: String(row.student_id ?? ''),
    university: String(row.university ?? ''),
    email: String(row.email ?? ''),
    phone: row.phone ? String(row.phone) : undefined,
    verified: Boolean(row.verified),
    currentStatus: (row.current_status as AppUser['currentStatus']) ?? 'safe',
    lastActiveAt: row.last_active_at,
    lastKnownLocation:
      row.last_known_lat != null && row.last_known_lng != null
        ? { lat: Number(row.last_known_lat), lng: Number(row.last_known_lng), accuracy: Number(row.last_known_accuracy ?? 0) }
        : undefined,
    silentAlertMode: Boolean(row.silent_alert_mode),
    autoSosOnFall: Boolean(row.auto_sos_on_fall),
    hasOnboarded: Boolean(row.has_onboarded),
    pushToken: row.push_token ? String(row.push_token) : undefined,
  };
}

export default function MyAccountScreen() {
  const [profile, setProfile] = useState<AppUser | null>(null);
  const [fullName, setFullName] = useState('');

  useEffect(() => {
    let channel: RealtimeChannel | null = null;
    let active = true;

    const load = async () => {
      const { data: sessionData } = await supabase.auth.getSession();
      const uid = sessionData.session?.user.id;
      if (!uid || !active) return;
      channel = supabase
        .channel(`account-users-${uid}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'users', filter: `id=eq.${uid}` }, (payload) => {
          if (payload.eventType === 'DELETE') return;
          const data = toAppUser(payload.new as Record<string, unknown>);
          setProfile(data);
          setFullName(data.fullName);
        })
        .subscribe();

      const { data } = await supabase.from('users').select('*').eq('id', uid).maybeSingle();
      if (active && data) {
        const profile = toAppUser(data);
        setProfile(profile);
        setFullName(profile.fullName);
      }
    };
    load();

    return () => {
      active = false;
      if (channel) supabase.removeChannel(channel);
    };
  }, []);

  const saveName = async () => {
    const { data: sessionData } = await supabase.auth.getSession();
    const uid = sessionData.session?.user.id;
    if (!uid) return;
    await supabase.from('users').update({ full_name: fullName }).eq('id', uid);
  };

  const handleLogout = async () => {
    await stopLocationHeartbeat();
    await logout();
    // RootNavigator's onAuthStateChanged listener automatically routes
    // back to AuthNavigator (Login screen) the instant this resolves.
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 20 }}>
      <Text style={styles.title}>My Account</Text>
      {profile && (
        <>
          <Text style={styles.label}>Student ID: {profile.studentId}</Text>
          <Text style={styles.label}>University: {profile.university}</Text>

          <Text style={styles.sectionTitle}>Full Name</Text>
          <TextInput style={styles.input} value={fullName} onChangeText={setFullName} onBlur={saveName} />

          <Pressable style={styles.logoutButton} onPress={() => Alert.alert('Log out?', 'You will need to log in again.', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Log Out', style: 'destructive', onPress: handleLogout },
          ])}>
            <Text style={styles.logoutText}>Log Out</Text>
          </Pressable>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'white' },
  title: { fontSize: 20, fontWeight: '700', marginBottom: 16 },
  label: { color: '#475569', marginBottom: 6 },
  sectionTitle: { fontWeight: '600', fontSize: 12, color: '#64748B', marginTop: 16, marginBottom: 8, textTransform: 'uppercase' },
  input: { borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 8, padding: 12, marginBottom: 20 },
  logoutButton: { borderWidth: 1, borderColor: '#DC2626', padding: 14, borderRadius: 8, alignItems: 'center', marginTop: 20 },
  logoutText: { color: '#DC2626', fontWeight: '700' },
});
