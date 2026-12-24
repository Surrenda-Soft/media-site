import crypto from 'node:crypto';
import { getApp, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import { onDocumentCreated, onDocumentDeleted, onDocumentUpdated } from 'firebase-functions/v2/firestore';
import { onRequest } from 'firebase-functions/v2/https';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import {
  DEFAULT_DRIVE_FOLDER_ID,
  DEFAULT_DRIVE_FOLDER_NAME,
  syncDriveSlideshowImages,
} from './driveSlideshowSync.js';
import { escapeHtml, getAdminAreaUrl, sendEnquiryEmails } from './enquiryMailer.js';
import {
  buildSnapshotFields,
  cloneCategoriesByLocality,
  decrementLocalityCategory,
  incrementLocalityCategory,
} from './mapSnapshotHelpers.js';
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
      const categoriesByLocality = cloneCategoriesByLocality(existing.categoriesByLocality);
      const stateBreakdown = { ...(existing.stateBreakdown || {}) };
      const categoryBreakdown = { ...(existing.categoryBreakdown || {}) };
      const existingRecent = Array.isArray(existing.recentDeeds) ? existing.recentDeeds : [];

      if (localityId) {
        countsByLocality[localityId] = Number(countsByLocality[localityId] || 0) + 1;
        incrementLocalityCategory(categoriesByLocality, localityId, category);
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
        buildSnapshotFields(
          existing,
          countsByLocality,
          stateBreakdown,
          categoryBreakdown,
          dedupedRecent,
          campaignYear,
          categoriesByLocality
        )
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
      const categoriesByLocality = cloneCategoriesByLocality(existing.categoriesByLocality);
      const stateBreakdown = { ...(existing.stateBreakdown || {}) };
      const categoryBreakdown = { ...(existing.categoryBreakdown || {}) };
      let recentDeeds = Array.isArray(existing.recentDeeds) ? [...existing.recentDeeds] : [];

      if (!wasVisible && isVisible) {
        if (localityId) {
          countsByLocality[localityId] = Number(countsByLocality[localityId] || 0) + 1;
          incrementLocalityCategory(categoriesByLocality, localityId, category);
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
          decrementLocalityCategory(categoriesByLocality, localityId, category);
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
        buildSnapshotFields(
          existing,
          countsByLocality,
          stateBreakdown,
          categoryBreakdown,
          recentDeeds,
          campaignYear,
          categoriesByLocality
        )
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
      const categoriesByLocality = cloneCategoriesByLocality(existing.categoriesByLocality);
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
        decrementLocalityCategory(categoriesByLocality, localityId, category);
      }
      if (state) {
        stateBreakdown[state] = Math.max(0, Number(stateBreakdown[state] || 0) - 1);
      }
      categoryBreakdown[category] = Math.max(0, Number(categoryBreakdown[category] || 0) - 1);

      const recentDeeds = existingRecent.filter((item) => item && item.id !== deedId);

      tx.set(
        snapshotRef,
        buildSnapshotFields(
          existing,
          countsByLocality,
          stateBreakdown,
          categoryBreakdown,
          recentDeeds,
          campaignYear,
          categoriesByLocality
        )
      );
    });
  }
);

