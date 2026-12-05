import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { initAnalytics, trackPageView } from './services/analytics';

export type AppRoute =
  | '/'
  | '/media'
  | '/resources'
  | '/socials'
  | '/light-up-australia'
  | '/contact'
  | '/supportus-today-gdday'
  | '/vision'
  | '/privacy'
  | '/terms'
  | '/admin';

interface RouteMeta {
  title: string;
  description: string;
  noIndex?: boolean;
}

const ROUTE_META: Record<AppRoute, RouteMeta> = {
  '/': {
    title: 'Good Deed Day Australia — 14 December | Be the Light. Do Good.',
    description:
      'Join Good Deed Day on 14 December, a proposed national day of remembrance, goodness and unity. Do a good deed and help light up Australia.',
  },
  '/media': {
    title: 'Media Centre | Good Deed Day Australia — 14 December',
    description:
      'News, announcements, official media releases, launch details and resources for the national Good Deed Day campaign.',
  },
  '/resources': {
    title: 'Promotion & Resources | Good Deed Day Australia — 14 December',
    description:
      'Download and share Good Deed Day logos, social graphics, printable posters and community guides. Free without registration.',
  },
  '/socials': {
    title: 'Share Your Good Deed | Good Deed Day Australia — 14 December',
    description:
      'Download the official Good Deed Day image for your socials, copy the suggested caption, and inspire others to do a good deed.',
  },
  '/light-up-australia': {
    title: 'Light Up Australia | Good Deed Day — 14 December',
    description: 'Log your good deed and watch Australia illuminate. Every good deed makes a difference.',
  },
  '/contact': {
    title: 'Connect With Us | Good Deed Day Australia — 14 December',
    description:
      'Submit general, media, campaign resource or partnership enquiries to the Good Deed Day campaign.',
  },
  '/supportus-today-gdday': {
    title: 'Supporter & Leader Intake | Good Deed Day Australia',
    description:
      'Private invitation intake for Supporting Organisations and Community Leaders to submit details and artwork for review.',
    noIndex: true,
  },
  '/vision': {
    title: 'National Vision and Statement | Good Deed Day Australia',
    description:
      'Read the complete National Vision and Statement for Good Deed Day — 14 December: Remember, Overcome, Unite, Act, Transform, Inspire.',
  },
  '/privacy': {
    title: 'Privacy Policy | Good Deed Day Australia',
    description: 'How Good Deed Day handles participation submissions, contact enquiries and privacy.',
  },
  '/terms': {
    title: 'Website Terms of Use | Good Deed Day Australia',
    description: 'Terms of use for the Good Deed Day national campaign website.',
  },
  '/admin': {
    title: 'Campaign Administration (Prototype) | Good Deed Day Australia',
    description: 'Prototype administration console for managing Good Deed Day content and moderation.',
    noIndex: true,
  },
};

function normalizePath(pathname: string): AppRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean in ROUTE_META) {
    return clean as AppRoute;
  }
  return '/';
}

interface RouterContextValue {
  route: AppRoute;
  search: string;
  navigate: (to: string) => void;
}

const RouterContext = createContext<RouterContextValue | null>(null);

function scrollForLocation(hash: string) {
  const cleanHash = hash.replace(/^#/, '');
  if (cleanHash) {
    requestAnimationFrame(() => {
      const el = document.getElementById(cleanHash);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    });
  } else {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }
}

export function RouterProvider({ children }: { children: ReactNode }) {
  const [locationState, setLocationState] = useState<{ route: AppRoute; search: string }>(() => ({
    route: normalizePath(window.location.pathname),
    search: window.location.search,
  }));

  useEffect(() => {
    initAnalytics();
    if (window.location.hash) {
      scrollForLocation(window.location.hash);
    }
    const onPopState = () => {
      setLocationState({
        route: normalizePath(window.location.pathname),
        search: window.location.search,
      });
      scrollForLocation(window.location.hash);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const meta = ROUTE_META[locationState.route];
    document.title = meta.title;
    const descTag = document.querySelector('meta[name="description"]');
    if (descTag) {
      descTag.setAttribute('content', meta.description);
    }
    const ogTitleTag = document.querySelector('meta[property="og:title"]');
    if (ogTitleTag) {
      ogTitleTag.setAttribute('content', meta.title);
    }
    const ogDescTag = document.querySelector('meta[property="og:description"]');
    if (ogDescTag) {
      ogDescTag.setAttribute('content', meta.description);
    }
    const existingRobotsTag = document.querySelector('meta[name="robots"]');
    if (meta.noIndex) {
      if (existingRobotsTag) {
        existingRobotsTag.setAttribute('content', 'noindex, nofollow');
      } else {
        const robotsMeta = document.createElement('meta');
        robotsMeta.setAttribute('name', 'robots');
        robotsMeta.setAttribute('content', 'noindex, nofollow');
        document.head.appendChild(robotsMeta);
      }
    } else if (existingRobotsTag) {
      existingRobotsTag.remove();
    }
    trackPageView(locationState.route, meta.title);
  }, [locationState.route]);

  const navigate = useCallback((to: string) => {
    const [pathAndQuery, hash] = to.split('#');
    const [rawPath, rawQuery] = (pathAndQuery || '/').split('?');
    const nextRoute = normalizePath(rawPath || '/');
    const nextSearch = rawQuery ? `?${rawQuery}` : '';
    const fullUrl = `${nextRoute}${nextSearch}${hash ? `#${hash}` : ''}`;

    if (window.location.pathname + window.location.search + window.location.hash !== fullUrl) {
      window.history.pushState(null, '', fullUrl);
    }
    setLocationState({ route: nextRoute, search: nextSearch });
    scrollForLocation(hash ?? '');
  }, []);

  return (
    <RouterContext.Provider value={{ route: locationState.route, search: locationState.search, navigate }}>
      {children}
    </RouterContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useRouter(): RouterContextValue {
  const ctx = useContext(RouterContext);
  if (!ctx) {
    throw new Error('useRouter must be used within a RouterProvider');
  }
  return ctx;
}
