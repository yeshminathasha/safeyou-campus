import supabase from '../config/supabase';
import { Incident, IncidentType } from '../types/incident';

export const MAX_MEDIA = 3;

function toIncident(row: Record<string, unknown>): Incident {
  return {
    id: String(row.id),
    reporterId: row.reporter_id ? String(row.reporter_id) : null,
    isAnonymous: Boolean(row.is_anonymous),
    type: (row.type as IncidentType) ?? 'other',
    description: String(row.description ?? ''),
    location: { lat: Number(row.lat ?? 0), lng: Number(row.lng ?? 0) },
    mediaUrls: Array.isArray(row.media_urls) ? (row.media_urls as string[]) : [],
    status: (row.status as Incident['status']) ?? 'submitted',
    createdAt: row.created_at,
  };
}

export async function submitIncident(
  type: string,
  description: string,
  location: { lat: number; lng: number },
  isAnonymous: boolean,
  mediaUris: string[],
) {
  const { data: sessionData } = await supabase.auth.getSession();
  const uid = sessionData.session?.user.id ?? null;

  const mediaUrls: string[] = [];
  for (const uri of mediaUris) {
    const response = await fetch(uri);
    const blob = await response.blob();
    const path = `incident-evidence/${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const { error: uploadError } = await supabase.storage
      .from('incident-evidence')
      .upload(path, blob, { contentType: response.headers.get('Content-Type') ?? 'image/jpeg', upsert: false });
    if (uploadError) throw uploadError;
    const { data: urlData } = supabase.storage.from('incident-evidence').getPublicUrl(path);
    mediaUrls.push(urlData.publicUrl);
  }

  // reporter_id is ALWAYS saved — is_anonymous is only a display flag, so the
  // reporter can still find their own submission in My Reports.
  const { error } = await supabase.from('incidents').insert({
    reporter_id: uid,
    is_anonymous: isAnonymous,
    type,
    description,
    lat: location.lat,
    lng: location.lng,
    media_urls: mediaUrls,
    status: 'submitted',
    created_at: new Date().toISOString(),
  });
  if (error) throw error;
}

export async function fetchMyIncidents(): Promise<Incident[]> {
  const { data: sessionData } = await supabase.auth.getSession();
  const uid = sessionData.session?.user.id;
  if (!uid) return [];

  const { data, error } = await supabase
    .from('incidents')
    .select('*')
    .eq('reporter_id', uid)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map(toIncident);
}

export async function fetchAllIncidents(): Promise<Incident[]> {
  const { data, error } = await supabase.from('incidents').select('*');
  if (error) throw error;
  return (data ?? []).map(toIncident);
}