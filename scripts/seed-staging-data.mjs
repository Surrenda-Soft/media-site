import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseServiceAccountJson } from './service-account.mjs';

/**
 * Prod-Safe Staging Seed Script (zero external npm dependencies).
 *
 * Usage:
 *   GOOGLE_APPLICATION_CREDENTIALS=service-account-staging.json node scripts/seed-staging-data.mjs [--dry-run]
 *
 * Refuses to run against production (`good-deed-day-au`) or any project ID
 * that does not clearly identify a non-production environment.
 */

const PROD_PROJECT_ID = 'good-deed-day-au';

export function assertStagingProjectId(projectId, allowCustomProject = false) {
  const clean = String(projectId || '').trim();
  if (!clean) {
    throw new Error('Missing Firebase project_id in service account credentials.');
  }
  if (clean === PROD_PROJECT_ID) {
    throw new Error(`SAFETY ABORT: Refusing to seed production project "${PROD_PROJECT_ID}".`);
  }
  if (!allowCustomProject && !/(staging|dev|test|sandbox)/i.test(clean)) {
    throw new Error(
      `SAFETY ABORT: Project "${clean}" does not look like a staging/dev/test project. Pass --allow-project to override (still never prod).`
    );
  }
}

function loadServiceAccount() {
  if (process.env.FIREBASE_STAGING_SERVICE_ACCOUNT_JSON) {
    return parseServiceAccountJson(process.env.FIREBASE_STAGING_SERVICE_ACCOUNT_JSON);
  }
  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    return parseServiceAccountJson(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
  }
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    return parseServiceAccountJson(fs.readFileSync(process.env.GOOGLE_APPLICATION_CREDENTIALS, 'utf8'));
  }
  throw new Error('Missing GOOGLE_APPLICATION_CREDENTIALS or FIREBASE_STAGING_SERVICE_ACCOUNT_JSON');
}

function base64Url(input) {
  return Buffer.from(input).toString('base64url');
}

async function getAccessToken(sa) {
  const now = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const payload = base64Url(
    JSON.stringify({
      iss: sa.client_email,
      scope: 'https://www.googleapis.com/auth/datastore',
      aud: 'https://oauth2.googleapis.com/token',
      iat: now,
      exp: now + 3600,
    })
  );
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(`${header}.${payload}`);
  const signature = signer.sign(sa.private_key, 'base64url');
  const assertion = `${header}.${payload}.${signature}`;

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  });
  if (!res.ok) {
    throw new Error(`OAuth token exchange failed (${res.status}): ${await res.text()}`);
  }
  const data = await res.json();
  return data.access_token;
}

function encodeValue(value) {
  if (value === null || value === undefined) return { nullValue: null };
  if (typeof value === 'boolean') return { booleanValue: value };
  if (typeof value === 'number') {
    return Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
  }
  if (typeof value === 'string') return { stringValue: value };
  if (Array.isArray(value)) return { arrayValue: { values: value.map(encodeValue) } };
  if (typeof value === 'object') {
    const fields = {};
    for (const [k, v] of Object.entries(value)) {
      if (v !== undefined) fields[k] = encodeValue(v);
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(value) };
}

function toFields(obj) {
  const fields = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) fields[k] = encodeValue(v);
  }
  return { fields };
}

