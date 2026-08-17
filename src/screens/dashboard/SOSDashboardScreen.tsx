import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, SafeAreaView } from 'react-native';
import type { RealtimeChannel } from '@supabase/supabase-js';
import supabase from '../../config/supabase';
import SOSButton from '../../components/SOSButton';
import StatusBadge from '../../components/StatusBadge';
import QuickActionGrid from '../../components/QuickActionGrid';
import { AppUser } from '../../types/user';
import { colors, radii, spacing } from '../../theme/colors';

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
    biometricEnabled: Boolean(row.biometric_enabled),
    defaultAnonymous: Boolean(row.default_anonymous),
    hasOnboarded: Boolean(row.has_onboarded),
    pushToken: row.push_token ? String(row.push_token) : undefined,
  };
}

export default function SOSDashboardScreen({ navigation }: any) {
  const [profile, setProfile] = useState<AppUser | null>(null);

  useEffect(() => {
    let channel: RealtimeChannel | null = null;
    let active = true;

    const load = async () => {
      const { data: sessionData } = await supabase.auth.getSession();
      const uid = sessionData.session?.user.id;
      if (!uid || !active) return;
      // Live subscription — reflects real-time status/location changes from the
      // 60s heartbeat and any Edge Function updates (e.g. offline-suspected).
      channel = supabase
        .channel(`user-${uid}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'users', filter: `id=eq.${uid}` }, (payload) => {
          if (payload.eventType === 'DELETE') return;
          setProfile(toAppUser(payload.new as Record<string, unknown>));
        })
        .subscribe();

      const { data } = await supabase.from('users').select('*').eq('id', uid).maybeSingle();
      if (active && data) setProfile(toAppUser(data));
    };
    load();

    return () => {
      active = false;
      if (channel) supabase.removeChannel(channel);
    };
  }, []);

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView style={styles.container} contentContainerStyle={{ padding: spacing.xl, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View>
            <Text style={styles.appName}>SafeYou-Campus</Text>
            <Text style={styles.welcome}>{profile ? `Hi, ${profile.fullName.split(' ')[0] || 'there'}` : 'Welcome back'}</Text>
          </View>
          {profile && <StatusBadge status={profile.currentStatus} />}
        </View>

        <View style={styles.sosCard}>
          <SOSButton />
          <Text style={styles.sosHint}>Press and hold for 3 seconds in an emergency</Text>
        </View>

        <Text style={styles.sectionTitle}>Quick Help</Text>
        <QuickActionGrid
          actions={[
            { label: 'Campus Security', icon: 'shield-checkmark', onPress: () => {} },
            { label: 'Local Police', icon: 'call', onPress: () => {} },
            { label: 'Contacts', icon: 'people', onPress: () => navigation.navigate('TrustedContacts') },
            { label: 'Hospital', icon: 'medkit', onPress: () => {} },
          ]}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.xl },
  appName: { fontSize: 20, fontWeight: '800', color: colors.text },
  welcome: { color: colors.textSecondary, fontSize: 13, marginTop: 2 },
  sosCard: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.xl,
    alignItems: 'center',
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.xxl,
  },
  sosHint: { color: colors.textMuted, fontSize: 12, marginTop: spacing.lg, textAlign: 'center' },
  sectionTitle: { fontWeight: '700', fontSize: 13, color: colors.textMuted, marginBottom: spacing.md, textTransform: 'uppercase', letterSpacing: 0.5 },
});
