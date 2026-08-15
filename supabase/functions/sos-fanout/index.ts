import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { sendSms } from '../_shared/sms.ts';

function formatColombo(iso: string) {
  return new Date(iso).toLocaleString('en-US', {
    timeZone: 'Asia/Colombo',
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

Deno.serve(async (req) => {
  const payload = await req.json();
  const sosEvent = payload.record;

  const supabaseAdmin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  );

  const { data: user } = await supabaseAdmin
    .from('users')
    .select('full_name')
    .eq('id', sosEvent.user_id)
    .maybeSingle();

  const mapsLink = `https://maps.google.com/?q=${sosEvent.lat},${sosEvent.lng}`;
  const message = `SOS Alert: ${user?.full_name ?? 'A user'} may need immediate assistance.\nIncident Type: ${sosEvent.incident_type}\nTime: ${formatColombo(sosEvent.triggered_at)}\nLocation: ${mapsLink}\nPlease contact the user or campus security if necessary.`;

  const notified: string[] = [];

  if (sosEvent.target_contact_id) {
    const { data: contact } = await supabaseAdmin
      .from('trusted_contacts')
      .select('id, phone')
      .eq('id', sosEvent.target_contact_id)
      .maybeSingle();
    if (contact?.phone) {
      await sendSms(contact.phone, message);
      notified.push(contact.id);
    }
  }

  if (sosEvent.notify_police) {
    const policePhone = Deno.env.get('CAMPUS_SECURITY_PHONE');
    if (policePhone) await sendSms(policePhone, `[POLICE ALERT] ${message}`);
  }

  if (sosEvent.notify_hospital) {
    const hospitalPhone = Deno.env.get('HOSPITAL_PHONE');
    if (hospitalPhone) await sendSms(hospitalPhone, `[HOSPITAL ALERT] ${message}`);
  }

  await supabaseAdmin.from('sos_events').update({ notified_contact_ids: notified }).eq('id', sosEvent.id);

  return new Response(JSON.stringify({ notified: notified.length, police: sosEvent.notify_police, hospital: sosEvent.notify_hospital }), {
    headers: { 'Content-Type': 'application/json' },
  });
});