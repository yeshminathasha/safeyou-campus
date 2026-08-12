import { onDocumentCreated } from 'firebase-functions/v2/firestore';
import { getFirestore } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';

const db = getFirestore();

export const onSosCreated = onDocumentCreated('sos_events/{eventId}', async (event) => {
  const sos = event.data?.data();
  if (!sos) return;

  const contactsSnap = await db.collection('users').doc(sos.userId).collection('trustedContacts').get();
  const userSnap = await db.collection('users').doc(sos.userId).get();
  const user = userSnap.data();

  const tokens = contactsSnap.docs.map(d => d.data().pushToken).filter(Boolean);

  if (tokens.length) {
    await getMessaging().sendEachForMulticast({
      tokens,
      notification: {
        title: `🚨 SOS ALERT from ${user?.fullName}`,
        body: 'Tap to see their live location immediately.',
      },
      data: {
        type: 'sos',
        userId: sos.userId,
        lat: String(sos.location.lat),
        lng: String(sos.location.lng),
      },
      android: { priority: 'high' },
      apns: { headers: { 'apns-priority': '10' } },
    });
  }

  await event.data?.ref.update({ notifiedContactIds: contactsSnap.docs.map(d => d.id) });
});