import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

// Grid cell size in degrees — approximately 300m at equatorial latitudes.
// Incidents within the same cell are grouped into one risk zone.
const CELL_DEG = 0.003;

// Radius of the rendered circle on the map for each zone (metres).
const ZONE_RADIUS_METERS = 300;

/**
 * Snap a coordinate to the nearest grid cell centre.
 * e.g. lat=6.9271 with CELL_DEG=0.003 → 6.9255 (nearest 0.003-step centre)
 */
function snap(value: number): number {
  return Math.round(value / CELL_DEG) * CELL_DEG;
}

/**
 * Risk score: 10 points per incident, capped at 100.
 * <34 → Low, 34-66 → Moderate, >66 → High
 */
function calcRiskScore(incidentCount: number): number {
  return Math.min(100, incidentCount * 10);
}

Deno.serve(async (req) => {
  try {
    const payload = await req.json();
    // The DB webhook sends the newly inserted incidents row as payload.record
    const incident = payload.record as {
      id: string;
      lat: number | null;
      lng: number | null;
      type: string | null;
    };

    // Skip incidents with no GPS coordinates — cannot bucket without a location.
    if (incident.lat === null || incident.lng === null) {
      return new Response(JSON.stringify({ skipped: true, reason: 'no_location' }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    // Snap the incident's coordinates to the nearest grid cell centre.
    const cellLat = snap(incident.lat);
    const cellLng = snap(incident.lng);
    const incidentType = incident.type ?? 'Unknown';

    // Look for an existing risk zone at this grid cell.
    const { data: existingZone } = await supabaseAdmin
      .from('risk_zones')
      .select('id, incident_count, type_breakdown')
      .eq('center_lat', cellLat)
      .eq('center_lng', cellLng)
      .maybeSingle();

    if (existingZone) {
      // Zone already exists — increment count and update type breakdown.
      const newCount = (existingZone.incident_count ?? 0) + 1;
      const breakdown: Record<string, number> = existingZone.type_breakdown ?? {};
      breakdown[incidentType] = (breakdown[incidentType] ?? 0) + 1;

      await supabaseAdmin
        .from('risk_zones')
        .update({
          incident_count: newCount,
          risk_score: calcRiskScore(newCount),
          type_breakdown: breakdown,
          updated_at: new Date().toISOString(),
        })
        .eq('id', existingZone.id);

      return new Response(
        JSON.stringify({ action: 'updated', zone_id: existingZone.id, incident_count: newCount }),
        { headers: { 'Content-Type': 'application/json' } },
      );
    } else {
      // No zone here yet — create one.
      const breakdown: Record<string, number> = { [incidentType]: 1 };

      const { data: newZone, error: insertError } = await supabaseAdmin
        .from('risk_zones')
        .insert({
          center_lat: cellLat,
          center_lng: cellLng,
          radius_meters: ZONE_RADIUS_METERS,
          incident_count: 1,
          risk_score: calcRiskScore(1),
          type_breakdown: breakdown,
          updated_at: new Date().toISOString(),
        })
        .select('id')
        .maybeSingle();

      if (insertError) throw insertError;

      return new Response(
        JSON.stringify({ action: 'created', zone_id: newZone?.id, incident_count: 1 }),
        { headers: { 'Content-Type': 'application/json' } },
      );
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
});