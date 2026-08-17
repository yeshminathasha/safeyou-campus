/** SOS service — thin client wrapper around the `sos_events` and `sos_event_contacts` tables. */

import { supabase } from '@/config/supabase';
import type { ServiceError } from '@/services/authService';
import type { Database } from '@/types/database';
import type { SosEvent, SosEventStatus, SosTriggerSource } from '@/types/sosEvent';
import type {
  SosDeliveryStatus,
  SosEventContact,
  SosNotificationChannel,
} from '@/types/sosEventContact';

function mapSosEventRowToSosEvent(
  row: Database['public']['Tables']['sos_events']['Row']
): SosEvent {
  return {
    id: row.id,
    userId: row.user_id,
    journeyId: row.journey_id,
    lat: row.lat,
    lng: row.lng,
    triggeredAt: row.triggered_at,
    triggerSource: row.trigger_source as SosTriggerSource | null,
    status: row.status as SosEventStatus,
    resolvedAt: row.resolved_at,
    resolvedBy: row.resolved_by,
    notes: row.notes,
    createdAt: row.created_at,
  };
}

function mapSosEventContactRowToSosEventContact(
  row: Database['public']['Tables']['sos_event_contacts']['Row']
): SosEventContact {
  return {
    id: row.id,
    sosEventId: row.sos_event_id,
    contactId: row.contact_id,
    notificationChannel: row.notification_channel as SosNotificationChannel | null,
    deliveryStatus: row.delivery_status as SosDeliveryStatus,
    notifiedAt: row.notified_at,
    createdAt: row.created_at,
  };
}

/**
 * Triggers a new SOS event for a user and links all of their current
 * contacts as pending notifications (trigger_source is fixed to 'manual' —
 * this function models the user pressing the SOS button directly).
 *
 * KNOWN EDGE CASE — this is the single most safety-critical path in the
 * app; test manually. Creating the event and linking contacts are two
 * separate network calls (Supabase gives no client-side transaction
 * spanning both), so a failure between them leaves an active sos_events
 * row with zero linked contacts — nobody gets notified. That's reported
 * as an error here even though the event row now exists; treat any error
 * from this function as "retry contact-linking against the already-created
 * event," not "retry the whole trigger," or duplicate SOS events will pile
 * up. Use getActiveByUser to recover the dangling event id for a retry.
 */
export async function trigger(
  userId: string,
  lat: number,
  lng: number,
  journeyId?: string | null
): Promise<{ data: SosEvent | null; error: ServiceError | null }> {
  const eventInsert: Database['public']['Tables']['sos_events']['Insert'] = {
    user_id: userId,
    journey_id: journeyId ?? null,
    lat,
    lng,
    trigger_source: 'manual',
  };

  const { data: eventRow, error: eventError } = await supabase
    .from('sos_events')
    .insert(eventInsert)
    .select()
    .single();

  if (eventError) {
    return { data: null, error: { message: eventError.message } };
  }

  const { data: contactRows, error: contactsError } = await supabase
    .from('contacts')
    .select()
    .eq('user_id', userId);

  if (contactsError) {
    return {
      data: null,
      error: {
        message: `SOS event ${eventRow.id} was created but contacts could not be loaded: ${contactsError.message}`,
      },
    };
  }

  if (contactRows.length > 0) {
    const contactLinks: Database['public']['Tables']['sos_event_contacts']['Insert'][] =
      contactRows.map((contact) => ({
        sos_event_id: eventRow.id,
        contact_id: contact.id,
      }));

    const { error: linkError } = await supabase.from('sos_event_contacts').insert(contactLinks);

    if (linkError) {
      return {
        data: null,
        error: {
          message: `SOS event ${eventRow.id} was created but linking contacts failed: ${linkError.message}`,
        },
      };
    }
  }

  return { data: mapSosEventRowToSosEvent(eventRow), error: null };
}

/** Marks an SOS event resolved and stamps resolved_at (resolved_by is left unset — no resolver id is passed here). */
export async function resolve(
  sosEventId: string
): Promise<{ data: SosEvent | null; error: ServiceError | null }> {
  const { data, error } = await supabase
    .from('sos_events')
    .update({ status: 'resolved', resolved_at: new Date().toISOString() })
    .eq('id', sosEventId)
    .select()
    .single();

  if (error) {
    return { data: null, error: { message: error.message } };
  }

  return { data: mapSosEventRowToSosEvent(data), error: null };
}

/** Lists all currently active SOS events for a user (no DB constraint limits a user to one), most recent first. */
export async function getActiveByUser(
  userId: string
): Promise<{ data: SosEvent[] | null; error: ServiceError | null }> {
  const { data, error } = await supabase
    .from('sos_events')
    .select()
    .eq('user_id', userId)
    .eq('status', 'active')
    .order('triggered_at', { ascending: false });

  if (error) {
    return { data: null, error: { message: error.message } };
  }

  return { data: data.map(mapSosEventRowToSosEvent), error: null };
}

/** Lists the per-contact notification records for an SOS event. */
export async function listNotifiedContacts(
  sosEventId: string
): Promise<{ data: SosEventContact[] | null; error: ServiceError | null }> {
  const { data, error } = await supabase
    .from('sos_event_contacts')
    .select()
    .eq('sos_event_id', sosEventId);

  if (error) {
    return { data: null, error: { message: error.message } };
  }

  return { data: data.map(mapSosEventContactRowToSosEventContact), error: null };
}

/** Updates a single contact's delivery status for an SOS event, stamping notified_at once delivery is confirmed. */
export async function updateContactDeliveryStatus(
  sosEventContactId: string,
  status: SosDeliveryStatus
): Promise<{ data: SosEventContact | null; error: ServiceError | null }> {
  const updatePayload: Database['public']['Tables']['sos_event_contacts']['Update'] = {
    delivery_status: status,
  };
  if (status === 'sent' || status === 'acknowledged') {
    updatePayload.notified_at = new Date().toISOString();
  }

  const { data, error } = await supabase
    .from('sos_event_contacts')
    .update(updatePayload)
    .eq('id', sosEventContactId)
    .select()
    .single();

  if (error) {
    return { data: null, error: { message: error.message } };
  }

  return { data: mapSosEventContactRowToSosEventContact(data), error: null };
}
