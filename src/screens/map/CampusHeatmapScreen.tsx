import React, { useEffect, useState } from 'react';
import MapView, { Circle } from 'react-native-maps';
import type { RealtimeChannel } from '@supabase/supabase-js';
import supabase from '../../config/supabase';

type Zone = { id: string; centerLat: number; centerLng: number; radiusMeters: number; riskScore: number };

function toZone(row: Record<string, unknown>): Zone {
  return {
    id: String(row.id),
    centerLat: Number(row.center_lat ?? 0),
    centerLng: Number(row.center_lng ?? 0),
    radiusMeters: Number(row.radius_meters ?? 0),
    riskScore: Number(row.risk_score ?? 0),
  };
}

export default function CampusHeatmapScreen() {
  const [zones, setZones] = useState<Zone[]>([]);

  useEffect(() => {
    let channel: RealtimeChannel | null = null;
    let active = true;

    const load = async () => {
      channel = supabase
        .channel('risk-zones')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'risk_zones' }, (payload) => {
          if (payload.eventType === 'DELETE') {
            const removedId = String((payload.old as Record<string, unknown>).id);
            setZones((prev) => prev.filter((z) => z.id !== removedId));
          } else {
            const row = toZone(payload.new as Record<string, unknown>);
            setZones((prev) => {
              const rest = prev.filter((z) => z.id !== row.id);
              return [...rest, row];
            });
          }
        })
        .subscribe();

      const { data } = await supabase.from('risk_zones').select('*');
      if (active && data) setZones(data.map(toZone));
    };
    load();

    return () => {
      active = false;
      if (channel) supabase.removeChannel(channel);
    };
  }, []);

  const colorFor = (score: number) =>
    score > 66 ? 'rgba(220,38,38,0.35)' : score > 33 ? 'rgba(234,179,8,0.3)' : 'rgba(34,197,94,0.25)';

  return (
    <MapView style={{ flex: 1 }} initialRegion={{ latitude: 6.9271, longitude: 79.8612, latitudeDelta: 0.02, longitudeDelta: 0.02 }}>
      {zones.map(z => (
        <Circle
          key={z.id}
          center={{ latitude: z.centerLat, longitude: z.centerLng }}
          radius={z.radiusMeters}
          fillColor={colorFor(z.riskScore)}
          strokeColor="transparent"
        />
      ))}
    </MapView>
  );
}