/** database.ts: risk_zones.risk_level (check constraint) */
export type RiskLevel = 'low' | 'medium' | 'high';

/** Shape of one entry in risk_zones.polygon (jsonb array), decoded. */
export interface RiskZonePolygonPoint {
  lat: number;
  lng: number;
}

/** App-facing shape of a flagged risk area. Maps from `Database['public']['Tables']['risk_zones']['Row']`. */
export interface RiskZone {
  id: string; // database.ts: risk_zones.id
  name: string | null; // database.ts: risk_zones.name
  description: string | null; // database.ts: risk_zones.description
  riskLevel: RiskLevel; // database.ts: risk_zones.risk_level
  source: string | null; // database.ts: risk_zones.source
  centerLat: number; // database.ts: risk_zones.center_lat
  centerLng: number; // database.ts: risk_zones.center_lng
  radiusMeters: number | null; // database.ts: risk_zones.radius_meters
  polygon: RiskZonePolygonPoint[] | null; // database.ts: risk_zones.polygon
  isActive: boolean; // database.ts: risk_zones.is_active
  createdBy: string | null; // database.ts: risk_zones.created_by
  createdAt: string; // database.ts: risk_zones.created_at
  updatedAt: string; // database.ts: risk_zones.updated_at
}
