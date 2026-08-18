import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

function corsHeaders(): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
  };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders() });

  const authHeader = req.headers.get('Authorization') ?? '';
  const token = authHeader.replace(/^Bearer\s+/i, '');

  const authClient = createClient(supabaseUrl, anonKey);
  const { data: { user } } = await authClient.auth.getUser(token);
  if (!user) {
    return new Response(JSON.stringify({ error: 'Must be signed in.' }), {
      status: 401,
      headers: { ...corsHeaders(), 'Content-Type': 'application/json' },
    });
  }
  const uid = user.id;
  const admin = createClient(supabaseUrl, serviceRoleKey);
  const errors: string[] = [];

  const { error: contactsErr } = await admin.from('trusted_contacts').delete().eq('user_id', uid);
  if (contactsErr) errors.push(`trusted_contacts: ${contactsErr.message}`);

  const { data: journeys, error: journeysSelectErr } = await admin.from('journeys').select('id').eq('user_id', uid);
  if (journeysSelectErr) errors.push(`journeys select: ${journeysSelectErr.message}`);
  for (const journey of journeys ?? []) {
    const { error: pingsErr } = await admin.from('journey_pings').delete().eq('journey_id', journey.id);
    if (pingsErr) errors.push(`journey_pings (${journey.id}): ${pingsErr.message}`);
  }
  const { error: journeysDeleteErr } = await admin.from('journeys').delete().eq('user_id', uid);
  if (journeysDeleteErr) errors.push(`journeys delete: ${journeysDeleteErr.message}`);

  const { error: sosErr } = await admin.from('sos_events').delete().eq('user_id', uid);
  if (sosErr) errors.push(`sos_events: ${sosErr.message}`);

  const { error: incidentsErr } = await admin.from('incidents').delete().eq('reporter_id', uid);
  if (incidentsErr) errors.push(`incidents: ${incidentsErr.message}`);

  const { data: photos, error: photosListErr } = await admin.storage.from('profile-photos').list(uid);
  if (photosListErr) errors.push(`profile-photos list: ${photosListErr.message}`);
  const photoPaths = (photos ?? []).map((p) => `${uid}/${p.name}`);
  if (photoPaths.length) {
    const { error: photosRemoveErr } = await admin.storage.from('profile-photos').remove(photoPaths);
    if (photosRemoveErr) errors.push(`profile-photos remove: ${photosRemoveErr.message}`);
  }

  const { error: usersErr } = await admin.from('users').delete().eq('id', uid);
  if (usersErr) errors.push(`users: ${usersErr.message}`);

  const { error: authDeleteErr } = await admin.auth.admin.deleteUser(uid);
  if (authDeleteErr) errors.push(`auth.users: ${authDeleteErr.message}`);

  if (errors.length > 0) {
    console.error('Account deletion partially failed:', errors);
    return new Response(JSON.stringify({ success: false, errors }), {
      status: 500,
      headers: { ...corsHeaders(), 'Content-Type': 'application/json' },
    });
  }

  return new Response(JSON.stringify({ success: true }), {
    headers: { ...corsHeaders(), 'Content-Type': 'application/json' },
  });
});