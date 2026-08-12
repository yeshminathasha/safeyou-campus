import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet } from 'react-native';
import type { RealtimeChannel } from '@supabase/supabase-js';
import supabase from '../../config/supabase';
import { Incident } from '../../types/incident';

function toIncident(row: Record<string, unknown>): Incident {
  return {
    id: String(row.id),
    reporterId: row.reporter_id ? String(row.reporter_id) : null,
    isAnonymous: Boolean(row.is_anonymous),
    type: row.type as Incident['type'],
    description: String(row.description ?? ''),
    location: { lat: Number(row.lat ?? 0), lng: Number(row.lng ?? 0) },
    mediaUrls: Array.isArray(row.media_urls) ? (row.media_urls as string[]) : [],
    status: (row.status as Incident['status']) ?? 'submitted',
    createdAt: row.created_at,
  };
}

export default function MyReportsScreen() {
  const [reports, setReports] = useState<Incident[]>([]);

  useEffect(() => {
    let channel: RealtimeChannel | null = null;
    let active = true;

    const load = async () => {
      const { data: sessionData } = await supabase.auth.getSession();
      const uid = sessionData.session?.user.id;
      if (!uid || !active) return;
      channel = supabase
        .channel(`my-reports-${uid}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'incidents', filter: `reporter_id=eq.${uid}` }, (payload) => {
          if (payload.eventType === 'DELETE') {
            const removedId = String((payload.old as Record<string, unknown>).id);
            setReports((prev) => prev.filter((r) => r.id !== removedId));
            return;
          }
          const row = toIncident(payload.new as Record<string, unknown>);
          setReports((prev) => {
            const rest = prev.filter((r) => r.id !== row.id);
            return [row, ...rest].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
          });
        })
        .subscribe();

      const { data } = await supabase
        .from('incidents')
        .select('*')
        .eq('reporter_id', uid)
        .order('created_at', { ascending: false });
      if (active && data) setReports(data.map(toIncident));
    };
    load();

    return () => {
      active = false;
      if (channel) supabase.removeChannel(channel);
    };
  }, []);

  return (
    <FlatList
      style={styles.container}
      data={reports}
      keyExtractor={(item) => item.id}
      contentContainerStyle={{ padding: 20 }}
      renderItem={({ item }) => (
        <View style={styles.card}>
          <Text style={styles.type}>{item.type}</Text>
          <Text style={styles.status}>{item.status}</Text>
        </View>
      )}
      ListEmptyComponent={<Text style={styles.empty}>No reports submitted yet.</Text>}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'white' },
  card: { padding: 14, borderRadius: 10, backgroundColor: '#F8FAFC', marginBottom: 10 },
  type: { fontWeight: '600', textTransform: 'capitalize' },
  status: { color: '#64748B', fontSize: 12, marginTop: 4 },
  empty: { color: '#94A3B8', textAlign: 'center', marginTop: 40 },
});
