import { AppUser } from '../types/user';

/**
 * Maps a raw Supabase `public.users` row (as returned by `.select('*')` or
 * a realtime payload) into the typed `AppUser` domain model.
 *
 * Centralised here so SOSDashboardScreen, MyAccountScreen, and any future
 * screens all share one consistent mapping — no more copy-paste divergence.
 */
export function toAppUser(row: Record<string, unknown>): AppUser {
  return {
    uid: String(row.id),
    fullName: String(row.full_name ?? ''),
    studentId: String(row.student_id ?? ''),
    university: String(row.university ?? ''),
    email: String(row.email ?? ''),
    phone: row.phone ? String(row.phone) : undefined,
    verified: Boolean(row.verified),
    currentStatus: (row.current_status as AppUser['currentStatus']) ?? 'safe',
    lastActiveAt: row.last_active_at,
    lastKnownLocation:
      row.last_known_lat != null && row.last_known_lng != null
        ? {
            lat: Number(row.last_known_lat),
            lng: Number(row.last_known_lng),
            accuracy: Number(row.last_known_accuracy ?? 0),
          }
        : undefined,
    silentAlertMode: Boolean(row.silent_alert_mode),
    autoSosOnFall: Boolean(row.auto_sos_on_fall),
    hasOnboarded: Boolean(row.has_onboarded),
    pushToken: row.push_token ? String(row.push_token) : undefined,
  };
}
