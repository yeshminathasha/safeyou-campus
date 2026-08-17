/** App-facing shape of a user profile. Maps from `Database['public']['Tables']['profiles']['Row']`. */
export interface User {
  id: string; // database.ts: profiles.id
  fullName: string | null; // database.ts: profiles.full_name
  phone: string | null; // database.ts: profiles.phone
  avatarUrl: string | null; // database.ts: profiles.avatar_url
  dateOfBirth: string | null; // database.ts: profiles.date_of_birth
  emergencyMessage: string | null; // database.ts: profiles.emergency_message
  homeLat: number | null; // database.ts: profiles.home_lat
  homeLng: number | null; // database.ts: profiles.home_lng
  isOnboarded: boolean; // database.ts: profiles.is_onboarded
  createdAt: string; // database.ts: profiles.created_at
  updatedAt: string; // database.ts: profiles.updated_at
}