export const onContactEnquiryCreated = onDocumentCreated(
  {
    document: 'contactEnquiries/{enquiryId}',
    region: 'australia-southeast1',
  },
  async (event) => {
    const snap = event.data;
    if (!snap) return;

    const enquiry = snap.data();
    if (!enquiry) return;

    const textToCheck = [
      enquiry.fullName,
      enquiry.organisation,
      enquiry.position,
      enquiry.message,
      enquiry.statementText,
      enquiry.orgCategory,
    ];
    if (textToCheck.some((val) => typeof val === 'string' && containsProfanity(val))) {
      return;
    }

    const enquiryId = event.params.enquiryId;
    const category = String(enquiry.category || '');
    const isOrg = category === 'Supporting organisation';
    const isLeader =
      category === 'Statement of Support' || category === 'Faith and community leader participation';

    const siteUrl = String(process.env.SITE_URL || 'https://gooddeed.day').replace(/\/+$/, '');
    let approveUrl = null;

    if (isOrg || isLeader) {
      const draftsRef = db.doc('campaignSettings/admin-drafts');
      const publicRef = db.doc('publicSnapshots/site-content');

      let createdDraft = null;

      await db.runTransaction(async (tx) => {
        const draftsDoc = await tx.get(draftsRef);
        let base = draftsDoc.exists ? draftsDoc.data() || {} : null;

        if (!base) {
          const publicDoc = await tx.get(publicRef);
          base = publicDoc.exists ? publicDoc.data() || {} : {};
        }

        const statements = Array.isArray(base.statements) ? [...base.statements] : [];
        const organisations = Array.isArray(base.organisations) ? [...base.organisations] : [];

        if (isOrg) {
          const id = `org-sub-${enquiryId}`;
          if (organisations.some((o) => o && o.id === id)) return;
          const name = String(enquiry.organisation || enquiry.fullName || 'Supporting Organisation').trim();
          const orgCategory = String(enquiry.orgCategory || 'Community Organisation').trim();
          const website = enquiry.websiteUrl ? String(enquiry.websiteUrl).trim() : '';
          const logoUrl = enquiry.logoUrl ? String(enquiry.logoUrl).trim() : '';
          organisations.push({
            id,
            name,
            category: orgCategory || 'Community Organisation',
            ...(website ? { website } : {}),
            ...(logoUrl ? { logoUrl } : {}),
            status: 'draft',
            displayOrder: organisations.length + 1,
          });
          createdDraft = { draftType: 'org', draftId: id, summary: `Supporting Organisation: ${name}` };
        } else {
          const id = `stmt-sub-${enquiryId}`;
          if (statements.some((s) => s && s.id === id)) return;
          const fullName = String(enquiry.fullName || 'Community Leader').trim();
          const position = String(enquiry.position || 'Community Leader').trim();
          const organisation = String(enquiry.organisation || 'Australia').trim();
          const statement = String(enquiry.statementText || enquiry.message || '').trim();
          const photoUrl = enquiry.photoUrl ? String(enquiry.photoUrl).trim() : '';
          if (!statement) return;
          statements.push({
            id,
            fullName,
            position: position || 'Community Leader',
            organisation: organisation || 'Australia',
            statement,
            ...(photoUrl ? { photoUrl } : {}),
            status: 'draft',
            displayOrder: statements.length + 1,
          });
          createdDraft = { draftType: 'statement', draftId: id, summary: `Leader Statement: ${fullName}` };
        }

        tx.set(draftsRef, {
          ...base,
          statements,
          organisations,
          updatedAt: new Date().toISOString(),
        });
      });

      if (createdDraft) {
        const rawToken = crypto.randomBytes(32).toString('hex');
        const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
        const nowMs = Date.now();
        await db.doc(`systemMeta/approval-tokens-${tokenHash}`).set({
          ...createdDraft,
          enquiryId,
          createdAt: new Date(nowMs).toISOString(),
          expiresAt: new Date(nowMs + 14 * 24 * 60 * 60 * 1000).toISOString(),
          usedAt: null,
        });
        approveUrl = `${siteUrl}/api/approve-submission?token=${encodeURIComponent(rawToken)}`;
      }
    }

    await sendEnquiryEmails({
      enquiry,
      enquiryId,
      approveUrl,
      env: process.env,
    });
  }
);

function renderApprovalHtml(title, bodyHtml) {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="robots" content="noindex, nofollow" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(title)} — Good Deed Day</title>
  </head>
  <body style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#faf8f2;color:#073e48;margin:0;padding:32px 16px;">
    <main style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e5e7eb;border-radius:16px;padding:32px;">
      <h1 style="margin-top:0;font-size:24px;">${escapeHtml(title)}</h1>
      ${bodyHtml}
    </main>
  </body>
