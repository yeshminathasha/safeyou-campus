import React, { useEffect, useState } from 'react';
import { View, Text, Switch, StyleSheet, ScrollView } from 'react-native';
import type { RealtimeChannel } from '@supabase/supabase-js';
import supabase from '../../config/supabase';

export default function PrivacySecurityScreen() {
  const [autoSosOnFall, setAutoSosOnFall] = useState(true);
  const [silentAlertMode, setSilentAlertMode] = useState(false);
  const [smartOfflineDetection, setSmartOfflineDetection] = useState(true);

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
          const data = payload.new as Record<string, unknown>;
          setAutoSosOnFall(Boolean(data.auto_sos_on_fall ?? true));
          setSilentAlertMode(Boolean(data.silent_alert_mode ?? false));
        })
        .subscribe();

      const { data } = await supabase.from('users').select('*').eq('id', uid).maybeSingle();
      if (active && data) {
        setAutoSosOnFall(Boolean(data.auto_sos_on_fall ?? true));
        setSilentAlertMode(Boolean(data.silent_alert_mode ?? false));
      }
    };
    load();

    return () => {
      active = false;
      if (channel) supabase.removeChannel(channel);
    };
  }, []);

  const update = async (field: string, value: boolean) => {
    const { data: sessionData } = await supabase.auth.getSession();
    const uid = sessionData.session?.user.id;
    if (!uid) return;
    // smartOfflineDetection has no dedicated column in the users table — the
    // toggle is kept client-side; autoSosOnFall/silentAlertMode persist below.
    const columns: Record<string, string> = { autoSosOnFall: 'auto_sos_on_fall', silentAlertMode: 'silent_alert_mode' };
    const column = columns[field];
    if (!column) return;
    await supabase.from('users').update({ [column]: value }).eq('id', uid);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 20 }}>
      <Text style={styles.title}>Privacy & Security</Text>

      <Text style={styles.sectionTitle}>Safety Preferences</Text>
      <View style={styles.row}>
        <Text style={styles.label}>Auto-SOS on fall detection</Text>
        <Switch value={autoSosOnFall} onValueChange={(v) => { setAutoSosOnFall(v); update('autoSosOnFall', v); }} />
      </View>
      <View style={styles.row}>
        <Text style={styles.label}>Smart device offline detection</Text>
        <Switch value={smartOfflineDetection} onValueChange={(v) => { setSmartOfflineDetection(v); update('smartOfflineDetection', v); }} />
      </View>
      <View style={styles.row}>
        <Text style={styles.label}>Silent alert mode</Text>
        <Switch value={silentAlertMode} onValueChange={(v) => { setSilentAlertMode(v); update('silentAlertMode', v); }} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'white' },
  title: { fontSize: 20, fontWeight: '700', marginBottom: 16 },
  sectionTitle: { fontWeight: '600', fontSize: 12, color: '#64748B', marginBottom: 10, textTransform: 'uppercase' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  label: { fontSize: 15, flex: 1, marginRight: 10 },
});
