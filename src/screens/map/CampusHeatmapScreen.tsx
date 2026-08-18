import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Alert, Pressable } from 'react-native';
import MapView, { Circle } from 'react-native-maps';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import supabase from '../../config/supabase';
import { ensureLocationPermission } from '../../utils/permissions';
import { colors, radius, shadow, spacing, typography } from '../../theme';

type Zone = {
  id: string;
  centerLat: number;
  centerLng: number;
  radiusMeters: number;
  riskScore: number;
  incidentCount: number;
  typeBreakdown: Record<string, number>;
};

function toZone(row: Record<string, unknown>): Zone {
  return {
    id: String(row.id),
    centerLat: Number(row.center_lat ?? 0),
    centerLng: Number(row.center_lng ?? 0),
    radiusMeters: Number(row.radius_meters ?? 0),
    riskScore: Number(row.risk_score ?? 0),
    incidentCount: Number(row.incident_count ?? 0),
    typeBreakdown: (row.type_breakdown as Record<string, number>) ?? {},
  };
}

export default function CampusHeatmapScreen() {
  const insets = useSafeAreaInsets();
  const mapRef = useRef<MapView>(null);
  const [zones, setZones] = useState<Zone[]>([]);
  const hasFittedOnce = useRef(false);

  useEffect(() => {
    let channel: RealtimeChannel | null = null;
    let active = true;

    const centerOnUser = async () => {
      const granted = await ensureLocationPermission();
      if (!granted) return;
      const loc = await Location.getCurrentPositionAsync({});
      mapRef.current?.animateToRegion({
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
        latitudeDelta: 0.02,
        longitudeDelta: 0.02,
      }, 500);
    };
    centerOnUser();

    const load = async () => {
      channel = supabase
        .channel('risk-zones')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'risk_zones' }, (payload) => {
          if (payload.eventType === 'DELETE') {
            const removedId = String((payload.old as Record<string, unknown>).id);
            setZones((prev) => prev.filter((z) => z.id !== removedId));
          } else {
            const row = toZone(payload.new as Record<string, unknown>);
            setZones((prev) => [...prev.filter((z) => z.id !== row.id), row]);
            // A new/updated zone just arrived live — snap the map to it so
            // the user immediately sees the result of their own report.
            mapRef.current?.animateToRegion({
              latitude: row.centerLat,
              longitude: row.centerLng,
              latitudeDelta: 0.01,
              longitudeDelta: 0.01,
            }, 500);
          }
        })
        .subscribe();

      const { data } = await supabase.from('risk_zones').select('*');
      if (active && data) {
        const loaded = data.map(toZone);
        setZones(loaded);
        if (loaded.length > 0 && !hasFittedOnce.current) {
          hasFittedOnce.current = true;
          mapRef.current?.fitToCoordinates(
            loaded.map((z) => ({ latitude: z.centerLat, longitude: z.centerLng })),
            { edgePadding: { top: 120, right: 60, bottom: 160, left: 60 }, animated: true },
          );
        }
      }
    };
    load();

    return () => {
      active = false;
      if (channel) supabase.removeChannel(channel);
    };
  }, []);

  const colorFor = (score: number) =>
    score > 66 ? 'rgba(220,38,38,0.35)' : score > 33 ? 'rgba(217,119,6,0.28)' : 'rgba(22,163,74,0.22)';

  const showZoneDetail = (z: Zone) => {
    const level = z.riskScore > 66 ? 'High' : z.riskScore > 33 ? 'Moderate' : 'Low';
    const breakdown = Object.entries(z.typeBreakdown)
      .map(([type, count]) => `${type}: ${count}`)
      .join('\n');
    Alert.alert(`${level} Risk Area`, `${z.incidentCount} reported incident${z.incidentCount === 1 ? '' : 's'}\n\n${breakdown || 'No type breakdown yet'}`);
  };

  const recenterOnUser = async () => {
    const granted = await ensureLocationPermission();
    if (!granted) return;
    const loc = await Location.getCurrentPositionAsync({});
    mapRef.current?.animateToRegion({
      latitude: loc.coords.latitude,
      longitude: loc.coords.longitude,
      latitudeDelta: 0.02,
      longitudeDelta: 0.02,
    }, 500);
  };

  return (
    <View style={{ flex: 1 }}>
      <MapView
        ref={mapRef}
        style={{ flex: 1 }}
        initialRegion={{ latitude: 6.9271, longitude: 79.8612, latitudeDelta: 0.02, longitudeDelta: 0.02 }}
        showsUserLocation
      >
        {zones.map((z) => {
  const circleProps = {
    center: { latitude: z.centerLat, longitude: z.centerLng },
    radius: z.radiusMeters,
    fillColor: colorFor(z.riskScore),
    strokeColor: 'transparent',
    tappable: true,
    onPress: () => showZoneDetail(z),
  } as React.ComponentProps<typeof Circle>;
  return <Circle key={z.id} {...circleProps} />;
})}
      </MapView>

      <View style={[styles.titleBar, { top: insets.top + 12 }]}>
        <Text style={typography.h3}>Campus Heatmap</Text>
        <Text style={typography.caption}>{zones.length} reported {zones.length === 1 ? 'zone' : 'zones'} · tap a zone for details</Text>
      </View>

      <Pressable style={[styles.recenterBtn, { bottom: Math.max(insets.bottom + 12, 24) }]} onPress={recenterOnUser}>
        <Ionicons name="locate" size={20} color={colors.ink} />
      </Pressable>

      <View style={[styles.legend, { bottom: Math.max(insets.bottom + 12, 24) }]}>
        <LegendRow color="rgba(22,163,74,0.9)" label="Low risk" />
        <LegendRow color="rgba(217,119,6,0.9)" label="Moderate" />
        <LegendRow color="rgba(220,38,38,0.9)" label="High risk" />
      </View>
    </View>
  );
}

function LegendRow({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legendRow}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <Text style={styles.legendText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  titleBar: {
    position: 'absolute', left: 20, right: 20,
    backgroundColor: colors.white, borderRadius: radius.lg,
    paddingVertical: spacing.md, paddingHorizontal: spacing.lg,
    ...shadow.floating,
  },
  recenterBtn: {
    position: 'absolute', right: 20,
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center',
    ...shadow.floating,
  },
  legend: {
    position: 'absolute', left: 20,
    backgroundColor: colors.white, borderRadius: radius.lg,
    padding: spacing.md, gap: 6,
    ...shadow.floating,
  },
  legendRow: { flexDirection: 'row', alignItems: 'center' },
  legendDot: { width: 9, height: 9, borderRadius: 5, marginRight: spacing.sm },
  legendText: { fontSize: 12, fontWeight: '600', color: colors.ink600 },
});