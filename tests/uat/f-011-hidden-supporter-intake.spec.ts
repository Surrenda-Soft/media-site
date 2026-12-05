import { expect, test, type Page } from '@playwright/test';

const TINY_PNG_BUFFER = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);

async function attachHiddenSupporterSimulators(page: Page, deletedObjects: string[] = []) {
  let draftsDoc: Record<string, unknown> | null = null;
  let siteContentDoc: Record<string, unknown> = {
    settings: {
      mapValue: {
        fields: {
          campaignYear: { integerValue: '2026' },
          showUnderConstructionBanner: { booleanValue: false },
        },
      },
    },
    statements: { arrayValue: { values: [] } },
    organisations: { arrayValue: { values: [] } },
    mediaReleases: { arrayValue: { values: [] } },
    mediaCoverage: { arrayValue: { values: [] } },
    resources: { arrayValue: { values: [] } },
  };
  const uploadedUrls = new Map<string, Buffer>();

  await page.route(/identitytoolkit\.googleapis\.com\/v1\/accounts:signInWithPassword/, async (route) => {
    const body = route.request().postDataJSON() as { email?: string };
    const email = body?.email ?? 'admin@gooddeedday.org.au';
    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
    const payload = Buffer.from(
      JSON.stringify({ email, admin: true, iat: 1700000000, exp: 2000000000 })
    ).toString('base64url');
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ idToken: `${header}.${payload}.sig`, email, expiresIn: '3600' }),
    });
  });

  await page.route(/firebasestorage\.googleapis\.com\/v0\/b\/[^/]+\/o/, async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (req.method() === 'POST' && url.searchParams.get('uploadType') === 'media') {
      const objectName = url.searchParams.get('name') ?? '';
      expect(objectName).toMatch(/^submissions\/(logos|photos)\//);
      uploadedUrls.set(objectName, req.postDataBuffer() ?? TINY_PNG_BUFFER);
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ name: objectName, downloadTokens: 'sim-pub-token' }),
      });
      return;
    }
    if (req.method() === 'GET' && url.searchParams.get('alt') === 'media') {
      await route.fulfill({ status: 200, contentType: 'image/png', body: TINY_PNG_BUFFER });
      return;
    }
    if (req.method() === 'DELETE') {
      const authHeader = req.headers()['authorization'] ?? '';
      expect(authHeader).toMatch(/^Bearer\s+\S+/);
      const match = url.pathname.match(/\/o\/(.+)$/);
      const objectName = match ? decodeURIComponent(match[1]) : '';
      deletedObjects.push(objectName);
      uploadedUrls.delete(objectName);
      await route.fulfill({ status: 204, body: '' });
      return;
    }
    await route.fulfill({ status: 404, body: '{}' });
  });

  await page.route(/firestore\.googleapis\.com\/v1\/projects\/[^/]+\/databases\/\(default\)\/documents/, async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const method = req.method();

    if (url.pathname.endsWith('/documents/publicSnapshots/site-content')) {
      if (method === 'GET') {
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ fields: siteContentDoc }) });
        return;
      }
      if (method === 'PATCH') {
        const body = req.postDataJSON() as { fields?: Record<string, unknown> };
        siteContentDoc = body.fields ?? siteContentDoc;
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ fields: siteContentDoc }) });
        return;
      }
    }

    if (url.pathname.endsWith('/documents/campaignSettings/admin-drafts')) {
      if (method === 'GET') {
        if (!draftsDoc) {
          await route.fulfill({ status: 404, body: '{}' });
          return;
        }
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ fields: draftsDoc }) });
        return;
      }
      if (method === 'PATCH') {
        const body = req.postDataJSON() as { fields?: Record<string, unknown> };
        draftsDoc = body.fields ?? draftsDoc;
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ fields: draftsDoc }) });
        return;
      }
    }

    if (url.pathname.endsWith('/documents/contactEnquiries') && method === 'POST') {
      const body = req.postDataJSON() as { fields?: Record<string, { stringValue?: string }> };
      const fields = body.fields ?? {};
      const cat = fields.category?.stringValue ?? '';
      const base = (draftsDoc ?? structuredClone(siteContentDoc)) as Record<
        string,
        { arrayValue?: { values?: Array<{ mapValue?: { fields?: Record<string, unknown> } }> } }
      >;

      if (cat === 'Supporting organisation') {
        const orgs = base.organisations?.arrayValue?.values ?? [];
        orgs.push({
          mapValue: {
            fields: {
              id: { stringValue: `org-sub-${orgs.length + 1}` },
              name: { stringValue: fields.organisation?.stringValue ?? 'Org' },
              category: { stringValue: fields.orgCategory?.stringValue ?? 'Community Organisation' },
              ...(fields.websiteUrl?.stringValue ? { website: { stringValue: fields.websiteUrl.stringValue } } : {}),
              ...(fields.logoUrl?.stringValue ? { logoUrl: { stringValue: fields.logoUrl.stringValue } } : {}),
              status: { stringValue: 'draft' },
              displayOrder: { integerValue: String(orgs.length + 1) },
            },
          },
        });
        base.organisations = { arrayValue: { values: orgs } };
        draftsDoc = base;
      } else if (cat === 'Statement of Support') {
        const stmts = base.statements?.arrayValue?.values ?? [];
        stmts.push({
          mapValue: {
            fields: {
              id: { stringValue: `stmt-sub-${stmts.length + 1}` },
              fullName: { stringValue: fields.fullName?.stringValue ?? 'Leader' },
              position: { stringValue: fields.position?.stringValue ?? 'Community Leader' },
              organisation: { stringValue: fields.organisation?.stringValue ?? 'Australia' },
              statement: { stringValue: fields.statementText?.stringValue ?? fields.message?.stringValue ?? '' },
              ...(fields.photoUrl?.stringValue ? { photoUrl: { stringValue: fields.photoUrl.stringValue } } : {}),
              status: { stringValue: 'draft' },
              displayOrder: { integerValue: String(stmts.length + 1) },
            },
          },
        });
        base.statements = { arrayValue: { values: stmts } };
        draftsDoc = base;
      }

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ name: 'projects/sim/databases/(default)/documents/contactEnquiries/enq-1', fields }),
      });
      return;
    }

    if (url.pathname.endsWith(':runQuery')) {
      await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
      return;
    }

    await route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
  });
}

