import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { sendSms } from '../_shared/sms.ts';

const STALE_MINUTES = 2;

function formatColombo(iso: string) {
  return new Date(iso).toLocaleString('en-US', {
    timeZone: 'Asia/Colombo',
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

Deno.serve(async () => {
  const supabaseAdmin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  );

  const staleThreshold = new Date(Date.now() - STALE_MINUTES * 60 * 1000).toISOString();

  const { data: staleUsers } = await supabaseAdmin
  .from('users')
  .select('id, full_name, last_active_at, last_known_lat, last_known_lng, current_status, notification_prefs')
  .or(`last_active_at.is.null,last_active_at.lt.${staleThreshold}`)
  .neq('current_status', 'offline-suspected');
  let smsSentCount = 0;

  for (const user of staleUsers ?? []) {
    await supabaseAdmin.from('users').update({ current_status: 'offline-suspected' }).eq('id', user.id);

    const prefs = (user.notification_prefs as Record<string, boolean>) ?? {};
    const offlineAlertsEnabled = prefs.offline ?? true;
    if (!offlineAlertsEnabled) continue;

    const { data: contacts } = await supabaseAdmin
      .from('trusted_contacts')
      .select('phone')
      .eq('user_id', user.id)
      .eq('auto_share', true);

    const mapsLink =
      user.last_known_lat != null && user.last_known_lng != null
        ? `https://maps.google.com/?q=${user.last_known_lat},${user.last_known_lng}`
        : 'location unavailable';
    const message = `SafeYou-Campus: ${user.full_name} has gone unexpectedly offline. Last active ${formatColombo(user.last_active_at)}. Last known location: ${mapsLink}`;

    for (const contact of contacts ?? []) {
      if (!contact.phone) continue;
      await sendSms(contact.phone, message);
      smsSentCount++;
    }
  }

  return new Response(JSON.stringify({ flagged: staleUsers?.length ?? 0, smsSent: smsSentCount }), {
    headers: { 'Content-Type': 'application/json' },
  });
});