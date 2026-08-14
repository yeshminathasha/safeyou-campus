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
    const path = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const { error: uploadError } = await supabase.storage
      .from('incident-evidence')
      .upload(path, blob, { contentType: response.headers.get('Content-Type') ?? 'image/jpeg', upsert: false });
    if (uploadError) throw uploadError;
    // incident-evidence is a PRIVATE bucket (evidence photos shouldn't be
    // publicly guessable/linkable), so getPublicUrl() would return a URL
    // that 400s when fetched. createSignedUrl() issues a token-scoped URL
    // that actually works against RLS. 1 year covers realistic report
    // review timelines; re-sign if you ever need it to last longer.
    const { data: urlData, error: signError } = await supabase.storage
      .from('incident-evidence')
      .createSignedUrl(path, 60 * 60 * 24 * 365);
    if (signError) throw signError;
    mediaUrls.push(urlData.signedUrl);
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