test('Hidden /supportus-today-gdday intake queues drafts in Admin and Home hides empty sections', async ({ page }) => {
  const deletedObjects: string[] = [];
  await attachHiddenSupporterSimulators(page, deletedObjects);

  // 1. Homepage hides Statements of Support & Supporting Organisations when 0 published
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Standing Together as a Nation' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'United for the Good of Our Nation' })).toHaveCount(0);
  await expect(page.locator('a[href*="supportus-today-gdday"]')).toHaveCount(0);

  // 2. Contact page no longer shows Leader Support or Organisations
  await page.goto('/contact');
  await expect(page.getByRole('button', { name: 'Leader Support' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Organisations' })).toHaveCount(0);
  await expect(page.locator('#contact-category option')).toHaveCount(4);

  // 3. Hidden /supportus-today-gdday has noindex meta and submits Org + Logo
  await page.goto('/supportus-today-gdday');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');

  await page.locator('#support-org-name').fill('SurrendaSoft');
  await page.locator('#support-org-category').fill('Software Technology Company');
  await page.locator('#support-org-website').fill('https://surrendasoft.com');
  await page.locator('#support-org-logo-file').setInputFiles({
    name: 'surrendasoft-logo.png',
    mimeType: 'image/png',
    buffer: TINY_PNG_BUFFER,
  });
  await expect(page.locator('#support-org-logo-url')).not.toHaveValue('');
  await expect(page.getByAltText('Uploaded organisation logo preview')).toBeVisible();
  await page.locator('#support-org-contact-name').fill('Andrew');
  await page.locator('#support-org-email').fill('andrew@surrendasoft.com');
  await page.getByRole('checkbox', { name: /I consent to the/i }).check();
  await page.getByRole('button', { name: 'Submit Supporting Organisation' }).click();
  await expect(page.getByText('Thank you for registering your Supporting Organisation.')).toBeVisible();

  // 4. Switch to Leader Statement of Support + Upload Photo
  await page.getByRole('button', { name: 'Submit Another Entry' }).click();
  await page.getByRole('button', { name: /Leader — Statement of Support/i }).click();
  await page.locator('#support-leader-name').fill('Rabbi Cohen');
  await page.locator('#support-leader-email').fill('rabbi@example.org.au');
  await page.locator('#support-leader-position').fill('Senior Leader');
  await page.locator('#support-leader-org').fill('Sydney Community');
  await page.locator('#support-leader-statement').fill('Light dispels darkness through every kind act.');
  await page.locator('#support-leader-photo-file').setInputFiles({
    name: 'leader-photo.png',
    mimeType: 'image/png',
    buffer: TINY_PNG_BUFFER,
  });
  await expect(page.locator('#support-leader-photo-url')).not.toHaveValue('');
  await expect(page.getByAltText('Uploaded leader headshot preview')).toBeVisible();
  await page.getByRole('checkbox', { name: /I consent to the/i }).check();
  await page.getByRole('button', { name: 'Submit Statement of Support' }).click();
  await expect(page.getByText('Thank you for submitting your Statement of Support.')).toBeVisible();

  // 5. Admin sees both as DRAFT and can Publish, Edit, Unpublish, and Delete
  await page.goto('/admin');
  const emailInput = page.locator('#admin-email');
  if (await emailInput.isVisible()) {
    await emailInput.fill('admin@gooddeedday.org.au');
    await page.locator('#admin-password').fill('simulated-pass');
    await page.getByRole('button', { name: 'Sign In to Admin' }).click();
  }
  await page.getByRole('tab', { name: 'Supporters' }).click();

  await expect(page.getByText('SurrendaSoft')).toBeVisible();
  await expect(page.getByAltText('SurrendaSoft logo')).toBeVisible();
  await expect(page.getByText('Rabbi Cohen')).toBeVisible();
  await expect(page.getByAltText('Rabbi Cohen headshot')).toBeVisible();

  const publishButtons = page.getByRole('button', { name: 'Publish', exact: true });
  await expect(publishButtons).toHaveCount(2);
  await publishButtons.first().click();
  await expect(page.getByRole('button', { name: 'Unpublish', exact: true })).toHaveCount(1);

  // Edit SurrendaSoft preserves logoUrl and updates name
  await page.getByRole('button', { name: 'Edit', exact: true }).first().click();
  await page.locator('#org-name').fill('SurrendaSoft AU');
  await page.getByRole('button', { name: 'Save Changes' }).click();
  await expect(page.getByText('SurrendaSoft AU')).toBeVisible();

  // Delete SurrendaSoft AU and verify attached Storage logo is cleaned up
  await page.getByRole('button', { name: 'Delete SurrendaSoft AU' }).click();
  await page.getByRole('button', { name: 'Confirm Delete' }).click();
  await expect(page.getByText('SurrendaSoft AU', { exact: true })).toHaveCount(0);
  await expect.poll(() => deletedObjects.length).toBeGreaterThan(0);
  expect(deletedObjects[0]).toMatch(/^submissions\/logos\//);
});
