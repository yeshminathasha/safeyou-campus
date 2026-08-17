/** database.ts: sos_events.trigger_source (check constraint) */
export type SosTriggerSource = 'manual' | 'shake' | 'voice' | 'auto_no_checkin';

/** database.ts: sos_events.status (check constraint) */
export type SosEventStatus = 'active' | 'resolved' | 'cancelled';

/** App-facing shape of a triggered SOS alert. Maps from `Database['public']['Tables']['sos_events']['Row']`. */
export interface SosEvent {
  id: string; // database.ts: sos_events.id
  userId: string; // database.ts: sos_events.user_id
  journeyId: string | null; // database.ts: sos_events.journey_id
  lat: number; // database.ts: sos_events.lat
  lng: number; // database.ts: sos_events.lng
  triggeredAt: string; // database.ts: sos_events.triggered_at
  triggerSource: SosTriggerSource | null; // database.ts: sos_events.trigger_source
  status: SosEventStatus; // database.ts: sos_events.status
  resolvedAt: string | null; // database.ts: sos_events.resolved_at
  resolvedBy: string | null; // database.ts: sos_events.resolved_by
  notes: string | null; // database.ts: sos_events.notes
  createdAt: string; // database.ts: sos_events.created_at
}
