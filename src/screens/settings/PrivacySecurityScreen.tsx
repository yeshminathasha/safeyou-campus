import React, { useEffect, useState } from 'react';
import { View, Text, Switch, StyleSheet, ScrollView, Pressable, SafeAreaView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { RealtimeChannel } from '@supabase/supabase-js';
import supabase from '../../config/supabase';
import { colors, radii, spacing } from '../../theme/colors';

type SharingMode = 'always' | 'sos-only' | 'never';

const SHARING_OPTIONS: { key: SharingMode; label: string; hint: string }[] = [
  { key: 'always', label: 'Always', hint: 'Live location to trusted contacts' },
  { key: 'sos-only', label: 'SOS only', hint: 'Shared during an active alert' },
  { key: 'never', label: 'Never', hint: 'No location sharing' },
];

export default function PrivacySecurityScreen() {
  const [autoSosOnFall, setAutoSosOnFall] = useState(true);
  const [silentAlertMode, setSilentAlertMode] = useState(false);
  const [smartOfflineDetection, setSmartOfflineDetection] = useState(true);
  const [defaultAnonymous, setDefaultAnonymous] = useState(false);
  const [sharingMode, setSharingMode] = useState<SharingMode>('always');

  useEffect(() => {
    let channel: RealtimeChannel | null = null;
    let active = true;

    const load = async () => {
      const { data: sessionData } = await supabase.auth.getSession();
      const uid = sessionData.session?.user.id;
      if (!uid || !active) return;
      channel = supabase
        .channel(`privacy-users-${uid}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'users', filter: `id=eq.${uid}` }, (payload) => {
          if (payload.eventType === 'DELETE') return;
          apply(payload.new as Record<string, unknown>);
        })
        .subscribe();

      const { data } = await supabase.from('users').select('*').eq('id', uid).maybeSingle();
      if (active && data) apply(data);
    };
    load();

    return () => {
      active = false;
      if (channel) supabase.removeChannel(channel);
    };
  }, []);

  const apply = (row: Record<string, unknown>) => {
    setAutoSosOnFall(Boolean(row.auto_sos_on_fall ?? true));
    setSilentAlertMode(Boolean(row.silent_alert_mode ?? false));
    setDefaultAnonymous(Boolean(row.default_anonymous ?? false));
    const mode = row.location_sharing_mode as SharingMode;
    if (mode === 'always' || mode === 'sos-only' || mode === 'never') setSharingMode(mode);
  };

  const update = async (columns: Record<string, unknown>) => {
    const { data: sessionData } = await supabase.auth.getSession();
    const uid = sessionData.session?.user.id;
    if (!uid) return;
    await supabase.from('users').update(columns).eq('id', uid);
  };

  const toggleRow = (
    icon: keyof typeof Ionicons.glyphMap,
    label: string,
    hint: string,
    value: boolean,
    onChange: (v: boolean) => void,
  ) => (
    <View style={styles.toggleRow}>
      <View style={styles.toggleIcon}>
        <Ionicons name={icon} size={20} color={colors.mintDark} />
      </View>
      <View style={styles.toggleTextWrap}>
        <Text style={styles.toggleLabel}>{label}</Text>
        <Text style={styles.toggleHint}>{hint}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ true: colors.mint, false: colors.borderStrong }}
        thumbColor="#FFFFFF"
      />
    </View>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView style={styles.container} contentContainerStyle={{ padding: spacing.xl, paddingBottom: 48 }} showsVerticalScrollIndicator={false}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.title}>Privacy & Security</Text>
            <Text style={styles.subtitle}>Control what the app watches, shares, and remembers.</Text>
          </View>
          <View style={styles.headerIcon}>
            <Ionicons name="lock-closed" size={22} color={colors.mintDark} />
          </View>
        </View>

        <Text style={styles.sectionLabel}>Safety Preferences</Text>
        <View style={styles.card}>
          {toggleRow('walk-outline', 'Auto-SOS on fall detection', 'Triggers SOS if a sudden fall is detected while a journey is active.', autoSosOnFall, (v) => {
            setAutoSosOnFall(v);
            update({ auto_sos_on_fall: v });
          })}
          <View style={styles.divider} />
          {toggleRow('cloud-offline-outline', 'Smart device offline detection', 'Marks you offline-suspected when the heartbeat stops.', smartOfflineDetection, (v) => {
            setSmartOfflineDetection(v);
          })}
          <View style={styles.divider} />
          {toggleRow('notifications-off-outline', 'Silent alert mode', 'No sound or vibration — SOS still notifies your contacts.', silentAlertMode, (v) => {
            setSilentAlertMode(v);
            update({ silent_alert_mode: v });
          })}
        </View>

        <Text style={styles.sectionLabel}>Location Sharing</Text>
        <View style={styles.card}>
          <View style={styles.segmentedWrap}>
            {SHARING_OPTIONS.map((opt, i) => {
              const active = sharingMode === opt.key;
              return (
                <Pressable
                  key={opt.key}
                  style={[styles.segment, i === 0 && styles.segmentFirst, active && styles.segmentActive]}
                  onPress={() => {
                    setSharingMode(opt.key);
                    update({ location_sharing_mode: opt.key });
                  }}
                >
                  <Text style={[styles.segmentText, active && styles.segmentTextActive]}>{opt.label}</Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={styles.segmentHint}>{SHARING_OPTIONS.find((o) => o.key === sharingMode)?.hint}</Text>
        </View>

        <Text style={styles.sectionLabel}>Identity</Text>
        <View style={styles.card}>
          {toggleRow('eye-off-outline', 'Anonymous by default', 'New incident reports default to anonymous. You can still override per report.', defaultAnonymous, (v) => {
            setDefaultAnonymous(v);
            update({ default_anonymous: v });
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1, backgroundColor: colors.background },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.xl },
  title: { fontSize: 24, fontWeight: '800', color: colors.text },
  subtitle: { color: colors.textSecondary, fontSize: 13, marginTop: 2 },
  headerIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.mintSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing.sm,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.xl,
  },
  toggleRow: { flexDirection: 'row', alignItems: 'center' },
  toggleIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.mintFaint,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  toggleTextWrap: { flex: 1, marginRight: spacing.md },
  toggleLabel: { fontSize: 15, fontWeight: '600', color: colors.text },
  toggleHint: { fontSize: 12, color: colors.textMuted, marginTop: 2, lineHeight: 16 },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.lg },
  segmentedWrap: { flexDirection: 'row', backgroundColor: colors.cardMuted, borderRadius: radii.md, padding: 4 },
  segment: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: radii.sm,
  },
  segmentFirst: {},
  segmentActive: { backgroundColor: colors.mint, shadowColor: colors.mintDark, shadowOpacity: 0.3, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
  segmentText: { fontSize: 13, fontWeight: '600', color: colors.textMuted },
  segmentTextActive: { color: '#FFFFFF', fontWeight: '700' },
  segmentHint: { fontSize: 12, color: colors.textMuted, marginTop: spacing.md, textAlign: 'center' },
});