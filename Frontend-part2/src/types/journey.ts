/** database.ts: journeys.status (check constraint) */
export type JourneyStatus = 'active' | 'completed' | 'cancelled';

/** Shape of one entry in journeys.planned_route (jsonb array), decoded. */
export interface RouteWaypoint {
  lat: number;
  lng: number;
}

/** App-facing shape of a tracked trip. Maps from `Database['public']['Tables']['journeys']['Row']`. */
export interface Journey {
  id: string; // database.ts: journeys.id
  userId: string; // database.ts: journeys.user_id
  startLat: number; // database.ts: journeys.start_lat
  startLng: number; // database.ts: journeys.start_lng
  startAddress: string | null; // database.ts: journeys.start_address
  destinationLat: number | null; // database.ts: journeys.destination_lat
  destinationLng: number | null; // database.ts: journeys.destination_lng
  destinationAddress: string | null; // database.ts: journeys.destination_address
  plannedRoute: RouteWaypoint[] | null; // database.ts: journeys.planned_route
  notifyContactIds: string[] | null; // database.ts: journeys.notify_contact_ids
  status: JourneyStatus; // database.ts: journeys.status
  eta: string | null; // database.ts: journeys.eta
  startedAt: string; // database.ts: journeys.started_at
  endedAt: string | null; // database.ts: journeys.ended_at
  createdAt: string; // database.ts: journeys.created_at
}