async function patchDoc(projectId, token, docPath, data) {
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/${docPath}`;
  const res = await fetch(url, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(toFields(data)),
  });
  if (!res.ok) {
    throw new Error(`PATCH ${docPath} failed (${res.status}): ${await res.text()}`);
  }
}

export function buildStagingSeedPayload(nowIso = new Date().toISOString()) {
  const goodDeeds = [
    { id: 'staging-deed-nsw', campaignYear: 2026, createdAt: nowIso, postcode: '2026', localityId: 'nsw-2026-bondi', suburb: 'Bondi', state: 'NSW', category: 'Kindness', description: 'Checked in on an elderly neighbour.', status: 'recorded', moderationStatus: 'approved' },
    { id: 'staging-deed-vic', campaignYear: 2026, createdAt: nowIso, postcode: '3000', localityId: 'vic-3000-melbourne', suburb: 'Melbourne', state: 'VIC', category: 'Community service', description: 'Volunteered at local food bank.', status: 'recorded', moderationStatus: 'approved' },
    { id: 'staging-deed-qld', campaignYear: 2026, createdAt: nowIso, postcode: '4000', localityId: 'qld-4000-brisbane', suburb: 'Brisbane', state: 'QLD', category: 'Generosity', description: 'Donated winter blankets.', status: 'recorded', moderationStatus: 'approved' },
    { id: 'staging-deed-wa', campaignYear: 2026, createdAt: nowIso, postcode: '6000', localityId: 'wa-6000-perth', suburb: 'Perth', state: 'WA', category: 'Compassion', description: 'Delivered meals to a family.', status: 'recorded', moderationStatus: 'approved' },
    { id: 'staging-deed-sa', campaignYear: 2026, createdAt: nowIso, postcode: '5000', localityId: 'sa-5000-adelaide', suburb: 'Adelaide', state: 'SA', category: 'Helping someone', description: 'Helped a commuter with luggage.', status: 'recorded', moderationStatus: 'approved' },
    { id: 'staging-deed-tas', campaignYear: 2026, createdAt: nowIso, postcode: '7000', localityId: 'tas-7000-hobart', suburb: 'Hobart', state: 'TAS', category: 'A kind word or encouragement', description: 'Wrote thank-you notes to local nurses.', status: 'recorded', moderationStatus: 'approved' },
    { id: 'staging-deed-act', campaignYear: 2026, createdAt: nowIso, postcode: '2600', localityId: 'act-2600-canberra', suburb: 'Canberra', state: 'ACT', category: 'Kindness', description: 'Organised a workplace morning tea.', status: 'recorded', moderationStatus: 'approved' },
    { id: 'staging-deed-nt', campaignYear: 2026, createdAt: nowIso, postcode: '0800', localityId: 'nt-0800-darwin', suburb: 'Darwin', state: 'NT', category: 'Community service', description: 'Cleaned up the local park.', status: 'recorded', moderationStatus: 'approved' },
  ];

  const countsByLocality = {};
  const stateBreakdown = {};
  for (const d of goodDeeds) {
    countsByLocality[d.localityId] = (countsByLocality[d.localityId] ?? 0) + 1;
    stateBreakdown[d.state] = (stateBreakdown[d.state] ?? 0) + 1;
  }

  const mapSnapshot = {
    campaignYear: 2026,
    totalDeeds: goodDeeds.length,
    communitiesIlluminated: Object.keys(countsByLocality).length,
    statesParticipating: Object.keys(stateBreakdown).length,
    stateBreakdown,
    countsByLocality,
    recentDeeds: goodDeeds.map(({ id, localityId, suburb, state, postcode, category, createdAt }) => ({
      id,
      localityId,
      suburb,
      state,
      postcode,
      category,
      createdAt,
    })),
    updatedAt: nowIso,
  };

  const settings = {
    campaignYear: 2026,
    campaignDateLabel: '14 December',
    launchDateLabel: 'Monday, 14 December 2026',
    launchTimeLabel: '8 am',
    launchLocationLabel: 'Bondi Beach, Sydney',
    launchIsProvisional: true,
    showUnderConstructionBanner: true,
    showStoryVideo: false,
    storyVideoUrl: '',
    showSocialSection: false,
    socialLinks: { facebook: '', instagram: '', linkedin: '', youtube: '' },
    initiatingAttribution: 'Good Deed Day Australia Initiative (Staging QA)',
  };

  const statements = [
    {
      id: 'staging-stmt-1',
      fullName: 'Dr. Sarah Mitchell',
      position: 'Community Alliance Chair',
      organisation: 'Australian Interfaith Network',
      statement: 'Good Deed Day invites every Australian to choose light, compassion, and practical kindness.',
      status: 'published',
      displayOrder: 1,
    },
    {
      id: 'staging-stmt-draft',
      fullName: 'Alex Rivera (Draft QA)',
      position: 'Regional Coordinator',
      organisation: 'NSW Volunteers',
      statement: 'Draft endorsement queued for staging QA testing.',
      status: 'draft',
      displayOrder: 2,
    },
  ];

  const organisations = [
    {
      id: 'staging-org-1',
      name: 'Kindness Australia Foundation',
      category: 'Community Organisation',
      website: 'https://example.org.au',
      status: 'published',
      displayOrder: 1,
    },
    {
      id: 'staging-org-draft',
      name: 'Draft Partner Org (QA)',
      category: 'School Network',
      status: 'draft',
      displayOrder: 2,
    },
  ];

  const mediaReleases = [
    {
      id: 'staging-mr-1',
      title: 'Staging QA: National Good Deed Day Launch Briefing',
      slug: 'staging-qa-national-launch-briefing',
      summary: 'Sample published media release for staging QA verification.',
      fullContent: 'Full staging QA media release content for testing /media rendering and admin editing.',
      publishedAt: '2026-12-01',
      status: 'published',
    },
  ];

  const mediaCoverage = [
    {
      id: 'staging-cov-1',
      title: 'Staging QA: Community Leaders Back 14 December Initiative',
      organisation: 'ABC Local Radio',
      publishedAt: '2026-12-02',
      mediaType: 'Radio',
      externalUrl: 'https://www.abc.net.au/news',
      status: 'published',
    },
  ];

  const resources = [
    {
      id: 'staging-res-1',
      title: 'Staging QA: Official Horizontal Logo (PNG)',
      category: 'Official Logos',
      description: 'Approved horizontal full-colour transparent logo for staging QA.',
      fileFormat: 'PNG',
      downloadUrl: '/assets/logos/GoodDeedLogo-Transparent-Horizontal.png',
      downloadFilename: 'GoodDeedLogo-Transparent-Horizontal.png',
      status: 'published',
    },
  ];

  const adminDrafts = { settings, statements, organisations, mediaReleases, mediaCoverage, resources, updatedAt: nowIso };
  const publicSiteContent = {
    settings,
    statements: statements.filter((s) => s.status === 'published'),
    organisations: organisations.filter((o) => o.status === 'published'),
    mediaReleases: mediaReleases.filter((r) => r.status === 'published'),
    mediaCoverage: mediaCoverage.filter((c) => c.status === 'published'),
    resources: resources.filter((r) => r.status === 'published'),
    updatedAt: nowIso,
  };

  const enquiries = [
    {
      id: 'staging-enq-1',
      createdAt: nowIso,
      fullName: 'Jordan Taylor',
      organisation: 'Sydney Community Hub',
      position: 'Director',
      email: 'jordan@example.org.au',
      category: 'Statement of Support',
      message: 'We would love to contribute a statement of support for Good Deed Day.',
      statementText: 'Together, our neighbourhoods can turn 14 December into a day of lasting kindness.',
      websiteUrl: 'https://example.org.au',
      consentAccepted: true,
    },
    {
      id: 'staging-enq-2',
      createdAt: nowIso,
      fullName: 'Samira Patel',
      organisation: 'Melbourne Civic Press',
      email: 'samira@example.com.au',
      category: 'Media enquiry',
      message: 'Requesting interview availability for the Bondi launch.',
      consentAccepted: true,
    },
  ];

  return { goodDeeds, mapSnapshot, adminDrafts, publicSiteContent, enquiries };
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const allowCustom = args.includes('--allow-project');

  const sa = loadServiceAccount();
  const projectId = sa.project_id;
  assertStagingProjectId(projectId, allowCustom);

  const payload = buildStagingSeedPayload();
  if (dryRun) {
    console.log(`[dry-run] Would seed staging project "${projectId}" with ${payload.goodDeeds.length} deeds, ${payload.enquiries.length} enquiries, and CMS snapshots.`);
    return;
  }

  const token = await getAccessToken(sa);
  for (const deed of payload.goodDeeds) {
    const { id, suburb: _suburb, ...docData } = deed;
    await patchDoc(projectId, token, `goodDeeds/${id}`, docData);
  }
  for (const enq of payload.enquiries) {
    const { id, ...docData } = enq;
    await patchDoc(projectId, token, `contactEnquiries/${id}`, docData);
  }
  await patchDoc(projectId, token, 'publicSnapshots/map-2026', payload.mapSnapshot);
  await patchDoc(projectId, token, 'publicSnapshots/site-content', payload.publicSiteContent);
  await patchDoc(projectId, token, 'campaignSettings/admin-drafts', payload.adminDrafts);

  console.log(`Seeded staging project "${projectId}" (${payload.goodDeeds.length} deeds, ${payload.enquiries.length} enquiries, map-2026, site-content, admin-drafts).`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  main().catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  });
}