</html>`;
}

export const approveSubmission = onRequest({ region: 'australia-southeast1' }, async (req, res) => {
  res.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
  const rawToken = String(req.method === 'POST' ? req.body?.token ?? req.query?.token ?? '' : req.query?.token ?? '').trim();
  if (!rawToken || !/^[a-f0-9]{64}$/i.test(rawToken)) {
    res.status(400).send(renderApprovalHtml('Invalid Approval Link', '<p>This approval link is missing or malformed.</p>'));
    return;
  }

  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  const tokenRef = db.doc(`systemMeta/approval-tokens-${tokenHash}`);
  const siteUrl = String(process.env.SITE_URL || 'https://gooddeed.day').replace(/\/+$/, '');
  const adminSupportersUrl = getAdminAreaUrl(siteUrl, 'Supporting organisation');

  if (req.method === 'GET') {
    const tokenSnap = await tokenRef.get();
    if (!tokenSnap.exists) {
      res.status(404).send(renderApprovalHtml('Approval Link Not Found', '<p>This approval link was not found.</p>'));
      return;
    }
    const data = tokenSnap.data() || {};
    if (data.usedAt) {
      res.status(410).send(
        renderApprovalHtml(
          'Already Approved',
          `<p>This submission (${escapeHtml(data.summary || '')}) has already been approved and published.</p><p><a href="${escapeHtml(
            adminSupportersUrl
          )}">Open Admin Console</a></p>`
        )
      );
      return;
    }
    if (data.expiresAt && Date.now() > Date.parse(String(data.expiresAt))) {
      res.status(410).send(
        renderApprovalHtml(
          'Approval Link Expired',
          `<p>This approval link has expired. You can still publish this item in <a href="${escapeHtml(
            adminSupportersUrl
          )}">Admin Console</a>.</p>`
        )
      );
      return;
    }

    res.status(200).send(
      renderApprovalHtml(
        'Confirm Approve & Publish',
        `<p>You are about to publish:</p><p style="padding:12px 16px;background:#faf8f2;border-radius:8px;"><strong>${escapeHtml(
          data.summary || 'Supporter submission'
        )}</strong></p><form method="POST" action="/api/approve-submission" style="margin-top:20px;"><input type="hidden" name="token" value="${escapeHtml(
          rawToken
        )}" /><button type="submit" style="padding:12px 22px;background:#f5ae13;color:#073e48;font-weight:700;border:none;border-radius:8px;cursor:pointer;font-size:15px;">Confirm Approve &amp; Publish</button></form><p style="margin-top:16px;font-size:14px;">Need edits instead? <a href="${escapeHtml(
          adminSupportersUrl
        )}">Open Admin Console</a></p>`
      )
    );
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).send(renderApprovalHtml('Method Not Allowed', '<p>Use GET or POST.</p>'));
    return;
  }

  try {
    const result = await db.runTransaction(async (tx) => {
      const tokenSnap = await tx.get(tokenRef);
      if (!tokenSnap.exists) return { status: 404, title: 'Approval Link Not Found', msg: 'This approval link was not found.' };

      const tokenData = tokenSnap.data() || {};
      if (tokenData.usedAt) {
        return { status: 410, title: 'Already Approved', msg: 'This submission has already been approved and published.' };
      }
      if (tokenData.expiresAt && Date.now() > Date.parse(String(tokenData.expiresAt))) {
        return { status: 410, title: 'Approval Link Expired', msg: 'This approval link has expired.' };
      }

      const draftsRef = db.doc('campaignSettings/admin-drafts');
      const publicRef = db.doc('publicSnapshots/site-content');
      const [draftsDoc, publicDoc] = await Promise.all([tx.get(draftsRef), tx.get(publicRef)]);

      const drafts = draftsDoc.exists ? draftsDoc.data() || {} : publicDoc.exists ? publicDoc.data() || {} : {};
      const statements = Array.isArray(drafts.statements) ? [...drafts.statements] : [];
      const organisations = Array.isArray(drafts.organisations) ? [...drafts.organisations] : [];
      const mediaReleases = Array.isArray(drafts.mediaReleases) ? drafts.mediaReleases : [];
      const mediaCoverage = Array.isArray(drafts.mediaCoverage) ? drafts.mediaCoverage : [];
      const resources = Array.isArray(drafts.resources) ? drafts.resources : [];

      let found = false;
      if (tokenData.draftType === 'org') {
        for (let i = 0; i < organisations.length; i++) {
          if (organisations[i] && organisations[i].id === tokenData.draftId) {
            organisations[i] = { ...organisations[i], status: 'published' };
            found = true;
          }
        }
      } else if (tokenData.draftType === 'statement') {
        for (let i = 0; i < statements.length; i++) {
          if (statements[i] && statements[i].id === tokenData.draftId) {
            statements[i] = { ...statements[i], status: 'published' };
            found = true;
          }
        }
      }

      if (!found) {
        return {
          status: 404,
          title: 'Draft Not Found',
          msg: 'The draft submission could not be found (it may have been deleted in Admin).',
        };
      }

      const nowIso = new Date().toISOString();
      tx.set(draftsRef, {
        ...drafts,
        statements,
        organisations,
        mediaReleases,
        mediaCoverage,
        resources,
        updatedAt: nowIso,
      });
      tx.set(publicRef, {
        ...(drafts.settings ? { settings: drafts.settings } : {}),
        statements: statements.filter((s) => s && s.status === 'published'),
        organisations: organisations.filter((o) => o && o.status === 'published'),
        mediaReleases: mediaReleases.filter((r) => r && r.status === 'published'),
        mediaCoverage: mediaCoverage.filter((c) => c && c.status === 'published'),
        resources: resources.filter((r) => r && r.status === 'published'),
        updatedAt: nowIso,
      });
      tx.update(tokenRef, { usedAt: nowIso });

      return { status: 200, summary: tokenData.summary || 'Submission' };
    });

    if (result.status !== 200) {
      res.status(result.status).send(renderApprovalHtml(result.title, `<p>${escapeHtml(result.msg)}</p>`));
      return;
    }

    res.status(200).send(
      renderApprovalHtml(
        'Approved & Published',
        `<p><strong>${escapeHtml(
          result.summary
        )}</strong> is now published on the live Good Deed Day website.</p><p style="margin-top:20px;"><a href="${escapeHtml(
          siteUrl
        )}" style="display:inline-block;padding:10px 18px;background:#073e48;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:600;">View Live Site</a> <a href="${escapeHtml(
          adminSupportersUrl
        )}" style="margin-left:12px;color:#073e48;font-weight:600;">Open Admin Console</a></p>`
      )
    );
  } catch (err) {
    console.error('Failed to approve submission:', err);
    res.status(500).send(renderApprovalHtml('Approval Failed', '<p>An unexpected error occurred while publishing.</p>'));
  }
});

