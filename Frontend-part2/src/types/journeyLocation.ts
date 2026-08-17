/** App-facing shape of a live location ping. Maps from `Database['public']['Tables']['journey_locations']['Row']`. */
export interface JourneyLocation {
  id: string; // database.ts: journey_locations.id
  journeyId: string; // database.ts: journey_locations.journey_id
  lat: number; // database.ts: journey_locations.lat
  lng: number; // database.ts: journey_locations.lng
  recordedAt: string; // database.ts: journey_locations.recorded_at
  speed: number | null; // database.ts: journey_locations.speed
  heading: number | null; // database.ts: journey_locations.heading
  accuracy: number | null; // database.ts: journey_locations.accuracy
  createdAt: string; // database.ts: journey_locations.created_at
}
