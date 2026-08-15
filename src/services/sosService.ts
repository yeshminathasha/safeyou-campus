import supabase from '../config/supabase';
import * as Location from 'expo-location';
import * as SMS from 'expo-sms';
import NetInfo from '@react-native-community/netinfo';

export type SelectedContact = { id: string; name: string; phone: string };

function buildSosMessage(userName: string, incidentType: string, mapsLink: string) {
  return `SOS Alert: ${userName} may need immediate assistance.\nIncident Type: ${incidentType}\nTime: ${new Date().toLocaleString()}\nLocation: ${mapsLink}\nPlease contact the user or campus security if necessary.`;
}

export async function triggerSOS(
  contact: SelectedContact,
  incidentType: string,
  userFullName: string,
  notifyPolice: boolean,
  notifyHospital: boolean,
) {
  const { data: sessionData } = await supabase.auth.getSession();
  const uid = sessionData.session?.user.id;
  if (!uid) throw new Error('Not authenticated');

  const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Highest });
  const mapsLink = `https://maps.google.com/?q=${loc.coords.latitude},${loc.coords.longitude}`;

  const net = await NetInfo.fetch();
  const online = net.isConnected && net.isInternetReachable !== false;

  if (!online) {
    // Offline: only the primary contact gets the composed SMS — Police/
    // Hospital broadcast requires the Edge Function, which needs internet.
    const available = await SMS.isAvailableAsync();
    if (!available) throw new Error('SMS is not available on this device.');
    const message = buildSosMessage(userFullName, incidentType, mapsLink);
    await SMS.sendSMSAsync([contact.phone], message);
    return { mode: 'offline-sms' as const };
  }

  const { data, error } = await supabase
    .from('sos_events')
    .insert({
      user_id: uid,
      triggered_at: new Date().toISOString(),
      lat: loc.coords.latitude,
      lng: loc.coords.longitude,
      status: 'active',
      notified_contact_ids: [],
      target_contact_id: contact.id,
      incident_type: incidentType,
      notify_police: notifyPolice,
      notify_hospital: notifyHospital,
      source: 'manual',
    })
    .select('id')
    .single();
  if (error) throw error;

  const { error: userError } = await supabase.from('users').update({ current_status: 'sos' }).eq('id', uid);
  if (userError) throw userError;

  return { mode: 'online' as const, id: data.id };
}

export async function resolveSOS(eventId: string) {
  const { data: sessionData } = await supabase.auth.getSession();
  const uid = sessionData.session?.user.id;
  if (!uid) throw new Error('Not authenticated');

  const { error } = await supabase
    .from('sos_events')
    .update({ status: 'resolved', resolved_at: new Date().toISOString() })
    .eq('id', eventId)
    .eq('user_id', uid);
  if (error) throw error;

  const { error: userError } = await supabase.from('users').update({ current_status: 'safe' }).eq('id', uid);
  if (userError) throw userError;
}