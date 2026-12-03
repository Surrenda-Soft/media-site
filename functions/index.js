import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { onDocumentCreated } from 'firebase-functions/v2/firestore';

initializeApp();
const db = getFirestore();

function suburbFromLocalityId(localityId, fallbackPostcode) {
  if (!localityId || typeof localityId !== 'string') {
    return fallbackPostcode ? `Postcode ${fallbackPostcode}` : 'Australia';
  }
  const parts = localityId.split('-');
  const slugParts = parts.length > 2 ? parts.slice(2) : parts;
  return slugParts
    .map((word) => (word ? word[0].toUpperCase() + word.slice(1) : ''))
    .join(' ')
    .trim();
}

export const onGoodDeedCreated = onDocumentCreated(
  {
    document: 'goodDeeds/{deedId}',
    region: 'australia-southeast1',
  },
  async (event) => {
    const snap = event.data;
    if (!snap) return;

    const deed = snap.data();
    if (!deed || deed.moderationStatus === 'hidden') return;

    const campaignYear = Number(deed.campaignYear) || 2026;
    const localityId = String(deed.localityId || '');
    const postcode = String(deed.postcode || '');
    const state = String(deed.state || '');
    const category = String(deed.category || 'Other good deed');
    const createdAt =
      typeof deed.createdAt === 'string'
        ? deed.createdAt
        : deed.createdAt?.toDate?.().toISOString() || new Date().toISOString();

    const suburb = suburbFromLocalityId(localityId, postcode);
    const snapshotRef = db.doc(`publicSnapshots/map-${campaignYear}`);

    await db.runTransaction(async (tx) => {
      const existingDoc = await tx.get(snapshotRef);
      const existing = existingDoc.exists ? existingDoc.data() : {};

      const countsByLocality = { ...(existing.countsByLocality || {}) };
      const stateBreakdown = { ...(existing.stateBreakdown || {}) };
      const categoryBreakdown = { ...(existing.categoryBreakdown || {}) };
      const existingRecent = Array.isArray(existing.recentDeeds) ? existing.recentDeeds : [];

      if (localityId) {
        countsByLocality[localityId] = Number(countsByLocality[localityId] || 0) + 1;
      }
      if (state) {
        stateBreakdown[state] = Number(stateBreakdown[state] || 0) + 1;
      }
      categoryBreakdown[category] = Number(categoryBreakdown[category] || 0) + 1;

      const feedItem = {
        id: event.params.deedId,
        localityId,
        suburb,
        state,
        postcode,
        category,
        createdAt,
      };

      const dedupedRecent = [
        feedItem,
        ...existingRecent.filter((item) => item && item.id !== event.params.deedId),
      ].slice(0, 25);

      const totalDeeds = Object.values(countsByLocality).reduce((sum, n) => sum + Number(n || 0), 0);
      const communitiesIlluminated = Object.values(countsByLocality).filter((n) => Number(n) > 0).length;
      const statesParticipating = Object.values(stateBreakdown).filter((n) => Number(n) > 0).length;

      tx.set(snapshotRef, {
        campaignYear,
        totalDeeds,
        communitiesIlluminated,
        statesParticipating,
        stateBreakdown,
        categoryBreakdown,
        countsByLocality,
        recentDeeds: dedupedRecent,
        updatedAt: new Date().toISOString(),
      });
    });
  }
);
