/** database.ts: contacts.invite_status (check constraint) */
export type ContactInviteStatus = 'none' | 'pending' | 'accepted' | 'declined';

/** App-facing shape of a trusted/emergency contact. Maps from `Database['public']['Tables']['contacts']['Row']`. */
export interface Contact {
  id: string; // database.ts: contacts.id
  userId: string; // database.ts: contacts.user_id
  contactUserId: string | null; // database.ts: contacts.contact_user_id
  name: string; // database.ts: contacts.name
  phone: string; // database.ts: contacts.phone
  relationship: string | null; // database.ts: contacts.relationship
  priority: number; // database.ts: contacts.priority
  isAppUser: boolean; // database.ts: contacts.is_app_user
  inviteStatus: ContactInviteStatus; // database.ts: contacts.invite_status
  createdAt: string; // database.ts: contacts.created_at
  updatedAt: string; // database.ts: contacts.updated_at
}
