/** Incident service — thin client wrapper around the `incidents` table. */

import { supabase } from '@/config/supabase';
import type { ServiceError } from '@/services/authService';
import type { Database } from '@/types/database';
import type { Incident, IncidentModerationStatus, IncidentSeverity } from '@/types/incident';

const EARTH_RADIUS_METERS = 6371000;
const METERS_PER_DEGREE_LAT = 111320;

/** Fields accepted when creating a new incident report. Moderation fields are server-assigned. */
export interface CreateIncidentInput {
  reporterId?: string | null;
  type: string;
  description?: string | null;
  lat: number;
  lng: number;
  address?: string | null;
  severity?: IncidentSeverity;
  occurredAt?: string;
}

function mapIncidentRowToIncident(row: Database['public']['Tables']['incidents']['Row']): Incident {
  return {
    id: row.id,
    reporterId: row.reporter_id,
    type: row.type,
    description: row.description,
    lat: row.lat,
    lng: row.lng,
    address: row.address,
    severity: row.severity as IncidentSeverity,
    occurredAt: row.occurred_at,
    moderationStatus: row.moderation_status as IncidentModerationStatus,
    moderatedBy: row.moderated_by,
    moderatedAt: row.moderated_at,
    createdAt: row.created_at,
  };
}

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

function haversineDistanceMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.sqrt(a));
}

/** Creates a new incident report (moderation_status defaults to 'pending' at the DB level). */
export async function create(
  incidentData: CreateIncidentInput
): Promise<{ data: Incident | null; error: ServiceError | null }> {
  const insert: Database['public']['Tables']['incidents']['Insert'] = {
    reporter_id: incidentData.reporterId ?? null,
    type: incidentData.type,
    description: incidentData.description ?? null,
    lat: incidentData.lat,
    lng: incidentData.lng,
    address: incidentData.address ?? null,
    severity: incidentData.severity,
    occurred_at: incidentData.occurredAt,
  };

  const { data, error } = await supabase.from('incidents').insert(insert).select().single();

  if (error) {
    return { data: null, error: { message: error.message } };
  }

  return { data: mapIncidentRowToIncident(data), error: null };
}

/** Fetches a single incident by id. */
export async function getById(
  id: string
): Promise<{ data: Incident | null; error: ServiceError | null }> {
  const { data, error } = await supabase.from('incidents').select().eq('id', id).single();

  if (error) {
    return { data: null, error: { message: error.message } };
  }

  return { data: mapIncidentRowToIncident(data), error: null };
}

/**
 * Lists approved incidents within radiusMeters of (lat, lng).
 *
 * No PostGIS in this draft schema (see docs/assumed-schema.md) — this
 * pre-filters with a lat/lng bounding-box query (cheap, uses the
 * incidents_lat_lng_idx index) and then trims the box's corners down to
 * the true circle with an exact Haversine check in JS. Only 'approved'
 * incidents are returned, on the assumption this powers a public map/feed;
 * use listByUser for a reporter's own pending/rejected submissions.
 */
export async function listNearby(
  lat: number,
  lng: number,
  radiusMeters: number
): Promise<{ data: Incident[] | null; error: ServiceError | null }> {
  const latDelta = radiusMeters / METERS_PER_DEGREE_LAT;
  const lngDelta = radiusMeters / (METERS_PER_DEGREE_LAT * Math.cos(toRadians(lat)));

  const { data, error } = await supabase
    .from('incidents')
    .select()
    .eq('moderation_status', 'approved')
    .gte('lat', lat - latDelta)
    .lte('lat', lat + latDelta)
    .gte('lng', lng - lngDelta)
    .lte('lng', lng + lngDelta);

  if (error) {
    return { data: null, error: { message: error.message } };
  }

  const nearby = data.filter(
    (row) => haversineDistanceMeters(lat, lng, row.lat, row.lng) <= radiusMeters
  );

  return { data: nearby.map(mapIncidentRowToIncident), error: null };
}

/** Lists all incidents reported by a user, regardless of moderation status, most recent first. */
export async function listByUser(
  userId: string
): Promise<{ data: Incident[] | null; error: ServiceError | null }> {
  const { data, error } = await supabase
    .from('incidents')
    .select()
    .eq('reporter_id', userId)
    .order('occurred_at', { ascending: false });

  if (error) {
    return { data: null, error: { message: error.message } };
  }

  return { data: data.map(mapIncidentRowToIncident), error: null };
}

/**
 * Updates an incident's moderation status and stamps moderated_at.
 * moderated_by is intentionally left untouched — no moderator id is passed
 * to this function; extend the signature if attribution is needed later.
 */
export async function updateModerationStatus(
  id: string,
  status: IncidentModerationStatus
): Promise<{ data: Incident | null; error: ServiceError | null }> {
  const { data, error } = await supabase
    .from('incidents')
    .update({ moderation_status: status, moderated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (error) {
    return { data: null, error: { message: error.message } };
  }

  return { data: mapIncidentRowToIncident(data), error: null };
}
