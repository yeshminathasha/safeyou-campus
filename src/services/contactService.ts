import supabase from '../config/supabase';

export async function addTrustedContact(name: string, phone: string, relationship: string) {
  const { data: sessionData } = await supabase.auth.getSession();
  const uid = sessionData.session?.user.id;
  if (!uid) throw new Error('Not authenticated');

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
      added_at: new Date().toISOString(),
    })
    .select('id')
    .single();
  if (error) throw error;

  return data.id;
}

export async function removeTrustedContact(contactId: string) {
  const { data: sessionData } = await supabase.auth.getSession();
  const uid = sessionData.session?.user.id;
  if (!uid) throw new Error('Not authenticated');

  const { error } = await supabase.from('trusted_contacts').delete().eq('id', contactId).eq('user_id', uid);
  if (error) throw error;
}

export async function toggleAutoShare(contactId: string, autoShare: boolean) {
  const { data: sessionData } = await supabase.auth.getSession();
  const uid = sessionData.session?.user.id;
  if (!uid) throw new Error('Not authenticated');

  const { error } = await supabase
    .from('trusted_contacts')
    .update({ auto_share: autoShare })
    .eq('id', contactId)
    .eq('user_id', uid);
  if (error) throw error;
}