const SLIDESHOW_SERVICE_ACCOUNT =
  process.env.GCLOUD_PROJECT === 'good-deed-day-au'
    ? 'gdd-automation@good-deed-day-au.iam.gserviceaccount.com'
    : undefined;

async function getGoogleDriveAccessToken() {
  try {
    const res = await fetch(
      'http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token?scopes=https://www.googleapis.com/auth/drive.readonly',
      { headers: { 'Metadata-Flavor': 'Google' } }
    );
    if (res.ok) {
      const data = await res.json();
      if (data?.access_token) return data.access_token;
    }
  } catch {
    // Fall through to app credential
  }
  const cred = getApp().options.credential;
  if (cred && typeof cred.getAccessToken === 'function') {
    const token = await cred.getAccessToken();
    if (token?.access_token) return token.access_token;
  }
  throw new Error('Unable to acquire Google Drive access token from runtime service account.');
}

async function runDriveSlideshowSync(overrides = {}) {
  const publicRef = db.doc('publicSnapshots/site-content');
  const draftsRef = db.doc('campaignSettings/admin-drafts');
  const [publicSnap, draftsSnap] = await Promise.all([publicRef.get(), draftsRef.get()]);
  const publicData = publicSnap.exists ? publicSnap.data() || {} : {};
  const draftsData = draftsSnap.exists ? draftsSnap.data() || {} : {};
  const currentSettings = { ...(publicData.settings || {}), ...(draftsData.settings || {}) };

  const folderId = String(
    overrides.folderId ?? currentSettings.homeSlideshowDriveFolderId ?? DEFAULT_DRIVE_FOLDER_ID
  ).trim();
  const folderName = String(
    overrides.folderName ?? currentSettings.homeSlideshowDriveFolderName ?? DEFAULT_DRIVE_FOLDER_NAME
  ).trim();
  const existingSlides = Array.isArray(currentSettings.homeSlideshowImages)
    ? currentSettings.homeSlideshowImages
    : [];

  const accessToken = await getGoogleDriveAccessToken();
  const bucket = getStorage().bucket();

  const result = await syncDriveSlideshowImages({
    accessToken,
    folderId,
    folderName,
    existingSlides,
    uploadImage: async ({ file, buffer, mimeType }) => {
      const safeName = String(file.name || 'slide')
        .toLowerCase()
        .replace(/[^a-z0-9._-]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'slide';
      const objectPath = `cms/slideshow/${file.id}-${safeName}`;
      const downloadToken = crypto.randomUUID();
      await bucket.file(objectPath).save(buffer, {
        contentType: mimeType,
        metadata: {
          cacheControl: 'public, max-age=86400',
          metadata: { firebaseStorageDownloadTokens: downloadToken },
        },
      });
      const url = `https://firebasestorage.googleapis.com/v0/b/${encodeURIComponent(bucket.name)}/o/${encodeURIComponent(objectPath)}?alt=media&token=${encodeURIComponent(downloadToken)}`;
      return { url };
    },
    deleteImage: async (slide) => {
      try {
        const match = String(slide?.url || '').match(/\/o\/([^?]+)/);
        if (match?.[1]) {
          await bucket.file(decodeURIComponent(match[1])).delete({ ignoreNotFound: true });
        }
      } catch (err) {
        console.warn('Failed to delete old slideshow object:', err?.message || err);
      }
    },
  });

  const hasOrderChange =
    result.slides.length !== existingSlides.length ||
    result.slides.some((s, i) => existingSlides[i]?.id !== s.id || existingSlides[i]?.url !== s.url);
  const changed = result.addedCount > 0 || result.deletedCount > 0 || hasOrderChange;

  if (!overrides.skipWriteIfUnchanged || changed) {
    const nextSettings = {
      ...currentSettings,
      homeSlideshowDriveFolderId: result.folderId,
      homeSlideshowDriveFolderName: folderName,
      homeSlideshowImages: result.slides,
      homeSlideshowSyncedAt: result.syncedAt,
    };

    await Promise.all([
      publicRef.set({ ...publicData, settings: nextSettings, updatedAt: result.syncedAt }, { merge: true }),
      draftsRef.set({ ...draftsData, settings: nextSettings, updatedAt: result.syncedAt }, { merge: true }),
    ]);
  }

  return result;
}

export const syncDriveSlideshowScheduled = onSchedule(
  {
    schedule: 'every 60 minutes',
    region: 'australia-southeast1',
    ...(SLIDESHOW_SERVICE_ACCOUNT ? { serviceAccount: SLIDESHOW_SERVICE_ACCOUNT } : {}),
  },
  async () => {
    try {
      const result = await runDriveSlideshowSync({ skipWriteIfUnchanged: true });
      console.log(
        `Slideshow sync complete: ${result.slides.length} slides (added=${result.addedCount}, kept=${result.keptCount}, deleted=${result.deletedCount})`
      );
    } catch (err) {
      console.error('Scheduled slideshow sync failed:', err);
    }
  }
);

export const syncDriveSlideshowNow = onRequest(
  {
    region: 'australia-southeast1',
    cors: true,
    ...(SLIDESHOW_SERVICE_ACCOUNT ? { serviceAccount: SLIDESHOW_SERVICE_ACCOUNT } : {}),
  },
  async (req, res) => {
    if (req.method !== 'POST') {
      res.status(405).json({ ok: false, error: 'Method not allowed' });
      return;
    }

    const authHeader = String(req.headers.authorization || '');
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    if (!match?.[1]) {
      res.status(401).json({ ok: false, error: 'Missing Authorization Bearer token' });
      return;
    }

    try {
      const decoded = await getAuth().verifyIdToken(match[1]);
      if (decoded.admin !== true && decoded.editor !== true) {
        res.status(403).json({ ok: false, error: 'Admin or editor role required' });
        return;
      }

      const body = typeof req.body === 'object' && req.body ? req.body : {};
      const result = await runDriveSlideshowSync({
        folderId: body.folderId,
        folderName: body.folderName,
      });

      res.status(200).json({
        ok: true,
        folderId: result.folderId,
        count: result.slides.length,
        addedCount: result.addedCount,
        keptCount: result.keptCount,
        deletedCount: result.deletedCount,
        syncedAt: result.syncedAt,
        slides: result.slides,
      });
    } catch (err) {
      console.error('Manual slideshow sync failed:', err);
      res.status(500).json({ ok: false, error: err?.message || 'Slideshow sync failed' });
    }
  }
);
