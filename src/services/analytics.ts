export type CampaignAnalyticsEvent =
  | 'deed_modal_open'
  | 'deed_logged'
  | 'social_card_download'
  | 'social_caption_copy'
  | 'social_platform_share'
  | 'resource_download'
  | 'video_watch'
  | 'media_release_open'
  | 'media_coverage_click'
  | 'enquiry_submitted';

type GtagFn = (...args: unknown[]) => void;

interface AnalyticsWindow {
  dataLayer?: unknown[];
  gtag?: GtagFn;
}

const MEASUREMENT_ID_RE = /^G-[A-Z0-9]+$/i;
const GTAG_SCRIPT_ATTR = 'data-gdd-gtag';

export function getMeasurementId(
  env: Record<string, string | undefined> = (
    import.meta as unknown as { env?: Record<string, string | undefined> }
  ).env ?? {}
): string | null {
  const id = env.VITE_FIREBASE_MEASUREMENT_ID?.trim();
  if (!id || !MEASUREMENT_ID_RE.test(id)) return null;
  return id;
}

export function initAnalytics(measurementId: string | null = getMeasurementId()): boolean {
  if (!measurementId || !MEASUREMENT_ID_RE.test(measurementId)) return false;
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;

  const win = window as unknown as AnalyticsWindow;
  if (!Array.isArray(win.dataLayer)) {
    win.dataLayer = [];
  }
  if (typeof win.gtag !== 'function') {
    win.gtag = function gtag() {
      // gtag.js requires the native Arguments object (not a plain Array) in dataLayer
      // eslint-disable-next-line prefer-rest-params
      win.dataLayer?.push(arguments);
    };
  }

  if (!document.querySelector(`script[${GTAG_SCRIPT_ATTR}="${measurementId}"]`)) {
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
    script.setAttribute(GTAG_SCRIPT_ATTR, measurementId);
    document.head.appendChild(script);
  }

  win.gtag('js', new Date());
  win.gtag('config', measurementId, { send_page_view: false });
  return true;
}

export function trackPageView(path: string, title?: string): void {
  if (path.startsWith('/admin')) return;
  const win = (typeof window !== 'undefined' ? window : globalThis) as unknown as AnalyticsWindow;
  if (typeof win.gtag !== 'function') return;
  win.gtag('event', 'page_view', {
    page_path: path,
    ...(title ? { page_title: title } : {}),
  });
}

export function trackEvent(
  name: CampaignAnalyticsEvent,
  params?: Record<string, string | number | boolean>
): void {
  const win = (typeof window !== 'undefined' ? window : globalThis) as unknown as AnalyticsWindow;
  if (typeof win.gtag !== 'function') return;
  win.gtag('event', name, params ?? {});
}
