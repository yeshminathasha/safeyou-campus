import supabase from '../config/supabase';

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

  const { error } = await supabase.from('incidents').insert({
    reporter_id: isAnonymous ? null : uid,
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