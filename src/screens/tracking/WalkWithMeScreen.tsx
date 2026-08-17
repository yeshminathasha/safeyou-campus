import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, Image, Share, ScrollView } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import supabase from '../../config/supabase';
import { startJourney, endJourney } from '../../services/journeyService';
import { useAppStore } from '../../store/useAppStore';
import { TrustedContact } from '../../types/contact';
import { distanceMeters } from '../../utils/distance';
import { colors, radius, spacing, typography, shadow } from '../../theme/theme';

const WALKING_SPEED_M_PER_MIN = 80; // ~4.8 km/h, used only to estimate ETA client-side
const SAFETY_TIMER_OPTIONS = [10, 15, 20, 30];

export default function WalkWithMeScreen() {
  const [destination, setDestination] = useState('');
  const [origin, setOrigin] = useState<{ lat: number; lng: number } | null>(null);
  const [contacts, setContacts] = useState<TrustedContact[]>([]);
  const [selectedContactIds, setSelectedContactIds] = useState<string[]>([]);
  const [safetyTimerMinutes, setSafetyTimerMinutes] = useState(15);
  const [autoSosAt, setAutoSosAt] = useState<Date | null>(null);
  const [countdown, setCountdown] = useState('--:--');
  const [starting, setStarting] = useState(false);

  const { activeJourneyId, setActiveJourneyId } = useAppStore();
  const mapRef = useRef<MapView | null>(null);

  // Current position, refreshed once on mount so the map centers correctly.
  useEffect(() => {
    Location.getCurrentPositionAsync({}).then((loc) => {
      setOrigin({ lat: loc.coords.latitude, lng: loc.coords.longitude });
    });
  }, []);

  // Trusted contacts, used to pick who a journey is shared with.
  useEffect(() => {
    const load = async () => {
      const { data: sessionData } = await supabase.auth.getSession();
      const uid = sessionData.session?.user.id;
      if (!uid) return;
      const { data } = await supabase.from('trusted_contacts').select('*').eq('user_id', uid);
      if (data) {
        setContacts(
          data.map((row: any) => ({
            id: row.id,
            name: row.name,
            phone: row.phone,
            relationship: row.relationship,
            autoShare: row.auto_share,
            status: row.status,
            isSystemContact: row.is_system_contact,
          })),
        );
      }
    };
    load();
  }, []);

  // Live countdown to the auto-SOS deadline for the active journey.
  useEffect(() => {
    if (!autoSosAt) {
      setCountdown('--:--');
      return;
    }
    const tick = () => {
      const remainingMs = autoSosAt.getTime() - Date.now();
      if (remainingMs <= 0) {
        setCountdown('00:00');
        return;
      }
      const totalSeconds = Math.floor(remainingMs / 1000);
      const mm = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
      const ss = String(totalSeconds % 60).padStart(2, '0');
      setCountdown(`${mm}:${ss}`);
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [autoSosAt]);

  const toggleContact = (id: string) => {
    setSelectedContactIds((prev) => (prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]));
  };

  const handleStart = async () => {
    if (!destination.trim() || !origin || starting) return;
    setStarting(true);
    try {
      // NOTE: destination is free text here. In production, resolve it to real
      // coordinates via a Places Autocomplete API before calling startJourney —
      // this offset is a placeholder so the map has somewhere to draw a route to.
      const destinationLocation = { lat: origin.lat + 0.01, lng: origin.lng + 0.01 };
      const distance = distanceMeters(origin, destinationLocation);
      const etaMinutes = Math.max(1, Math.round(distance / WALKING_SPEED_M_PER_MIN));

      const id = await startJourney(destination.trim(), destinationLocation, origin, etaMinutes, safetyTimerMinutes, selectedContactIds);
      setActiveJourneyId(id);
      setAutoSosAt(new Date(Date.now() + safetyTimerMinutes * 60 * 1000));
    } finally {
      setStarting(false);
    }
  };

  const handleEnd = async () => {
    if (!activeJourneyId) return;
    await endJourney(activeJourneyId);
    setActiveJourneyId(null);
    setAutoSosAt(null);
  };

  const handleShare = async () => {
    await Share.share({
      message: `I'm walking to "${destination || 'my destination'}" and sharing my live location on SafeYou-Campus.`,
    });
  };

  const sharedContacts = contacts.filter((c) => selectedContactIds.includes(c.id));
  const isActive = Boolean(activeJourneyId);

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFillObject}
        showsUserLocation
        initialRegion={
          origin
            ? { latitude: origin.lat, longitude: origin.lng, latitudeDelta: 0.01, longitudeDelta: 0.01 }
            : undefined
        }
      >
        {isActive && origin && (
          <>
            <Marker coordinate={{ latitude: origin.lat, longitude: origin.lng }} />
            <Polyline
              coordinates={[
                { latitude: origin.lat, longitude: origin.lng },
                { latitude: origin.lat + 0.01, longitude: origin.lng + 0.01 },
              ]}
              strokeColor={colors.teal}
              strokeWidth={3}
              lineDashPattern={[8, 6]}
            />
          </>
        )}
      </MapView>

      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Ionicons name="shield-checkmark" size={18} color={colors.navy} />
          <Text style={styles.appName}>SafeYou-Campus</Text>
        </View>
        <View style={styles.headerRight}>
          {isActive && (
            <View style={styles.livePill}>
              <View style={styles.liveDot} />
              <Text style={styles.liveText}>LIVE</Text>
            </View>
          )}
          <View style={styles.avatarFallback}>
            <Ionicons name="person" size={16} color={colors.textSecondary} />
          </View>
        </View>
      </View>

      {!isActive && (
        <View style={styles.searchBar}>
          <Ionicons name="search" size={18} color={colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Where are you headed?"
            placeholderTextColor={colors.textMuted}
            value={destination}
            onChangeText={setDestination}
          />
          <Ionicons name="mic-outline" size={18} color={colors.textMuted} />
        </View>
      )}

      <Pressable style={[styles.sosFab, shadow.floating]} onPress={() => {}}>
        <Ionicons name="wifi" size={14} color={colors.white} />
        <Text style={styles.sosFabText}>SOS</Text>
      </Pressable>

      <View style={[styles.panel, shadow.floating]}>
        {isActive ? (
          <>
            <View style={styles.panelTopRow}>
              <View>
                <Text style={styles.panelLabel}>WALK WITH ME</Text>
                <View style={styles.etaRow}>
                  <Text style={styles.etaValue}>{safetyTimerMinutes}</Text>
                  <Text style={styles.etaUnit}>mins</Text>
                </View>
                <Text style={styles.etaSubtitle}>to destination</Text>
              </View>
              <Pressable style={styles.endButton} onPress={handleEnd}>
                <Ionicons name="close-circle-outline" size={16} color={colors.red} />
                <Text style={styles.endButtonText}>End Journey</Text>
              </Pressable>
            </View>

            <View style={styles.actionsRow}>
              <Pressable style={[styles.shareButton]} onPress={handleShare}>
                <Ionicons name="share-outline" size={16} color={colors.white} />
                <Text style={styles.shareButtonText}>Share Journey</Text>
              </Pressable>
              <View style={styles.timerButton}>
                <Ionicons name="timer-outline" size={16} color={colors.navy} />
                <Text style={styles.timerButtonText}>Safety Timer</Text>
              </View>
            </View>

            <View style={styles.footerRow}>
              <View style={styles.avatarStack}>
                {sharedContacts.slice(0, 3).map((c, i) => (
                  <View key={c.id} style={[styles.stackAvatar, { marginLeft: i === 0 ? 0 : -10 }]}>
                    <Text style={styles.stackAvatarText}>{c.name.charAt(0).toUpperCase()}</Text>
                  </View>
                ))}
                {sharedContacts.length === 0 && (
                  <Text style={styles.noSharesText}>Not sharing with anyone yet</Text>
                )}
              </View>
              <Text style={styles.autoSosText}>
                Auto-SOS in <Text style={styles.autoSosTime}>{countdown}</Text>
              </Text>
            </View>
          </>
        ) : (
          <>
            <Text style={styles.panelLabel}>SHARE WITH</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: spacing.sm }}>
              {contacts.map((c) => {
                const selected = selectedContactIds.includes(c.id);
                return (
                  <Pressable
                    key={c.id}
                    onPress={() => toggleContact(c.id)}
                    style={[styles.contactChip, selected && styles.contactChipSelected]}
                  >
                    <Text style={[styles.contactChipText, selected && styles.contactChipTextSelected]}>{c.name}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={styles.timerPresetRow}>
              {SAFETY_TIMER_OPTIONS.map((m) => (
                <Pressable
                  key={m}
                  onPress={() => setSafetyTimerMinutes(m)}
                  style={[styles.timerChip, safetyTimerMinutes === m && styles.timerChipSelected]}
                >
                  <Text style={[styles.timerChipText, safetyTimerMinutes === m && styles.timerChipTextSelected]}>{m}m</Text>
                </Pressable>
              ))}
            </View>

            <Pressable style={[styles.startButton, shadow.card]} onPress={handleStart} disabled={starting}>
              <Text style={styles.startButtonText}>{starting ? 'Starting…' : 'Start Walk With Me'}</Text>
            </Pressable>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxl,
    paddingBottom: spacing.md,
    backgroundColor: colors.headerBg,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  appName: { fontWeight: '700', fontSize: 15, color: colors.textPrimary },
  livePill: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.tealSoft, paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: radius.full },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.teal },
  liveText: { fontSize: 11, fontWeight: '700', color: colors.teal },
  avatarFallback: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.surface, justifyContent: 'center', alignItems: 'center' },
  searchBar: {
    position: 'absolute',
    top: 96,
    left: spacing.xl,
    right: spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  searchInput: { flex: 1, paddingVertical: 12, fontSize: 14, color: colors.textPrimary },
  sosFab: {
    position: 'absolute',
    top: 96,
    right: spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.red,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
  },
  sosFabText: { color: colors.white, fontWeight: '700', fontSize: 13 },
  panel: {
    position: 'absolute',
    bottom: spacing.xl,
    left: spacing.xl,
    right: spacing.xl,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.xl,
  },
  panelLabel: { ...typography.label, marginBottom: spacing.xs },
  panelTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  etaRow: { flexDirection: 'row', alignItems: 'baseline', gap: 4 },
  etaValue: { fontSize: 30, fontWeight: '800', color: colors.textPrimary },
  etaUnit: { fontSize: 14, color: colors.textSecondary, fontWeight: '600' },
  etaSubtitle: { fontSize: 12, color: colors.textMuted },
  endButton: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.redSoft, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.md },
  endButtonText: { color: colors.red, fontWeight: '700', fontSize: 12 },
  actionsRow: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.lg },
  shareButton: { flex: 1, flexDirection: 'row', gap: 6, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.navy, paddingVertical: spacing.md, borderRadius: radius.md },
  shareButtonText: { color: colors.white, fontWeight: '700', fontSize: 13 },
  timerButton: { flex: 1, flexDirection: 'row', gap: 6, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.blueSoft, paddingVertical: spacing.md, borderRadius: radius.md },
  timerButtonText: { color: colors.navy, fontWeight: '700', fontSize: 13 },
  footerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.lg },
  avatarStack: { flexDirection: 'row', alignItems: 'center' },
  stackAvatar: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.surfaceTint, borderWidth: 2, borderColor: colors.surface, justifyContent: 'center', alignItems: 'center' },
  stackAvatarText: { fontSize: 12, fontWeight: '700', color: colors.navy },
  noSharesText: { fontSize: 11, color: colors.textMuted },
  autoSosText: { fontSize: 12, color: colors.textSecondary, fontWeight: '600' },
  autoSosTime: { color: colors.textPrimary, fontWeight: '800' },
  contactChip: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.full, backgroundColor: colors.surfaceMuted, marginRight: spacing.sm, borderWidth: 1, borderColor: colors.border },
  contactChipSelected: { backgroundColor: colors.navy, borderColor: colors.navy },
  contactChipText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  contactChipTextSelected: { color: colors.white },
  timerPresetRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg },
  timerChip: { flex: 1, alignItems: 'center', paddingVertical: spacing.sm, borderRadius: radius.md, backgroundColor: colors.surfaceMuted, borderWidth: 1, borderColor: colors.border },
  timerChipSelected: { backgroundColor: colors.tealSoft, borderColor: colors.teal },
  timerChipText: { fontSize: 12, fontWeight: '700', color: colors.textSecondary },
  timerChipTextSelected: { color: colors.teal },
  startButton: { backgroundColor: colors.navy, paddingVertical: 15, borderRadius: radius.md, alignItems: 'center' },
  startButtonText: { color: colors.white, fontWeight: '700', fontSize: 15 },
});
