import React, { useCallback, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, Pressable, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import type { RealtimeChannel } from '@supabase/supabase-js';
import supabase from '../../config/supabase';
import SOSButton from '../../components/SOSButton';
import StatusBadge from '../../components/StatusBadge';
import QuickActionGrid from '../../components/QuickActionGrid';
import Card from '../../components/ui/Card';
import Chip from '../../components/ui/Chip';
import { AppUser } from '../../types/user';
import { colors, spacing, typography } from '../../theme';

type Contact = { id: string; name: string; phone: string; is_primary: boolean };

const INCIDENT_TYPES = ['General', 'Harassment', 'Stalking', 'Unsafe Area', 'Other'];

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

function timeAgo(iso: unknown): string {
  if (!iso) return 'never';
  const then = new Date(String(iso)).getTime();
  const diffSec = Math.max(0, Math.floor((Date.now() - then) / 1000));
  if (diffSec < 60) return 'just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  return `${Math.floor(diffSec / 3600)}h ago`;
}

export default function SOSDashboardScreen({ navigation }: any) {
  const [profile, setProfile] = useState<AppUser | null>(null);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [selectedContactId, setSelectedContactId] = useState<string | null>(null);
  const [incidentType, setIncidentType] = useState('General');
  const [notifyPolice, setNotifyPolice] = useState(false);
  const [notifyHospital, setNotifyHospital] = useState(false);

  const loadContacts = useCallback(async (uid: string) => {
    const { data: contactRows } = await supabase
      .from('trusted_contacts')
      .select('id, name, phone, is_primary')
      .eq('user_id', uid)
      .order('added_at', { ascending: false });
    if (!contactRows) return;

    setContacts(contactRows as Contact[]);
    setSelectedContactId((prev) => {
      // Keep the current selection if it's still valid.
      if (prev && contactRows.some((c) => c.id === prev)) return prev;
      const primary = contactRows.find((c: any) => c.is_primary);
      if (primary) return primary.id;
      if (contactRows.length === 1) return contactRows[0].id;
      return null;
    });
  }, []);

  // Runs every time this tab gains focus — e.g. after adding a contact in
  // Settings and tapping back to Dashboard. Tab screens stay mounted in
  // React Navigation, so a plain useEffect on mount only fires once ever.
  useFocusEffect(
    useCallback(() => {
      let active = true;
      let userChannel: RealtimeChannel | null = null;
      let contactsChannel: RealtimeChannel | null = null;

      const load = async () => {
        const { data: sessionData } = await supabase.auth.getSession();
        const uid = sessionData.session?.user.id;
        if (!uid || !active) return;

        const { data } = await supabase.from('users').select('*').eq('id', uid).maybeSingle();
        if (active && data) setProfile(toAppUser(data));

        await loadContacts(uid);

        userChannel = supabase
          .channel(`user-${uid}`)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'users', filter: `id=eq.${uid}` }, (payload) => {
            if (payload.eventType === 'DELETE') return;
            setProfile(toAppUser(payload.new as Record<string, unknown>));
          })
          .subscribe();

        contactsChannel = supabase
          .channel(`dashboard-contacts-${uid}`)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'trusted_contacts', filter: `user_id=eq.${uid}` }, () => {
            loadContacts(uid);
          })
          .subscribe();
      };
      load();

      return () => {
        active = false;
        if (userChannel) supabase.removeChannel(userChannel);
        if (contactsChannel) supabase.removeChannel(contactsChannel);
      };
    }, [loadContacts]),
  );

  const firstName = profile?.fullName?.split(' ')[0] || 'there';
  const selectedContact = contacts.find((c) => c.id === selectedContactId);

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: spacing.xl, paddingBottom: spacing.huge }}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Hi, {firstName} 👋</Text>
          <Text style={typography.caption}>Last check-in {timeAgo(profile?.lastActiveAt)}</Text>
        </View>
        {profile && <StatusBadge status={profile.currentStatus} />}
      </View>

      <Card style={styles.sosCard} elevated={false}>
        <Text style={styles.sosCardTitle}>In danger right now?</Text>
        <Text style={styles.sosCardBody}>
          {selectedContact ? `Sends automatically to ${selectedContact.name}. Add police/hospital below if needed.` : 'Add a trusted contact in Settings to use SOS.'}
        </Text>

        {contacts.length > 1 && (
          <>
            <Text style={styles.pickerLabel}>Send to</Text>
            <View style={styles.chipRow}>
              {contacts.map((c) => (
                <Chip key={c.id} label={c.is_primary ? `${c.name} ★` : c.name} active={selectedContactId === c.id} onPress={() => setSelectedContactId(c.id)} />
              ))}
            </View>
          </>
        )}

        <Text style={styles.pickerLabel}>Incident type</Text>
        <View style={styles.chipRow}>
          {INCIDENT_TYPES.map((t) => (
            <Chip key={t} label={t} active={incidentType === t} onPress={() => setIncidentType(t)} />
          ))}
        </View>

        <Text style={styles.pickerLabel}>Also alert (optional)</Text>
        <View style={styles.chipRow}>
          <Chip label="Campus Police" active={notifyPolice} onPress={() => setNotifyPolice((v) => !v)} />
          <Chip label="Hospital" active={notifyHospital} onPress={() => setNotifyHospital((v) => !v)} />
        </View>

        <View style={styles.sosWrap}>
          <SOSButton
            contact={selectedContact ? { id: selectedContact.id, name: selectedContact.name, phone: selectedContact.phone } : null}
            incidentType={incidentType}
            userFullName={profile?.fullName ?? 'A user'}
            notifyPolice={notifyPolice}
            notifyHospital={notifyHospital}
          />
        </View>
      </Card>

      <Text style={styles.sectionTitle}>Quick Emergency Contacts</Text>
      <QuickActionGrid
        actions={[
          { label: 'Campus Security', icon: 'shield-checkmark', tint: colors.primaryDark, onPress: () => Linking.openURL('tel:+94112000000') },
          { label: 'Local Police', icon: 'call', tint: colors.danger, onPress: () => Linking.openURL('tel:119') },
          { label: 'Trusted Contacts', icon: 'people', tint: colors.warning, onPress: () => navigation.navigate('Settings', { screen: 'TrustedContacts' }) },
          { label: 'Hospital', icon: 'medkit', tint: colors.success, onPress: () => Linking.openURL('tel:1990') },
        ]}
      />

      <Text style={styles.sectionTitle}>Safety Tools</Text>
      <View style={{ gap: spacing.sm }}>
        <Pressable onPress={() => navigation.navigate('Tracking')}>
          <Card style={styles.toolRow} elevated={false}>
            <Ionicons name="navigate-circle-outline" size={22} color={colors.primaryDark} />
            <View style={{ flex: 1, marginLeft: spacing.md }}>
              <Text style={typography.bodyStrong}>Walk With Me</Text>
              <Text style={typography.caption}>Share a live journey with a safety timer</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.ink300} />
          </Card>
        </Pressable>
        <Pressable onPress={() => navigation.navigate('Reporting')}>
          <Card style={styles.toolRow} elevated={false}>
            <Ionicons name="alert-circle-outline" size={22} color={colors.warning} />
            <View style={{ flex: 1, marginLeft: spacing.md }}>
              <Text style={typography.bodyStrong}>Report an Incident</Text>
              <Text style={typography.caption}>Anonymous or identified reporting</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.ink300} />
          </Card>
        </Pressable>
        <Pressable onPress={() => navigation.navigate('Map')}>
          <Card style={styles.toolRow} elevated={false}>
            <Ionicons name="map-outline" size={22} color={colors.success} />
            <View style={{ flex: 1, marginLeft: spacing.md }}>
              <Text style={typography.bodyStrong}>Campus Heatmap</Text>
              <Text style={typography.caption}>See recently reported risk zones</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.ink300} />
          </Card>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.xl },
  greeting: { ...typography.h1, marginBottom: 2 },
  sosCard: { backgroundColor: colors.ink, alignItems: 'center', paddingVertical: spacing.xxl, marginBottom: spacing.xxl },
  sosCardTitle: { color: colors.white, fontSize: 17, fontWeight: '800', marginBottom: 6 },
  sosCardBody: { color: colors.ink300, fontSize: 13, textAlign: 'center', lineHeight: 19, marginBottom: spacing.lg, paddingHorizontal: spacing.md },
  pickerLabel: { color: colors.ink300, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', alignSelf: 'flex-start', marginBottom: spacing.sm, marginTop: spacing.sm },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md, alignSelf: 'stretch' },
  sosWrap: { alignItems: 'center', marginTop: spacing.md },
  sectionTitle: { ...typography.overline, marginBottom: spacing.md, marginTop: spacing.xl },
  toolRow: { flexDirection: 'row', alignItems: 'center' },
});