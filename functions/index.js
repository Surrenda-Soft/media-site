import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { onDocumentCreated, onDocumentDeleted, onDocumentUpdated } from 'firebase-functions/v2/firestore';
import { containsProfanity } from './profanityFilter.js';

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

function resolveCreatedAt(val) {
  if (typeof val === 'string' && val) return val;
  if (val && typeof val.toDate === 'function') return val.toDate().toISOString();
  return new Date().toISOString();
}

function buildSnapshotFields(existing, countsByLocality, stateBreakdown, categoryBreakdown, recentDeeds, campaignYear) {
  const totalDeeds = Object.values(countsByLocality).reduce((sum, n) => sum + Number(n || 0), 0);
  const communitiesIlluminated = Object.values(countsByLocality).filter((n) => Number(n) > 0).length;
  const statesParticipating = Object.values(stateBreakdown).filter((n) => Number(n) > 0).length;

  return {
    ...existing,
    campaignYear,
    totalDeeds,
    communitiesIlluminated,
    statesParticipating,
    stateBreakdown,
    categoryBreakdown,
    countsByLocality,
    recentDeeds,
    updatedAt: new Date().toISOString(),
  };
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

    if (deed.description && containsProfanity(deed.description)) {
      await snap.ref.update({ moderationStatus: 'hidden' });
      return;
    }

    const campaignYear = Number(deed.campaignYear) || 2026;
    const localityId = String(deed.localityId || '');
    const postcode = String(deed.postcode || '');
    const state = String(deed.state || '');
    const category = String(deed.category || 'Other good deed');
    const createdAt = resolveCreatedAt(deed.createdAt);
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

      tx.set(
        snapshotRef,
        buildSnapshotFields(existing, countsByLocality, stateBreakdown, categoryBreakdown, dedupedRecent, campaignYear)
      );
    });
  }
);

export const onGoodDeedUpdated = onDocumentUpdated(
  {
    document: 'goodDeeds/{deedId}',
    region: 'australia-southeast1',
  },
  async (event) => {
    const before = event.data?.before?.data();
    const after = event.data?.after?.data();
    if (!before || !after) return;

    const wasVisible = before.moderationStatus !== 'hidden';
    const isVisible = after.moderationStatus !== 'hidden';

    if (wasVisible === isVisible && before.moderationStatus === after.moderationStatus) {
      return;
    }

    const deedId = event.params.deedId;
    const campaignYear = Number(after.campaignYear) || 2026;
    const localityId = String(after.localityId || '');
    const postcode = String(after.postcode || '');
    const state = String(after.state || '');
    const category = String(after.category || 'Other good deed');
    const createdAt = resolveCreatedAt(after.createdAt);
    const suburb = suburbFromLocalityId(localityId, postcode);
    const snapshotRef = db.doc(`publicSnapshots/map-${campaignYear}`);

    await db.runTransaction(async (tx) => {
      const existingDoc = await tx.get(snapshotRef);
      const existing = existingDoc.exists ? existingDoc.data() : {};

      const countsByLocality = { ...(existing.countsByLocality || {}) };
      const stateBreakdown = { ...(existing.stateBreakdown || {}) };
      const categoryBreakdown = { ...(existing.categoryBreakdown || {}) };
      let recentDeeds = Array.isArray(existing.recentDeeds) ? [...existing.recentDeeds] : [];

      if (!wasVisible && isVisible) {
        if (localityId) {
          countsByLocality[localityId] = Number(countsByLocality[localityId] || 0) + 1;
        }
        if (state) {
          stateBreakdown[state] = Number(stateBreakdown[state] || 0) + 1;
        }
        categoryBreakdown[category] = Number(categoryBreakdown[category] || 0) + 1;

        const feedItem = { id: deedId, localityId, suburb, state, postcode, category, createdAt };
        recentDeeds = [feedItem, ...recentDeeds.filter((item) => item && item.id !== deedId)].slice(0, 25);
      } else if (wasVisible && !isVisible) {
        if (localityId) {
          const nextCount = Math.max(0, Number(countsByLocality[localityId] || 0) - 1);
          if (nextCount === 0) {
            delete countsByLocality[localityId];
          } else {
            countsByLocality[localityId] = nextCount;
          }
        }
        if (state) {
          stateBreakdown[state] = Math.max(0, Number(stateBreakdown[state] || 0) - 1);
        }
        categoryBreakdown[category] = Math.max(0, Number(categoryBreakdown[category] || 0) - 1);
        recentDeeds = recentDeeds.filter((item) => item && item.id !== deedId);
      } else if (isVisible && after.moderationStatus === 'approved') {
        const existsInFeed = recentDeeds.some((item) => item && item.id === deedId);
        if (!existsInFeed) {
          const feedItem = { id: deedId, localityId, suburb, state, postcode, category, createdAt };
          recentDeeds = [feedItem, ...recentDeeds].slice(0, 25);
        }
      }

      tx.set(
        snapshotRef,
        buildSnapshotFields(existing, countsByLocality, stateBreakdown, categoryBreakdown, recentDeeds, campaignYear)
      );
    });
  }
);

export const onGoodDeedDeleted = onDocumentDeleted(
  {
    document: 'goodDeeds/{deedId}',
    region: 'australia-southeast1',
  },
  async (event) => {
    const deed = event.data?.data();
    if (!deed || deed.moderationStatus === 'hidden') return;

    const deedId = event.params.deedId;
    const campaignYear = Number(deed.campaignYear) || 2026;
    const localityId = String(deed.localityId || '');
    const state = String(deed.state || '');
    const category = String(deed.category || 'Other good deed');
    const snapshotRef = db.doc(`publicSnapshots/map-${campaignYear}`);

    await db.runTransaction(async (tx) => {
      const existingDoc = await tx.get(snapshotRef);
      if (!existingDoc.exists) return;

      const existing = existingDoc.data() || {};
      const countsByLocality = { ...(existing.countsByLocality || {}) };
      const stateBreakdown = { ...(existing.stateBreakdown || {}) };
      const categoryBreakdown = { ...(existing.categoryBreakdown || {}) };
      const existingRecent = Array.isArray(existing.recentDeeds) ? existing.recentDeeds : [];

      if (localityId) {
        const nextCount = Math.max(0, Number(countsByLocality[localityId] || 0) - 1);
        if (nextCount === 0) {
          delete countsByLocality[localityId];
        } else {
          countsByLocality[localityId] = nextCount;
        }
      }
      if (state) {
        stateBreakdown[state] = Math.max(0, Number(stateBreakdown[state] || 0) - 1);
      }
      categoryBreakdown[category] = Math.max(0, Number(categoryBreakdown[category] || 0) - 1);

      const recentDeeds = existingRecent.filter((item) => item && item.id !== deedId);

      tx.set(
        snapshotRef,
        buildSnapshotFields(existing, countsByLocality, stateBreakdown, categoryBreakdown, recentDeeds, campaignYear)
      );
    });
  }
);
