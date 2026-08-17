/** database.ts: sos_event_contacts.notification_channel (check constraint) */
export type SosNotificationChannel = 'sms' | 'push' | 'call' | 'email';

/** database.ts: sos_event_contacts.delivery_status (check constraint) */
export type SosDeliveryStatus = 'pending' | 'sent' | 'failed' | 'acknowledged';

/** App-facing shape of a per-contact SOS notification record. Maps from `Database['public']['Tables']['sos_event_contacts']['Row']`. */
export interface SosEventContact {
  id: string; // database.ts: sos_event_contacts.id
  sosEventId: string; // database.ts: sos_event_contacts.sos_event_id
  contactId: string; // database.ts: sos_event_contacts.contact_id
  notificationChannel: SosNotificationChannel | null; // database.ts: sos_event_contacts.notification_channel
  deliveryStatus: SosDeliveryStatus; // database.ts: sos_event_contacts.delivery_status
  notifiedAt: string | null; // database.ts: sos_event_contacts.notified_at
  createdAt: string; // database.ts: sos_event_contacts.created_at
}
