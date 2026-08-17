import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, Pressable, StyleSheet, TextInput, ActivityIndicator, SafeAreaView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import MapView, { Circle, Marker } from 'react-native-maps';
import * as Location from 'expo-location';
import type { RealtimeChannel } from '@supabase/supabase-js';
import supabase from '../../config/supabase';
import { fetchAllIncidents } from '../../services/incidentService';
import { Incident, IncidentType } from '../../types/incident';
import { distanceMeters } from '../../utils/distance';
import { colors, radii, spacing } from '../../theme/colors';

const CAMPUS_REGION = { latitude: 6.9271, longitude: 79.8612, latitudeDelta: 0.02, longitudeDelta: 0.02 };

// Grid cell ≈ 275m (0.0025° at this latitude) — "roughly 300-meter risk zones".
const CELL_DEG = 0.0025;
const RADIUS_METERS = 300;

type RiskLevel = 'low' | 'moderate' | 'high';

type RiskZone = {
  id: string;
  centerLat: number;
  centerLng: number;
  count: number;
  level: RiskLevel;
  byType: Partial<Record<IncidentType, number>>;
};

const TYPE_LABELS: Record<IncidentType, string> = {
  harassment: 'Harassment',
  stalking: 'Stalking',
  ragging: 'Ragging',
  'unsafe-area': 'Unsafe Area',
  hazard: 'Hazard',
  other: 'Other',
};

const LEVEL_META: Record<RiskLevel, { label: string; fill: string; stroke: string; dot: string }> = {
  low: { label: 'Low risk', fill: 'rgba(16,185,129,0.28)', stroke: 'rgba(16,185,129,0.55)', dot: colors.mint },
  moderate: { label: 'Moderate risk', fill: 'rgba(245,158,11,0.30)', stroke: 'rgba(245,158,11,0.6)', dot: colors.amber },
  high: { label: 'High risk', fill: 'rgba(220,38,38,0.35)', stroke: 'rgba(220,38,38,0.6)', dot: colors.red },
};

function cellKey(lat: number, lng: number): string {
  const ci = Math.round(lat / CELL_DEG);
  const cj = Math.round(lng / CELL_DEG);
  return `${ci},${cj}`;
}

function levelFor(count: number): RiskLevel {
  if (count >= 4) return 'high';
  if (count >= 2) return 'moderate';
  return 'low';
}

