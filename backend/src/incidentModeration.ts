import { onDocumentCreated } from 'firebase-functions/v2/firestore';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

const db = getFirestore();
const ZONE_RADIUS_METERS = 150;

function distanceMeters(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371000;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// On every real incident report, roll it into a nearby riskZone (or create a
// new one). The client only ever reads riskZones — never raw incident pins —
// so anonymous reporters stay anonymous on the heatmap.
export const onIncidentCreated = onDocumentCreated('incidents/{incidentId}', async (event) => {
  const incident = event.data?.data();
  if (!incident?.location) return;

  const zonesSnap = await db.collection('riskZones').get();
  let matchedZoneId: string | null = null;

  for (const zoneDoc of zonesSnap.docs) {
    const zone = zoneDoc.data();
    if (distanceMeters(incident.location, { lat: zone.centerLat, lng: zone.centerLng }) < ZONE_RADIUS_METERS) {
      matchedZoneId = zoneDoc.id;
      break;
    }
  }

  if (matchedZoneId) {
    const zoneRef = db.collection('riskZones').doc(matchedZoneId);
    await db.runTransaction(async (tx) => {
      const snap = await tx.get(zoneRef);
      const data = snap.data();
      if (!data) return;
      const newCount = (data.incidentCount ?? 0) + 1;
      tx.update(zoneRef, {
        incidentCount: newCount,
        riskScore: Math.min(100, newCount * 12),
        updatedAt: FieldValue.serverTimestamp(),
      });
    });
  } else {
    await db.collection('riskZones').add({
      centerLat: incident.location.lat,
      centerLng: incident.location.lng,
      radiusMeters: ZONE_RADIUS_METERS,
      incidentCount: 1,
      riskScore: 12,
      updatedAt: FieldValue.serverTimestamp(),
    });
  }
});
