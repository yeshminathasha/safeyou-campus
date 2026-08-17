/** Contact service — thin client wrapper around the `contacts` table. */

import { supabase } from '@/config/supabase';
import type { ServiceError } from '@/services/authService';
import type { Contact, ContactInviteStatus } from '@/types/contact';
import type { Database } from '@/types/database';

/** Fields accepted when creating a new contact. */
export interface CreateContactInput {
  userId: string;
  name: string;
  phone: string;
  contactUserId?: string | null;
  relationship?: string | null;
  priority?: number;
  isAppUser?: boolean;
  inviteStatus?: ContactInviteStatus;
}

/** Fields accepted when updating an existing contact; owner (`userId`) is not changeable here. */
export interface UpdateContactInput {
  name?: string;
  phone?: string;
  contactUserId?: string | null;
  relationship?: string | null;
  priority?: number;
  isAppUser?: boolean;
  inviteStatus?: ContactInviteStatus;
}

function mapContactRowToContact(row: Database['public']['Tables']['contacts']['Row']): Contact {
  return {
    id: row.id,
    userId: row.user_id,
    contactUserId: row.contact_user_id,
    name: row.name,
    phone: row.phone,
    relationship: row.relationship,
    priority: row.priority,
    isAppUser: row.is_app_user,
    inviteStatus: row.invite_status as ContactInviteStatus,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** Lists a user's contacts, ordered by priority ascending. */
export async function list(
  userId: string
): Promise<{ data: Contact[] | null; error: ServiceError | null }> {
  const { data, error } = await supabase
    .from('contacts')
    .select()
    .eq('user_id', userId)
    .order('priority', { ascending: true });

  if (error) {
    return { data: null, error: { message: error.message } };
  }

  return { data: data.map(mapContactRowToContact), error: null };
}

/** Fetches a single contact by id. */
export async function getById(
  id: string
): Promise<{ data: Contact | null; error: ServiceError | null }> {
  const { data, error } = await supabase.from('contacts').select().eq('id', id).single();

  if (error) {
    return { data: null, error: { message: error.message } };
  }

  return { data: mapContactRowToContact(data), error: null };
}

/** Creates a new contact. */
export async function create(
  contactData: CreateContactInput
): Promise<{ data: Contact | null; error: ServiceError | null }> {
  const insert: Database['public']['Tables']['contacts']['Insert'] = {
    user_id: contactData.userId,
    name: contactData.name,
    phone: contactData.phone,
    contact_user_id: contactData.contactUserId ?? null,
    relationship: contactData.relationship ?? null,
    priority: contactData.priority,
    is_app_user: contactData.isAppUser,
    invite_status: contactData.inviteStatus,
  };

  const { data, error } = await supabase.from('contacts').insert(insert).select().single();

  if (error) {
    return { data: null, error: { message: error.message } };
  }

  return { data: mapContactRowToContact(data), error: null };
}

/** Updates an existing contact by id. */
export async function update(
  id: string,
  changes: UpdateContactInput
): Promise<{ data: Contact | null; error: ServiceError | null }> {
  const updatePayload: Database['public']['Tables']['contacts']['Update'] = {
    name: changes.name,
    phone: changes.phone,
    contact_user_id: changes.contactUserId,
    relationship: changes.relationship,
    priority: changes.priority,
    is_app_user: changes.isAppUser,
    invite_status: changes.inviteStatus,
  };

  const { data, error } = await supabase
    .from('contacts')
    .update(updatePayload)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    return { data: null, error: { message: error.message } };
  }

  return { data: mapContactRowToContact(data), error: null };
}

/** Deletes a contact by id. */
export async function remove(id: string): Promise<{ data: null; error: ServiceError | null }> {
  const { error } = await supabase.from('contacts').delete().eq('id', id);
  return { data: null, error: error ? { message: error.message } : null };
}

/** Reassigns priority (0-based, by array position) for a user's contacts in the given order. */
export async function reorderPriority(
  userId: string,
  orderedIds: string[]
): Promise<{ data: Contact[] | null; error: ServiceError | null }> {
  // KNOWN EDGE CASE — test manually: this issues one UPDATE per contact
  // (PostgREST has no single-statement multi-row update with a different
  // value per row), so a failure partway through leaves priorities
  // partially reordered rather than atomically all-or-nothing. Fixing this
  // properly would need a stored procedure/RPC, which is backend territory
  // (Part 1), not this service.
  const results = await Promise.all(
    orderedIds.map((id, index) =>
      supabase
        .from('contacts')
        .update({ priority: index })
        .eq('id', id)
        .eq('user_id', userId)
        .select()
        .single()
    )
  );

  const rows: Database['public']['Tables']['contacts']['Row'][] = [];
  for (const result of results) {
    if (result.error) {
      return { data: null, error: { message: result.error.message } };
    }
    rows.push(result.data);
  }

  return { data: rows.map(mapContactRowToContact), error: null };
}
