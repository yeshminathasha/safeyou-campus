export async function sendSms(toPhone: string, body: string) {
  const provider = Deno.env.get('SMS_PROVIDER') ?? 'resend-test';

  // --------------------------------------------------
  // Resend (email) — genuinely free, unlimited testing.
  // Sends the alert to YOUR test inbox regardless of the
  // contact's phone number, so you can confirm the full
  // pipeline fires correctly before paying for real SMS.
  // --------------------------------------------------
  if (provider === 'resend-test') {
    const apiKey = Deno.env.get('RESEND_API_KEY');
    const testInbox = Deno.env.get('TEST_ALERT_EMAIL');

    if (!apiKey || !testInbox) {
      console.error('Resend test credentials are missing (RESEND_API_KEY / TEST_ALERT_EMAIL)');
      return;
    }

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'SafeYou-Campus <onboarding@resend.dev>',
        to: [testInbox],
        subject: `[TEST] SMS would go to ${toPhone}`,
        text: body,
      }),
    });

    if (!res.ok) {
      console.error(`Resend test alert failed:`, await res.text());
    } else {
      console.log(`Test alert (would be SMS to ${toPhone}) sent via Resend`);
    }
    return;
  }

  // --------------------------------------------------
  // Notify.lk — the real production path for LK numbers.
  // Not free, but the cheapest realistic option (~LKR 1-2/SMS).
  // --------------------------------------------------
  if (provider === 'notifylk') {
    const userId = Deno.env.get('NOTIFYLK_USER_ID');
    const apiKey = Deno.env.get('NOTIFYLK_API_KEY');

    if (!userId || !apiKey) {
      console.error('Notify.lk credentials are missing');
      return;
    }

    const res = await fetch('https://app.notify.lk/api/v1/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        user_id: userId,
        api_key: apiKey,
        sender_id: 'NotifyDEMO',
        to: toPhone.replace('+', ''),
        message: body,
      }),
    });

    if (!res.ok) {
      console.error(`Notify.lk SMS to ${toPhone} failed:`, await res.text());
    }
    return;
  }

  // --------------------------------------------------
  // Textbelt — free tier, but shared global quota across
  // every app in the world using the public key. Unreliable
  // for actually confirming delivery, kept only as a fallback.
  // --------------------------------------------------
  const res = await fetch('https://textbelt.com/text', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone: toPhone, message: body, key: 'textbelt' }),
  });

  if (!res.ok) {
    console.error(`Textbelt SMS to ${toPhone} failed:`, await res.text());
  } else {
    console.log(`Test SMS sent to ${toPhone}`);
  }
}