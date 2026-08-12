import * as functions from 'firebase-functions/v2/scheduler';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';
import { initializeApp } from 'firebase-admin/app';

if (!(globalThis as any).__initialized) {
  initializeApp();
  (globalThis as any).__initialized = true;
}

const db = getFirestore();
const OFFLINE_THRESHOLD_MS = 3 * 60 * 1000; // 3 minutes without a heartbeat

export const detectOfflineUsers = functions.onSchedule('every 2 minutes', async () => {
  const activeJourneys = await db.collection('journeys').where('status', '==', 'active').get();
  const now = Date.now();

  for (const journeyDoc of activeJourneys.docs) {
    const journey = journeyDoc.data();
    const userSnap = await db.collection('users').doc(journey.userId).get();
    const user = userSnap.data();
    if (!user?.lastActiveAt) continue;

    const lastActiveMs = user.lastActiveAt.toMillis();

    if (now - lastActiveMs > OFFLINE_THRESHOLD_MS && user.currentStatus !== 'offline-suspected') {
      await userSnap.ref.update({ currentStatus: 'offline-suspected' });

      const contactsSnap = await db.collection('users').doc(journey.userId)
        .collection('trustedContacts').where('autoShare', '==', true).get();

      const tokens: string[] = [];
      for (const c of contactsSnap.docs) {
        const contactData = c.data();
        if (contactData.pushToken) tokens.push(contactData.pushToken);
      }

      if (tokens.length) {
        await getMessaging().sendEachForMulticast({
          tokens,
          notification: {
            title: `${user.fullName} may need help`,
            body: `Last seen ${Math.round((now - lastActiveMs) / 60000)} min ago near their journey route.`,
          },
          data: {
            type: 'offline-alert',
            userId: journey.userId,
            lat: String(user.lastKnownLocation?.lat ?? ''),
            lng: String(user.lastKnownLocation?.lng ?? ''),
          },
        });
      }
    }

    // Auto-SOS if the safety timer expired
    if (journey.autoSosAt && now > journey.autoSosAt.toMillis() && journey.status === 'active') {
      await journeyDoc.ref.update({ status: 'auto-sos-triggered' });
      await db.collection('sos_events').add({
        userId: journey.userId,
        triggeredAt: FieldValue.serverTimestamp(),
        location: user.lastKnownLocation,
        status: 'active',
        notifiedContactIds: [],
        source: 'auto-safety-timer',
      });
    }
  }
});