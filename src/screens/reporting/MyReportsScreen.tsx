import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet, Pressable, Alert, ActivityIndicator, SafeAreaView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';
import type { RealtimeChannel } from '@supabase/supabase-js';
import supabase from '../../config/supabase';
import { fetchMyIncidents } from '../../services/incidentService';
import { Incident, IncidentType } from '../../types/incident';
import { colors, radii, spacing } from '../../theme/colors';

const TYPE_LABELS: Record<IncidentType, string> = {
  harassment: 'Harassment',
  stalking: 'Stalking',
  ragging: 'Ragging',
  'unsafe-area': 'Unsafe Area',
  hazard: 'Hazard',
  other: 'Other',
};

const STATUS_META: Record<Incident['status'], { label: string; color: string; bg: string }> = {
  submitted: { label: 'Submitted', color: colors.mintDark, bg: colors.mintSoft },
  'under-review': { label: 'Under Review', color: colors.amber, bg: colors.amberSoft },
  resolved: { label: 'Resolved', color: colors.textSecondary, bg: colors.slateSoft },
};

function formatDate(value: any): string {
  const d = new Date(value);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) +
    ' · ' + d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}

function reportToText(report: Incident): string {
  const lines = [
    'SafeYou-Campus Incident Report',
    '==============================',
    `ID: ${report.id}`,
    `Type: ${TYPE_LABELS[report.type] ?? report.type}`,
    `Status: ${STATUS_META[report.status].label}`,
    `Reported: ${formatDate(report.createdAt)}`,
    `Location: ${report.location.lat.toFixed(6)}, ${report.location.lng.toFixed(6)}`,
    `Posted anonymously: ${report.isAnonymous ? 'Yes' : 'No'}`,
    '',
    'Details:',
    report.description || '(no details provided)',
  ];
  if (report.mediaUrls.length) {
    lines.push('', 'Attachments:', ...report.mediaUrls.map((u) => `  ${u}`));
  }
  return lines.join('\n');
}

