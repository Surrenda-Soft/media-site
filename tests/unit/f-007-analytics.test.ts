import assert from 'node:assert/strict';
import test from 'node:test';
import { getMeasurementId, initAnalytics, trackEvent, trackPageView } from '../../src/services/analytics.ts';

test('getMeasurementId validates G-XXXXXXXXXX format and rejects empty or invalid values', () => {
  assert.equal(getMeasurementId({ VITE_FIREBASE_MEASUREMENT_ID: 'G-FTSF36PD4P' }), 'G-FTSF36PD4P');
  assert.equal(getMeasurementId({ VITE_FIREBASE_MEASUREMENT_ID: '  G-ABC123XYZ  ' }), 'G-ABC123XYZ');
  assert.equal(getMeasurementId({ VITE_FIREBASE_MEASUREMENT_ID: '' }), null);
  assert.equal(getMeasurementId({ VITE_FIREBASE_MEASUREMENT_ID: 'UA-12345-1' }), null);
  assert.equal(getMeasurementId({}), null);
});

test('trackPageView emits page_view for public routes and skips /admin', () => {
  const calls: unknown[][] = [];
  const g = globalThis as unknown as { gtag?: (...args: unknown[]) => void };
  const prevGtag = g.gtag;
  g.gtag = (...args: unknown[]) => {
    calls.push(args);
  };

  try {
    trackPageView('/socials', 'Share Your Good Deed');
    trackPageView('/admin', 'Campaign Administration');

    assert.equal(calls.length, 1);
    assert.deepEqual(calls[0], [
      'event',
      'page_view',
      { page_path: '/socials', page_title: 'Share Your Good Deed' },
    ]);
  } finally {
    g.gtag = prevGtag;
  }
});

test('trackEvent forwards typed events and safely no-ops when gtag is absent', () => {
  const g = globalThis as unknown as { gtag?: (...args: unknown[]) => void };
  const prevGtag = g.gtag;

  // Should not throw when gtag is undefined
  g.gtag = undefined;
  assert.doesNotThrow(() => {
    trackEvent('deed_modal_open');
  });

  const calls: unknown[][] = [];
  g.gtag = (...args: unknown[]) => {
    calls.push(args);
  };

  try {
    trackEvent('deed_logged', { state: 'NSW', category: 'Kindness' });
    trackEvent('social_card_download', { design: 'bondi', format: 'square' });
    assert.equal(calls.length, 2);
    assert.deepEqual(calls[0], ['event', 'deed_logged', { state: 'NSW', category: 'Kindness' }]);
    assert.deepEqual(calls[1], ['event', 'social_card_download', { design: 'bondi', format: 'square' }]);
  } finally {
    g.gtag = prevGtag;
  }
});

test('initAnalytics defines gtag pushing native Arguments objects into dataLayer', () => {
  const g = globalThis as Record<string, unknown>;
  const prevWindow = g.window;
  const prevDocument = g.document;
  const appended: Array<{ src: string; async: boolean; attrs: Record<string, string> }> = [];
  const win: Record<string, unknown> = {};

  g.window = win;
  g.document = {
    querySelector: () => null,
    createElement: () => {
      const attrs: Record<string, string> = {};
      const el = {
        async: false,
        src: '',
        attrs,
        setAttribute: (k: string, v: string) => {
          attrs[k] = v;
        },
      };
      return el;
    },
    head: {
      appendChild: (el: { src: string; async: boolean; attrs: Record<string, string> }) => {
        appended.push(el);
      },
    },
  };

  try {
    const initialized = initAnalytics('G-FTSF36PD4P');
    assert.equal(initialized, true);
    assert.equal(appended.length, 1);
    assert.equal(
      appended[0].src,
      'https://www.googletagmanager.com/gtag/js?id=G-FTSF36PD4P',
    );
    assert.ok(Array.isArray(win.dataLayer));
    const dl = win.dataLayer as unknown[];
    assert.equal(dl.length, 2);
    for (const entry of dl) {
      assert.equal(Object.prototype.toString.call(entry), '[object Arguments]');
    }
    assert.equal((dl[0] as IArguments)[0], 'js');
    assert.equal((dl[1] as IArguments)[0], 'config');
    assert.equal((dl[1] as IArguments)[1], 'G-FTSF36PD4P');
  } finally {
    if (prevWindow === undefined) delete g.window;
    else g.window = prevWindow;
    if (prevDocument === undefined) delete g.document;
    else g.document = prevDocument;
  }
});
