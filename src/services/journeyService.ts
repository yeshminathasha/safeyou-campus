import supabase from '../config/supabase';

export async function startJourney(
  destinationName: string,
  destinationLocation: { lat: number; lng: number },
  startLocation: { lat: number; lng: number },
  etaMinutes: number,
  safetyTimerMinutes: number,
  sharedWithContactIds: string[],
) {
  const { data: sessionData } = await supabase.auth.getSession();
  const uid = sessionData.session?.user.id;
  if (!uid) throw new Error('Not authenticated');

  const autoSosAt = new Date(Date.now() + safetyTimerMinutes * 60 * 1000).toISOString();

  const { data, error } = await supabase
    .from('journeys')
    .insert({
      user_id: uid,
      status: 'active',
      destination_name: destinationName,
      destination_lat: destinationLocation.lat,
      destination_lng: destinationLocation.lng,
      start_lat: startLocation.lat,
      start_lng: startLocation.lng,
      started_at: new Date().toISOString(),
      eta_minutes: etaMinutes,
      auto_sos_at: autoSosAt,
      shared_with_contact_ids: sharedWithContactIds,
    })
    .select('id')
    .single();
  if (error) throw error;

  return data.id;
}

export async function endJourney(journeyId: string) {
  const { error } = await supabase
    .from('journeys')
    .update({ status: 'completed', ended_at: new Date().toISOString() })
    .eq('id', journeyId);
  if (error) throw error;
}