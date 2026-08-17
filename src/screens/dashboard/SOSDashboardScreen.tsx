import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Image, Pressable, StyleSheet } from 'react-native';
import type { RealtimeChannel } from '@supabase/supabase-js';
import MapView, { Marker } from 'react-native-maps';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import supabase from '../../config/supabase';
import SOSButton from '../../components/SOSButton';
import StatusBadge from '../../components/StatusBadge';
import QuickActionGrid from '../../components/QuickActionGrid';
import { AppUser } from '../../types/user';
import { colors, radius, spacing, typography, shadow } from '../../theme/theme';

function toAppUser(row: Record<string, unknown>): AppUser {
  return {
    uid: String(row.id),
    fullName: String(row.full_name ?? ''),
    studentId: String(row.student_id ?? ''),
    university: String(row.university ?? ''),
    email: String(row.email ?? ''),
    phone: row.phone ? String(row.phone) : undefined,
    photoUrl: row.photo_url ? String(row.photo_url) : undefined,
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

export default function SOSDashboardScreen({ navigation }: any) {
  const [profile, setProfile] = useState<AppUser | null>(null);
  const [addressLabel, setAddressLabel] = useState<string | null>(null);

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

  useEffect(() => {
    let cancelled = false;
    const loc = profile?.lastKnownLocation;
    if (!loc) return;
    Location.reverseGeocodeAsync({ latitude: loc.lat, longitude: loc.lng })
      .then(([place]) => {
        if (cancelled || !place) return;
        const line = [place.name, place.street].filter(Boolean).join(', ');
        setAddressLabel(line || null);
      })
      .catch(() => {
        // Reverse geocoding is best-effort — fall back to raw coordinates in the UI.
      });
    return () => {
      cancelled = true;
    };
  }, [profile?.lastKnownLocation?.lat, profile?.lastKnownLocation?.lng]);

  const loc = profile?.lastKnownLocation;

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: spacing.xxxl }}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Ionicons name="shield-checkmark" size={20} color={colors.navy} />
          <Text style={styles.appName}>SafeYou-Campus</Text>
        </View>
        <Pressable onPress={() => navigation.navigate('MyAccount')}>
          {profile?.photoUrl ? (
            <Image source={{ uri: profile.photoUrl }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarFallback}>
              <Ionicons name="person" size={18} color={colors.textSecondary} />
            </View>
          )}
        </Pressable>
      </View>

      <View style={styles.body}>
        <View style={styles.statusRow}>
          <View>
            <Text style={typography.label}>CURRENT STATUS</Text>
            {profile && <StatusBadge status={profile.currentStatus} />}
          </View>
          <Pressable style={styles.settingsButton} onPress={() => navigation.navigate('Settings')}>
            <Ionicons name="settings-outline" size={16} color={colors.textSecondary} />
            <Text style={styles.settingsLabel}>Settings</Text>
          </Pressable>
        </View>

        <View style={styles.sosWrap}>
          <SOSButton />
        </View>

        <Text style={[typography.label, { marginBottom: spacing.md }]}>QUICK EMERGENCY CONTACTS</Text>
        <QuickActionGrid
          actions={[
            { label: 'Campus Security', icon: 'shield-checkmark', onPress: () => {} },
            { label: 'Local Police', icon: 'call', onPress: () => {} },
            { label: 'Contacts', icon: 'people', onPress: () => navigation.navigate('TrustedContacts') },
            { label: 'Hospital', icon: 'medkit', onPress: () => {} },
          ]}
        />

        <Text style={[typography.label, { marginTop: spacing.xxl, marginBottom: spacing.md }]}>CURRENT LOCATION</Text>
        <View style={[styles.mapCard, shadow.card]}>
          {loc ? (
            <>
              <MapView
                style={StyleSheet.absoluteFillObject}
                pointerEvents="none"
                initialRegion={{ latitude: loc.lat, longitude: loc.lng, latitudeDelta: 0.01, longitudeDelta: 0.01 }}
              >
                <Marker coordinate={{ latitude: loc.lat, longitude: loc.lng }} />
              </MapView>
              <View style={styles.mapOverlay}>
                <Text style={styles.mapOverlayTitle}>{addressLabel ?? 'Last known location'}</Text>
                <Text style={styles.mapOverlaySubtitle}>
                  {loc.lat.toFixed(5)}, {loc.lng.toFixed(5)}
                </Text>
              </View>
            </>
          ) : (
            <View style={styles.mapEmpty}>
              <Ionicons name="location-outline" size={22} color={colors.textMuted} />
              <Text style={styles.mapEmptyText}>Waiting for your first location check-in…</Text>
            </View>
          )}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    backgroundColor: colors.headerBg,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  appName: { fontWeight: '700', fontSize: 16, color: colors.textPrimary },
  avatar: { width: 34, height: 34, borderRadius: 17 },
  avatarFallback: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  body: { padding: spacing.xl },
  statusRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.xl },
  settingsButton: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  settingsLabel: { fontSize: 12, color: colors.textSecondary, fontWeight: '600' },
  sosWrap: { alignItems: 'center', marginVertical: spacing.xl },
  mapCard: {
    height: 160,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.surface,
  },
  mapOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: spacing.md,
    backgroundColor: 'rgba(15,23,42,0.72)',
  },
  mapOverlayTitle: { color: colors.white, fontWeight: '700', fontSize: 13 },
  mapOverlaySubtitle: { color: colors.textOnDarkMuted, fontSize: 11, marginTop: 2 },
  mapEmpty: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.xl },
  mapEmptyText: { color: colors.textMuted, fontSize: 12, textAlign: 'center' },
});