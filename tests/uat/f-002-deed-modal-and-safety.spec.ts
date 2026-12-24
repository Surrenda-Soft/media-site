import { expect, test, type Page } from '@playwright/test';

async function attachFirestoreDeedSimulator(page: Page) {
  let mapTotalDeeds = 12;

  await page.route(
    /firestore\.googleapis\.com\/v1\/projects\/[^/]+\/databases\/\(default\)\/documents/,
    async (route) => {
      const req = route.request();
      const url = new URL(req.url());
      const method = req.method();

      if (url.pathname.endsWith('/publicSnapshots/map-2026') && method === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            name: 'projects/good-deed-day-au/databases/(default)/documents/publicSnapshots/map-2026',
            fields: {
              campaignYear: { integerValue: '2026' },
              totalDeeds: { integerValue: String(mapTotalDeeds) },
              communitiesIlluminated: { integerValue: '2' },
              statesParticipating: { integerValue: '2' },
              stateBreakdown: {
                mapValue: {
                  fields: {
                    NSW: { integerValue: '8' },
                    VIC: { integerValue: '4' },
                  },
                },
              },
              countsByLocality: {
                mapValue: {
                  fields: {
                    'bondi-beach-nsw-2026': { integerValue: '8' },
                    'melbourne-vic-3000': { integerValue: '4' },
                  },
                },
              },
              recentDeeds: { arrayValue: { values: [] } },
              updatedAt: { stringValue: new Date().toISOString() },
            },
          }),
        });
        return;
      }

      if (url.pathname.endsWith('/publicSnapshots/site-content') && method === 'GET') {
        await route.fulfill({
          status: 404,
          contentType: 'application/json',
          body: JSON.stringify({ error: { code: 404, message: 'Not found' } }),
        });
        return;
      }

      if (url.pathname.endsWith('/documents/goodDeeds') && method === 'POST') {
        const payload = (req.postDataJSON() ?? {}) as { fields?: Record<string, unknown> };
        mapTotalDeeds += 1;
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            name: 'projects/good-deed-day-au/databases/(default)/documents/goodDeeds/sim-deed-1',
            fields: payload.fields ?? {},
          }),
        });
        return;
      }

      await route.fallback();
    }
  );
}

test('Light Up Australia deed modal enforces safety filter and returns to visible map on close', async ({
  page,
}) => {
  await attachFirestoreDeedSimulator(page);
  await page.goto('/light-up-australia');

  // Verify AustraliaMap renders
  const mapSvg = page.getByRole('group', { name: /Interactive map of Australia/i });
  await expect(mapSvg).toBeVisible();

  // Click the Log My Good Deed & Light Up Australia button under the map
  await page.getByRole('button', { name: /Log My Good Deed & Light Up Australia/i }).click();

  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();

  // Enter a safety-blocked phrase and verify inline alert + disabled submit button
  const descInput = dialog.locator('#deed-desc');
  const submitBtn = dialog.getByRole('button', {
    name: /Log My Good Deed & Light Up Australia/i,
  });

  await descInput.fill('I will bomb the place');
  await expect(dialog.getByRole('alert')).toBeVisible();
  await expect(submitBtn).toBeDisabled();

  // Replace with a benign note, fill location, and submit
  await descInput.fill('Helped carry groceries for a neighbour');
  await expect(dialog.getByRole('alert')).toBeHidden();
  await expect(submitBtn).toBeEnabled();

  await dialog.locator('#deed-location').fill('Bondi Beach 2026');
  await submitBtn.click();

  // Assert confirmation inside the modal
  await expect(dialog.getByText('Thank you for being the light!')).toBeVisible();

  // Click Close & View Map and assert modal closes so map is visible
  await dialog.getByRole('button', { name: /Close & View Map/i }).click();
  await expect(dialog).toBeHidden();
  await expect(mapSvg).toBeVisible();
  await expect(mapSvg).toBeInViewport();
});

test('Clicked map pin outside recentDeeds displays deed type badge from categoriesByLocality', async ({
  page,
}) => {
  await page.route(
    /firestore\.googleapis\.com\/v1\/projects\/[^/]+\/databases\/\(default\)\/documents/,
    async (route) => {
      const url = new URL(route.request().url());
      if (url.pathname.endsWith('/publicSnapshots/map-2026') && route.request().method() === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            name: 'projects/good-deed-day-au/databases/(default)/documents/publicSnapshots/map-2026',
            fields: {
              campaignYear: { integerValue: '2026' },
              totalDeeds: { integerValue: '1' },
              communitiesIlluminated: { integerValue: '1' },
              statesParticipating: { integerValue: '1' },
              stateBreakdown: { mapValue: { fields: { WA: { integerValue: '1' } } } },
              countsByLocality: {
                mapValue: {
                  fields: {
                    'wa-6160-fremantle': { integerValue: '1' },
                  },
                },
              },
              categoriesByLocality: {
                mapValue: {
                  fields: {
                    'wa-6160-fremantle': {
                      mapValue: {
                        fields: {
                          Kindness: { integerValue: '1' },
                        },
                      },
                    },
                  },
                },
              },
              recentDeeds: { arrayValue: { values: [] } },
              updatedAt: { stringValue: new Date().toISOString() },
            },
          }),
        });
        return;
      }
      if (url.pathname.endsWith('/publicSnapshots/site-content') && route.request().method() === 'GET') {
        await route.fulfill({
          status: 404,
          contentType: 'application/json',
          body: JSON.stringify({ error: { code: 404, message: 'Not found' } }),
        });
        return;
      }
      await route.fallback();
    }
  );

  await page.goto('/light-up-australia');

  const fremantlePin = page.getByRole('button', { name: /Fremantle, WA \(6160\)/i });
  await expect(fremantlePin).toBeVisible();
  await fremantlePin.click();

  const tooltip = page.getByRole('status').filter({ hasText: 'Fremantle, WA 6160' });
  await expect(tooltip).toBeVisible();
  await expect(tooltip).toContainText('Fremantle, WA 6160');
  await expect(tooltip).toContainText('Kindness');
  await expect(tooltip).not.toContainText('1 good deed');
});
