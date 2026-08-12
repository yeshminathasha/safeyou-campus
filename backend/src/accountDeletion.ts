import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { getFirestore } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import { getStorage } from 'firebase-admin/storage';

const db = getFirestore();

// Client-side deletes alone leave orphaned subcollections and storage files —
// this cascades a full, real account wipe, called from "Delete Account & Data".
export const deleteAccountData = onCall(async (request) => {
  const uid = request.auth?.uid;
  if (!uid) throw new HttpsError('unauthenticated', 'Must be signed in.');

  const contactsSnap = await db.collection('users').doc(uid).collection('trustedContacts').get();
  const batchDeletes = contactsSnap.docs.map((d) => d.ref.delete());
  await Promise.all(batchDeletes);

  const journeysSnap = await db.collection('journeys').where('userId', '==', uid).get();
  for (const j of journeysSnap.docs) {
    const pingsSnap = await j.ref.collection('pings').get();
    await Promise.all(pingsSnap.docs.map((p) => p.ref.delete()));
    await j.ref.delete();
  }

  const bucket = getStorage().bucket();
  await bucket.deleteFiles({ prefix: `profile-photos/${uid}/` });

  await db.collection('users').doc(uid).delete();
  await getAuth().deleteUser(uid);

  return { success: true };
});
