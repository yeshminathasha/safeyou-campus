/** database.ts: incidents.severity (check constraint) */
export type IncidentSeverity = 'low' | 'medium' | 'high' | 'critical';

/** database.ts: incidents.moderation_status (check constraint) */
export type IncidentModerationStatus = 'pending' | 'approved' | 'rejected';

/** App-facing shape of a reported incident. Maps from `Database['public']['Tables']['incidents']['Row']`. */
export interface Incident {
  id: string; // database.ts: incidents.id
  reporterId: string | null; // database.ts: incidents.reporter_id
  type: string; // database.ts: incidents.type
  description: string | null; // database.ts: incidents.description
  lat: number; // database.ts: incidents.lat
  lng: number; // database.ts: incidents.lng
  address: string | null; // database.ts: incidents.address
  severity: IncidentSeverity; // database.ts: incidents.severity
  occurredAt: string; // database.ts: incidents.occurred_at
  moderationStatus: IncidentModerationStatus; // database.ts: incidents.moderation_status
  moderatedBy: string | null; // database.ts: incidents.moderated_by
  moderatedAt: string | null; // database.ts: incidents.moderated_at
  createdAt: string; // database.ts: incidents.created_at
}