export default function CampusHeatmapScreen({ navigation }: any) {
  const mapRef = useRef<MapView>(null);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedZone, setSelectedZone] = useState<RiskZone | null>(null);
  const [userLoc, setUserLoc] = useState<{ lat: number; lng: number } | null>(null);

  useEffect(() => {
    let channel: RealtimeChannel | null = null;
    let active = true;

    const load = async () => {
      channel = supabase
        .channel('incidents-heatmap')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'incidents' }, (payload) => {
          if (!active) return;
          if (payload.eventType === 'DELETE') {
            const removedId = String((payload.old as Record<string, unknown>).id);
            setIncidents((prev) => prev.filter((i) => i.id !== removedId));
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
            mediaUrls: [],
            status: (row.status as Incident['status']) ?? 'submitted',
            createdAt: row.created_at,
          };
          setIncidents((prev) => [...prev.filter((i) => i.id !== next.id), next]);
        })
        .subscribe();

      try {
        const data = await fetchAllIncidents();
        if (active) setIncidents(data);
      } catch {
        // Heatmap degrades gracefully if incidents can't load.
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

  const zones = useMemo<RiskZone[]>(() => {
    const map = new Map<string, RiskZone>();
    for (const incident of incidents) {
      const key = cellKey(incident.location.lat, incident.location.lng);
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
        existing.byType[incident.type] = (existing.byType[incident.type] ?? 0) + 1;
        existing.level = levelFor(existing.count);
      } else {
        map.set(key, {
          id: key,
          centerLat: Math.round(incident.location.lat / CELL_DEG) * CELL_DEG,
          centerLng: Math.round(incident.location.lng / CELL_DEG) * CELL_DEG,
          count: 1,
          level: 'low',
          byType: { [incident.type]: 1 },
        });
      }
    }
    return [...map.values()].sort((a, b) => b.count - a.count);
  }, [incidents]);

  const filteredZones = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return zones;
    return zones.filter((z) => {
      const label = `${TYPE_LABELS[Object.keys(z.byType)[0] as IncidentType] ?? ''} ${z.count}`;
      return label.toLowerCase().includes(q);
    });
  }, [zones, search]);

  const locate = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;
      const loc = await Location.getCurrentPositionAsync({});
      setUserLoc({ lat: loc.coords.latitude, lng: loc.coords.longitude });
      mapRef.current?.animateToRegion({
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
        latitudeDelta: 0.008,
        longitudeDelta: 0.008,
      });
    } catch {
      // Ignore — user can still pan the map manually.
    }
  };

  const zoomBy = (factor: number) => {
    mapRef.current?.getCamera().then((camera) => {
      mapRef.current?.animateCamera({ ...camera, zoom: (camera.zoom ?? 12) + factor }, { duration: 250 });
    });
  };

  const zoomIn = () => zoomBy(1);
  const zoomOut = () => zoomBy(-1);

  const handleMapPress = (e: any) => {
    const { latitude, longitude } = e.nativeEvent.coordinate as { latitude: number; longitude: number };
    const hit = zones.find((z) => distanceMeters({ lat: latitude, lng: longitude }, { lat: z.centerLat, lng: z.centerLng }) <= RADIUS_METERS);
    setSelectedZone(hit ?? null);
  };

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFillObject}
        initialRegion={CAMPUS_REGION}
        onPress={handleMapPress}
        showsUserLocation
      >
        {filteredZones.map((zone) => {
          const meta = LEVEL_META[zone.level];
          return (
            <Circle
              key={zone.id}
              center={{ latitude: zone.centerLat, longitude: zone.centerLng }}
              radius={RADIUS_METERS}
              fillColor={meta.fill}
              strokeColor={meta.stroke}
              strokeWidth={1.5}
            />
          );
        })}
        {userLoc && <Marker coordinate={{ latitude: userLoc.lat, longitude: userLoc.lng }} />}
      </MapView>

      <SafeAreaView pointerEvents="box-none" style={StyleSheet.absoluteFillObject}>
        <View style={styles.overlay}>
          <View style={styles.searchBar}>
            <Ionicons name="search" size={18} color={colors.textMuted} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search zones or incident type"
              placeholderTextColor={colors.textFaint}
              value={search}
              onChangeText={setSearch}
            />
            {search.length > 0 && (
              <Pressable onPress={() => setSearch('')} hitSlop={8}>
                <Ionicons name="close-circle" size={18} color={colors.textFaint} />
              </Pressable>
            )}
          </View>

          <View style={styles.mapControls}>
            <Pressable style={styles.controlButton} onPress={zoomIn} hitSlop={6}>
              <Ionicons name="add" size={22} color={colors.text} />
            </Pressable>
            <Pressable style={styles.controlButton} onPress={zoomOut} hitSlop={6}>
              <Ionicons name="remove" size={22} color={colors.text} />
            </Pressable>
            <Pressable style={styles.controlButton} onPress={locate} hitSlop={6}>
              <Ionicons name="locate" size={20} color={colors.text} />
            </Pressable>
            <Pressable style={styles.controlButton} onPress={() => mapRef.current?.animateToRegion(CAMPUS_REGION)} hitSlop={6}>
              <Ionicons name="school" size={20} color={colors.text} />
            </Pressable>
          </View>

          <View style={styles.legendChip}>
            <View style={styles.legendRow}>
              <View style={[styles.legendDot, { backgroundColor: LEVEL_META.low.dot }]} />
              <Text style={styles.legendText}>Low</Text>
            </View>
            <View style={styles.legendRow}>
              <View style={[styles.legendDot, { backgroundColor: LEVEL_META.moderate.dot }]} />
              <Text style={styles.legendText}>Moderate</Text>
            </View>
            <View style={styles.legendRow}>
              <View style={[styles.legendDot, { backgroundColor: LEVEL_META.high.dot }]} />
              <Text style={styles.legendText}>High</Text>
            </View>
          </View>
        </View>

        {loading && (
          <View style={styles.loadingPill}>
            <ActivityIndicator size="small" color={colors.mint} />
            <Text style={styles.loadingText}>Building risk zones…</Text>
          </View>
        )}

        <View style={styles.bottomArea}>
          {selectedZone && (
            <View style={styles.zoneCard}>
              <View style={styles.zoneCardHeader}>
                <View>
                  <Text style={styles.zoneCardTitle}>
                    Risk zone · {selectedZone.count} incident{selectedZone.count === 1 ? '' : 's'}
                  </Text>
                  <Text style={styles.zoneCardSub}>
                    {selectedZone.centerLat.toFixed(4)}, {selectedZone.centerLng.toFixed(4)} · {RADIUS_METERS}m radius
                  </Text>
                </View>
                <View style={[styles.zoneLevelBadge, { backgroundColor: LEVEL_META[selectedZone.level].fill }]}>
                  <View style={[styles.legendDot, { backgroundColor: LEVEL_META[selectedZone.level].dot }]} />
                  <Text style={styles.zoneLevelText}>{LEVEL_META[selectedZone.level].label}</Text>
                </View>
              </View>
              <View style={styles.typeBreakdown}>
                {(Object.keys(selectedZone.byType) as IncidentType[]).map((t) => (
                  <View key={t} style={styles.typeRow}>
                    <Text style={styles.typeName}>{TYPE_LABELS[t] ?? t}</Text>
                    <Text style={styles.typeCount}>{selectedZone.byType[t]}</Text>
                  </View>
                ))}
              </View>
              <Pressable style={styles.viewDetails} onPress={() => setSelectedZone(null)}>
                <Text style={styles.viewDetailsText}>Close</Text>
              </Pressable>
            </View>
          )}

          <Pressable style={styles.reportButton} onPress={() => navigation.navigate('Report', { screen: 'ReportIncident' })}>
            <Ionicons name="alert-circle" size={18} color="#FFFFFF" />
            <Text style={styles.reportButtonText}>REPORT HAZARD</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  overlay: { flex: 1, padding: spacing.lg, justifyContent: 'space-between', flexDirection: 'row', alignItems: 'flex-start' },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.card,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.lg,
    height: 46,
    marginRight: spacing.md,
    shadowColor: colors.text,
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  searchInput: { flex: 1, fontSize: 14, color: colors.text },
  mapControls: { gap: spacing.sm },
  controlButton: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.text,
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  legendChip: {
    position: 'absolute',
    bottom: 12,
    left: spacing.lg,
    flexDirection: 'row',
    gap: spacing.md,
    backgroundColor: colors.card,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    shadowColor: colors.text,
    shadowOpacity: 0.1,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: 11, fontWeight: '600', color: colors.textSecondary },
  loadingPill: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.card,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.lg,
    paddingVertical: 8,
    shadowColor: colors.text,
    shadowOpacity: 0.1,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  loadingText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  bottomArea: { padding: spacing.lg, gap: spacing.md },
  zoneCard: {
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.text,
    shadowOpacity: 0.14,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  zoneCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  zoneCardTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  zoneCardSub: { fontSize: 11, color: colors.textFaint, marginTop: 2 },
  zoneLevelBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: radii.pill, paddingHorizontal: 10, paddingVertical: 6 },
  zoneLevelText: { fontSize: 12, fontWeight: '700', color: colors.text },
  typeBreakdown: { marginTop: spacing.md, gap: 6 },
  typeRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 5, borderBottomWidth: 1, borderBottomColor: colors.border },
  typeName: { fontSize: 13, color: colors.textSecondary, textTransform: 'capitalize' },
  typeCount: { fontSize: 13, fontWeight: '700', color: colors.text },
  viewDetails: { marginTop: spacing.md, alignItems: 'center', paddingVertical: 8 },
  viewDetailsText: { color: colors.mintDark, fontWeight: '700', fontSize: 13 },
  reportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.red,
    paddingVertical: spacing.lg,
    borderRadius: radii.md,
    shadowColor: colors.redDark,
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  reportButtonText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14, letterSpacing: 0.5 },
});