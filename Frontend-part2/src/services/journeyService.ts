/** Journey service — thin client wrapper around the `journeys` and `journey_locations` tables. */

import { supabase } from '@/config/supabase';
import type { ServiceError } from '@/services/authService';
import type { Database, Json } from '@/types/database';
import type { Journey, JourneyStatus, RouteWaypoint } from '@/types/journey';
import type { JourneyLocation } from '@/types/journeyLocation';

/** Fields accepted when creating a new journey. */
export interface CreateJourneyInput {
  userId: string;
  startLat: number;
  startLng: number;
  startAddress?: string | null;
  destinationLat?: number | null;
  destinationLng?: number | null;
  destinationAddress?: string | null;
  plannedRoute?: RouteWaypoint[] | null;
  notifyContactIds?: string[] | null;
  status?: JourneyStatus;
  eta?: string | null;
}

function mapJourneyRowToJourney(row: Database['public']['Tables']['journeys']['Row']): Journey {
  return {
    id: row.id,
    userId: row.user_id,
    startLat: row.start_lat,
    startLng: row.start_lng,
    startAddress: row.start_address,
    destinationLat: row.destination_lat,
    destinationLng: row.destination_lng,
    destinationAddress: row.destination_address,
    plannedRoute: row.planned_route as unknown as RouteWaypoint[] | null,
    notifyContactIds: row.notify_contact_ids,
    status: row.status as JourneyStatus,
    eta: row.eta,
    startedAt: row.started_at,
    endedAt: row.ended_at,
    createdAt: row.created_at,
  };
}

function mapJourneyLocationRowToJourneyLocation(
  row: Database['public']['Tables']['journey_locations']['Row']
): JourneyLocation {
  return {
    id: row.id,
    journeyId: row.journey_id,
    lat: row.lat,
    lng: row.lng,
    recordedAt: row.recorded_at,
    speed: row.speed,
    heading: row.heading,
    accuracy: row.accuracy,
    createdAt: row.created_at,
  };
}

/** Creates a new journey. */
export async function create(
  journeyData: CreateJourneyInput
): Promise<{ data: Journey | null; error: ServiceError | null }> {
  const insert: Database['public']['Tables']['journeys']['Insert'] = {
    user_id: journeyData.userId,
    start_lat: journeyData.startLat,
    start_lng: journeyData.startLng,
    start_address: journeyData.startAddress ?? null,
    destination_lat: journeyData.destinationLat ?? null,
    destination_lng: journeyData.destinationLng ?? null,
    destination_address: journeyData.destinationAddress ?? null,
    planned_route: (journeyData.plannedRoute ?? null) as unknown as Json | null,
    notify_contact_ids: journeyData.notifyContactIds ?? null,
    status: journeyData.status,
    eta: journeyData.eta ?? null,
  };

  const { data, error } = await supabase.from('journeys').insert(insert).select().single();

  if (error) {
    return { data: null, error: { message: error.message } };
  }

  return { data: mapJourneyRowToJourney(data), error: null };
}

/** Fetches a single journey by id. */
export async function getById(
  id: string
): Promise<{ data: Journey | null; error: ServiceError | null }> {
  const { data, error } = await supabase.from('journeys').select().eq('id', id).single();

  if (error) {
    return { data: null, error: { message: error.message } };
  }

  return { data: mapJourneyRowToJourney(data), error: null };
}

/** Lists a user's journeys, most recently started first. */
export async function listByUser(
  userId: string
): Promise<{ data: Journey[] | null; error: ServiceError | null }> {
  const { data, error } = await supabase
    .from('journeys')
    .select()
    .eq('user_id', userId)
    .order('started_at', { ascending: false });

  if (error) {
    return { data: null, error: { message: error.message } };
  }

  return { data: data.map(mapJourneyRowToJourney), error: null };
}

/** Updates a journey's status (e.g. to mark it cancelled). */
export async function updateStatus(
  id: string,
  status: JourneyStatus
): Promise<{ data: Journey | null; error: ServiceError | null }> {
  const { data, error } = await supabase
    .from('journeys')
    .update({ status })
    .eq('id', id)
    .select()
    .single();

  if (error) {
    return { data: null, error: { message: error.message } };
  }

  return { data: mapJourneyRowToJourney(data), error: null };
}

/** Records a live location ping tied to a journey. */
export async function addLocationPing(
  journeyId: string,
  lat: number,
  lng: number,
  timestamp: string
): Promise<{ data: JourneyLocation | null; error: ServiceError | null }> {
  const insert: Database['public']['Tables']['journey_locations']['Insert'] = {
    journey_id: journeyId,
    lat,
    lng,
    recorded_at: timestamp,
  };

  const { data, error } = await supabase
    .from('journey_locations')
    .insert(insert)
    .select()
    .single();

  if (error) {
    return { data: null, error: { message: error.message } };
  }

  return { data: mapJourneyLocationRowToJourneyLocation(data), error: null };
}

/** Fetches a journey's location pings in chronological order. */
export async function getLocationHistory(
  journeyId: string
): Promise<{ data: JourneyLocation[] | null; error: ServiceError | null }> {
  const { data, error } = await supabase
    .from('journey_locations')
    .select()
    .eq('journey_id', journeyId)
    .order('recorded_at', { ascending: true });

  if (error) {
    return { data: null, error: { message: error.message } };
  }

  return { data: data.map(mapJourneyLocationRowToJourneyLocation), error: null };
}

/**
 * Marks a journey completed and stamps `endedAt` with the current time.
 * To cancel a journey instead, use `updateStatus(id, 'cancelled')`.
 */
export async function end(
  id: string
): Promise<{ data: Journey | null; error: ServiceError | null }> {
  const { data, error } = await supabase
    .from('journeys')
    .update({ status: 'completed', ended_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (error) {
    return { data: null, error: { message: error.message } };
  }

  return { data: mapJourneyRowToJourney(data), error: null };
}
