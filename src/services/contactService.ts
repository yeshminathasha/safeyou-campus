import supabase from '../config/supabase';

export async function addTrustedContact(name: string, phone: string, relationship: string) {
  const { data: sessionData } = await supabase.auth.getSession();
  const uid = sessionData.session?.user.id;
  if (!uid) throw new Error('Not authenticated');

  const { data: existing } = await supabase.from('trusted_contacts').select('id').eq('user_id', uid);
  const isFirstContact = !existing || existing.length === 0;

  const { data, error } = await supabase
    .from('trusted_contacts')
    .insert({
      user_id: uid,
      name,
      phone,
      relationship,
      auto_share: true,
      status: 'verified',
      is_system_contact: false,
      is_primary: isFirstContact, // first contact added becomes primary automatically
      added_at: new Date().toISOString(),
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function toggleAutoShare(contactId: string, value: boolean) {
  const { error } = await supabase.from('trusted_contacts').update({ auto_share: value }).eq('id', contactId);
  if (error) throw error;
}

// Only one contact can be primary at a time — clears any existing primary
// for this user first, then sets the chosen one.
export async function setPrimaryContact(contactId: string) {
  const { data: sessionData } = await supabase.auth.getSession();
  const uid = sessionData.session?.user.id;
  if (!uid) throw new Error('Not authenticated');

  const { error: clearError } = await supabase.from('trusted_contacts').update({ is_primary: false }).eq('user_id', uid);
  if (clearError) throw clearError;

  const { error } = await supabase
    .from('trusted_contacts')
    .update({ is_primary: true, auto_share: true })
    .eq('id', contactId);
  if (error) throw error;
}

export async function removeTrustedContact(contactId: string) {
  const { error } = await supabase.from('trusted_contacts').delete().eq('id', contactId);
  if (error) throw error;
}