export default function MyReportsScreen() {
  const [reports, setReports] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [sharingId, setSharingId] = useState<string | null>(null);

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
          const row = payload.new as Record<string, unknown>;
          const next: Incident = {
            id: String(row.id),
            reporterId: row.reporter_id ? String(row.reporter_id) : null,
            isAnonymous: Boolean(row.is_anonymous),
            type: (row.type as IncidentType) ?? 'other',
            description: String(row.description ?? ''),
            location: { lat: Number(row.lat ?? 0), lng: Number(row.lng ?? 0) },
            mediaUrls: Array.isArray(row.media_urls) ? (row.media_urls as string[]) : [],
            status: (row.status as Incident['status']) ?? 'submitted',
            createdAt: row.created_at,
          };
          setReports((prev) => {
            const rest = prev.filter((r) => r.id !== next.id);
            return [next, ...rest].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
          });
        })
        .subscribe();

      try {
        const data = await fetchMyIncidents();
        if (active) setReports(data);
      } catch (err: any) {
        Alert.alert('Could not load reports', err.message);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();

    return () => {
      active = false;
      if (channel) supabase.removeChannel(channel);
    };
  }, []);

  const shareReport = useCallback(async (report: Incident) => {
    setSharingId(report.id);
    try {
      const available = await Sharing.isAvailableAsync();
      if (!available) {
        Alert.alert('Sharing unavailable', 'This device does not support the share sheet.');
        return;
      }
      const fileName = `incident-report-${report.id.slice(0, 8)}.txt`;
      const fileUri = `${FileSystem.cacheDirectory ?? ''}${fileName}`;
      await FileSystem.writeAsStringAsync(fileUri, reportToText(report), { encoding: FileSystem.EncodingType.UTF8 });
      await Sharing.shareAsync(fileUri, {
        mimeType: 'text/plain',
        dialogTitle: `Share ${TYPE_LABELS[report.type] ?? 'incident'} report`,
        UTI: 'public.text',
      });
    } catch (err: any) {
      Alert.alert('Share failed', err.message);
    } finally {
      setSharingId(null);
    }
  }, []);

  const renderCard = ({ item }: { item: Incident }) => {
    const status = STATUS_META[item.status];
    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.typeIcon}>
            <Ionicons name="alert-circle-outline" size={18} color={colors.mintDark} />
          </View>
          <View style={styles.cardTitleWrap}>
            <Text style={styles.cardTitle}>{TYPE_LABELS[item.type] ?? item.type}</Text>
            <Text style={styles.cardDate}>{formatDate(item.createdAt)}</Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: status.bg }]}>
            <Text style={[styles.statusText, { color: status.color }]}>{status.label}</Text>
          </View>
        </View>

        {item.description ? (
          <Text style={styles.cardDesc} numberOfLines={2}>{item.description}</Text>
        ) : null}

        <View style={styles.cardFooter}>
          <View style={styles.chipRow}>
            {item.isAnonymous && (
              <View style={styles.anonChip}>
                <Ionicons name="eye-off-outline" size={12} color={colors.textSecondary} />
                <Text style={styles.anonChipText}>Anonymous</Text>
              </View>
            )}
            <Text style={styles.coords}>
              {item.location.lat.toFixed(4)}, {item.location.lng.toFixed(4)}
            </Text>
          </View>
          <Pressable style={styles.shareButton} onPress={() => shareReport(item)} disabled={sharingId !== null}>
            {sharingId === item.id ? (
              <ActivityIndicator size="small" color={colors.mintDark} />
            ) : (
              <>
                <Ionicons name="share-outline" size={16} color={colors.mintDark} />
                <Text style={styles.shareText}>Share</Text>
              </>
            )}
          </Pressable>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <FlatList
        style={styles.container}
        data={reports}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: spacing.xl, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.title}>My Reports</Text>
              <Text style={styles.subtitle}>
                {loading ? 'Loading your reports…' : reports.length === 0 ? 'Reports you submit appear here.' : `${reports.length} report${reports.length === 1 ? '' : 's'} · shareable as text files`}
              </Text>
            </View>
            <View style={styles.headerIcon}>
              <Ionicons name="document-text" size={22} color={colors.mintDark} />
            </View>
          </View>
        }
        renderItem={renderCard}
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator color={colors.mint} style={{ marginTop: 48 }} />
          ) : (
            <View style={styles.empty}>
              <Ionicons name="document-text-outline" size={40} color={colors.textFaint} />
              <Text style={styles.emptyTitle}>No reports yet</Text>
              <Text style={styles.emptyBody}>
                Your submissions will show up here — even the anonymous ones — so you can track their status.
              </Text>
            </View>
          )
        }
      />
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
  card: { backgroundColor: colors.card, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.lg, marginBottom: spacing.md },
  cardHeader: { flexDirection: 'row', alignItems: 'center' },
  typeIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.mintFaint,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  cardTitleWrap: { flex: 1 },
  cardTitle: { fontSize: 15, fontWeight: '700', color: colors.text, textTransform: 'capitalize' },
  cardDate: { fontSize: 11, color: colors.textFaint, marginTop: 2 },
  statusBadge: { borderRadius: radii.pill, paddingHorizontal: 10, paddingVertical: 4 },
  statusText: { fontSize: 11, fontWeight: '700' },
  cardDesc: { color: colors.textSecondary, fontSize: 13, lineHeight: 19, marginTop: spacing.md },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.lg },
  chipRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexShrink: 1 },
  anonChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.cardMuted,
    borderRadius: radii.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  anonChipText: { fontSize: 10, fontWeight: '600', color: colors.textSecondary },
  coords: { color: colors.textFaint, fontSize: 11 },
  shareButton: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 6, paddingHorizontal: 4 },
  shareText: { color: colors.mintDark, fontSize: 13, fontWeight: '700' },
  empty: { alignItems: 'center', marginTop: 64, gap: 8, paddingHorizontal: spacing.xl },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  emptyBody: { fontSize: 13, color: colors.textMuted, textAlign: 'center', lineHeight: 19 },
});