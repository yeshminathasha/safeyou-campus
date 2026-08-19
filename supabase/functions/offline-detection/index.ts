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

  const { data: staleUsers, error: staleUsersError } = await supabaseAdmin
    .from('users')
    .select('id, full_name, last_active_at, last_known_lat, last_known_lng, current_status, notification_prefs')
    .or(`last_active_at.is.null,last_active_at.lt.${staleThreshold}`)
    .neq('current_status', 'offline-suspected');

  if (staleUsersError) {
    console.error('Failed to query stale users:', staleUsersError.message);
    return new Response(JSON.stringify({ error: staleUsersError.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  let smsSentCount = 0;
  const skippedReasons: string[] = [];

  for (const user of staleUsers ?? []) {
    const { error: statusUpdateError } = await supabaseAdmin
      .from('users')
      .update({ current_status: 'offline-suspected' })
      .eq('id', user.id);
    if (statusUpdateError) {
      console.error(`Failed to update status for ${user.id}:`, statusUpdateError.message);
    }

    const prefs = (user.notification_prefs as Record<string, boolean>) ?? {};
    const offlineAlertsEnabled = prefs.offline ?? true;
    if (!offlineAlertsEnabled) {
      skippedReasons.push(`${user.full_name}: offline alerts disabled`);
      continue;
    }

    const { data: contacts, error: contactsError } = await supabaseAdmin
      .from('trusted_contacts')
      .select('phone')
      .eq('user_id', user.id)
      .eq('auto_share', true);

    if (contactsError) {
      console.error(`Failed to fetch contacts for ${user.id}:`, contactsError.message);
      continue;
    }
    if (!contacts || contacts.length === 0) {
      skippedReasons.push(`${user.full_name}: no auto-share contacts`);
      continue;
    }

    const mapsLink =
      user.last_known_lat != null && user.last_known_lng != null
        ? `https://maps.google.com/?q=${user.last_known_lat},${user.last_known_lng}`
        : 'location unavailable';
    const message = `SafeYou-Campus: ${user.full_name} has gone unexpectedly offline. Last active ${formatColombo(user.last_active_at)}. Last known location: ${mapsLink}`;

    for (const contact of contacts) {
      if (!contact.phone) continue;
      console.log(`Sending offline alert for ${user.full_name} to ${contact.phone}`);
      await sendSms(contact.phone, message);
      smsSentCount++;
    }
  }

  console.log(`offline-detection run complete: flagged=${staleUsers?.length ?? 0}, smsSent=${smsSentCount}, skipped=${JSON.stringify(skippedReasons)}`);

  return new Response(JSON.stringify({ flagged: staleUsers?.length ?? 0, smsSent: smsSentCount, skipped: skippedReasons }), {
    headers: { 'Content-Type': 'application/json' },
  });
});