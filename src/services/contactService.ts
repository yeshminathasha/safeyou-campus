import supabase from '../config/supabase';
import { TrustedContact } from '../types/contact';

export const MAX_CONTACTS = 5;

function toTrustedContact(row: Record<string, unknown>): TrustedContact {
  return {
    id: String(row.id),
    name: String(row.name ?? ''),
    phone: String(row.phone ?? ''),
    relationship: String(row.relationship ?? ''),
    autoShare: Boolean(row.auto_share),
    status: (row.status as TrustedContact['status']) ?? 'pending',
    isSystemContact: Boolean(row.is_system_contact),
    isPrimary: Boolean(row.is_primary),
  };
}

async function currentUserId(): Promise<string> {
  const { data: sessionData } = await supabase.auth.getSession();
  const uid = sessionData.session?.user.id;
  if (!uid) throw new Error('Not authenticated');
  return uid;
}

export async function fetchTrustedContacts(): Promise<TrustedContact[]> {
  const uid = await currentUserId();
  const { data, error } = await supabase
    .from('trusted_contacts')
    .select('*')
    .eq('user_id', uid)
    .order('added_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map(toTrustedContact);
}

export async function addTrustedContact(name: string, phone: string, relationship: string) {
  const uid = await currentUserId();

  const { count } = await supabase
    .from('trusted_contacts')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', uid);
  if (count != null && count >= MAX_CONTACTS) {
    throw new Error(`You can have up to ${MAX_CONTACTS} trusted contacts. Remove one first.`);
  }

  const { data, error } = await supabase
    .from('trusted_contacts')
    .insert({
      user_id: uid,
      name,
      phone,
      relationship,
      auto_share: true,
      status: 'pending', // becomes "verified" once contact confirms via SMS link
      is_system_contact: false,
      is_primary: false,
      added_at: new Date().toISOString(),
    })
    .select('id')
    .single();
  if (error) throw error;

  return data.id;
}

export async function removeTrustedContact(contactId: string) {
  const uid = await currentUserId();

  const { error } = await supabase.from('trusted_contacts').delete().eq('id', contactId).eq('user_id', uid);
  if (error) throw error;
}

export async function toggleAutoShare(contactId: string, autoShare: boolean) {
  const uid = await currentUserId();

  const { error } = await supabase
    .from('trusted_contacts')
    .update({ auto_share: autoShare })
    .eq('id', contactId)
    .eq('user_id', uid);
  if (error) throw error;
}

export async function setPrimaryContact(contactId: string) {
  const uid = await currentUserId();

  const { error: clearError } = await supabase
    .from('trusted_contacts')
    .update({ is_primary: false })
    .eq('user_id', uid);
  if (clearError) throw clearError;

  const { error } = await supabase
    .from('trusted_contacts')
    .update({ is_primary: true })
    .eq('id', contactId)
    .eq('user_id', uid);
  if (error) throw error;
}