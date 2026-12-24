import { AUSTRALIAN_LOCATIONS, resolveLocation, type AustralianState } from '../data/australianLocations.ts';
import { isSafeImageSrc } from './mediaUpload.ts';
import { containsProfanity, findProfanityInFields, PROFANITY_ERROR_MESSAGE } from './profanityFilter.ts';
import type {
  CampaignResource,
  CampaignSettings,
  ContactEnquiry,
  EnquiryCategory,
  GoodDeedCategory,
  GoodDeedSubmission,
  HomeMediaPairItem,
  LocalityAggregate,
  MediaCoverageItem,
  MediaPageVideoItem,
  MediaRelease,
  ModerationStatus,
  NationalStats,
  PublicationStatus,
  SlideshowImageItem,
  StatementOfSupport,
  SupportingOrganisation,
} from '../types/campaign';

export const STORAGE_KEY = 'good-deed-day-prototype-v1';

export function isSafeHttpUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function normalizeWebsiteUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    return isSafeHttpUrl(trimmed) ? trimmed : null;
  }
  if (/\s/.test(trimmed)) return null;
  try {
    const parsed = new URL(`https://${trimmed}`);
    if (!parsed.hostname.includes('.') || parsed.hostname.startsWith('.') || parsed.hostname.endsWith('.')) {
      return null;
    }
    return `https://${trimmed}`;
  } catch {
    return null;
  }
}

export function isSafeDocumentUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('data:application/pdf;base64,')) return true;
  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//') && !trimmed.includes('..');
  }
  return isSafeHttpUrl(trimmed);
}

export function normalizeHomeMediaPairs(
  pairs?: HomeMediaPairItem[]
): [HomeMediaPairItem, HomeMediaPairItem, HomeMediaPairItem] {
  const safeList = Array.isArray(pairs) ? pairs : [];
  const itemAt = (idx: number): HomeMediaPairItem => {
    const raw = safeList[idx];
    return {
      videoUrl: typeof raw?.videoUrl === 'string' ? raw.videoUrl : '',
      pdfUrl: typeof raw?.pdfUrl === 'string' ? raw.pdfUrl : '',
      pdfLabel: typeof raw?.pdfLabel === 'string' ? raw.pdfLabel : '',
    };
  };
  return [itemAt(0), itemAt(1), itemAt(2)];
}

export const DEFAULT_HOME_MEDIA_PAIRS_HEADING = 'Featured Voices & Support Statements';
export const DEFAULT_HOME_SLIDESHOW_HEADING = 'Good Deed Day in Pictures';
export const DEFAULT_HOME_SLIDESHOW_INTERVAL_MS = 3000;
export const DEFAULT_HOME_SLIDESHOW_FOLDER_NAME = 'Good Deed Day - Media';
export const DEFAULT_HOME_SLIDESHOW_FOLDER_ID = '10uzi4M0Q40ySOuqgr0JxVSCbV6DrJEov';

export function resolveHomeMediaPairsHeading(raw?: string): string {
  return (raw ?? '').trim() || DEFAULT_HOME_MEDIA_PAIRS_HEADING;
}

export function resolveHomeSlideshowHeading(raw?: string): string {
  return (raw ?? '').trim() || DEFAULT_HOME_SLIDESHOW_HEADING;
}

export function normalizeHomeSlideshowImages(images?: SlideshowImageItem[]): SlideshowImageItem[] {
  if (!Array.isArray(images)) return [];
  return images
    .filter((item): item is SlideshowImageItem => Boolean(item && typeof item.url === 'string' && isSafeImageSrc(item.url)))
    .map((item, idx) => ({
      id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `slide-${idx}`,
      url: item.url.trim(),
      alt: typeof item.alt === 'string' && item.alt.trim() ? item.alt.trim() : 'Good Deed Day community photo',
      order: typeof item.order === 'number' && Number.isFinite(item.order) ? item.order : idx,
    }))
    .sort((a, b) => a.order - b.order);
}

export function nextSlideshowIndex(current: number, total: number): number {
  if (total <= 1) return 0;
  return (current + 1) % total;
}

export function resolveOneMitzvahSectionBg(hasHomeSlideshow: boolean): 'section-white' | 'section-ivory' {
  return hasHomeSlideshow ? 'section-white' : 'section-ivory';
}

export const DEFAULT_MEDIA_PAGE_VIDEOS_HEADING = 'Campaign Videos';
export const MEDIA_PAGE_VIDEO_SLOT_COUNT = 8;

export function resolveMediaPageVideosHeading(raw?: string): string {
  return (raw ?? '').trim() || DEFAULT_MEDIA_PAGE_VIDEOS_HEADING;
}

export function normalizeMediaPageVideos(items?: MediaPageVideoItem[]): MediaPageVideoItem[] {
  const safe = Array.isArray(items) ? items : [];
  return Array.from({ length: MEDIA_PAGE_VIDEO_SLOT_COUNT }, (_, idx) => {
    const raw = safe[idx];
    return {
      url: typeof raw?.url === 'string' ? raw.url : '',
      caption: typeof raw?.caption === 'string' ? raw.caption : '',
    };
  });
}

export function resolveMediaPageBottomBgs(hasMediaVideos: boolean): {
  videosBg: 'section-white';
  slideshowBg: 'section-ivory' | 'section-white';
} {
  return {
    videosBg: 'section-white',
    slideshowBg: hasMediaVideos ? 'section-ivory' : 'section-white',
  };
}

export function resolveHomeSectionBackgrounds(
  hasHomeMediaPairs: boolean,
  showStoryVideo: boolean
): {
  mediaPairsBg: 'section-ivory';
  storyBg: 'section-white' | 'section-ivory';
  powerBg: 'section-white' | 'section-ivory';
} {
  return {
    mediaPairsBg: 'section-ivory',
    storyBg: hasHomeMediaPairs ? 'section-white' : 'section-ivory',
    powerBg: hasHomeMediaPairs !== showStoryVideo ? 'section-white' : 'section-ivory',
  };
}

export const DEFAULT_SETTINGS: CampaignSettings = {
  campaignYear: 2026,
  campaignDateLabel: '14 December',
  launchDateLabel: 'Monday, 14 December 2026',
  launchTimeLabel: '8 am',
  launchLocationLabel: 'Bondi Beach, Sydney',
  launchIsProvisional: true,
  showHomeMediaLaunch: true,
  showMediaPageLaunch: true,
  showUnderConstructionBanner: true,
  showStoryVideo: false, // Hidden until official campaign video is supplied (Spec §7 §03)
  storyVideoUrl: '',
  storyVideoCaption: '',
  storyVideoUrl2: '',
  storyVideoCaption2: '',
  storyVideoUrl3: '',
  storyVideoCaption3: '',
  homeMediaPairsHeading: DEFAULT_HOME_MEDIA_PAIRS_HEADING,
  homeMediaPairs: [
    { videoUrl: '', pdfUrl: '', pdfLabel: '' },
    { videoUrl: '', pdfUrl: '', pdfLabel: '' },
    { videoUrl: '', pdfUrl: '', pdfLabel: '' },
  ],
  showHomeSlideshow: false,
  homeSlideshowHeading: DEFAULT_HOME_SLIDESHOW_HEADING,
  homeSlideshowIntervalMs: DEFAULT_HOME_SLIDESHOW_INTERVAL_MS,
  homeSlideshowPreventDownload: true,
  homeSlideshowDriveFolderName: DEFAULT_HOME_SLIDESHOW_FOLDER_NAME,
  homeSlideshowDriveFolderId: DEFAULT_HOME_SLIDESHOW_FOLDER_ID,
  homeSlideshowImages: [],
  homeSlideshowSyncedAt: '',
  mediaPageVideosHeading: DEFAULT_MEDIA_PAGE_VIDEOS_HEADING,
  mediaPageVideos: Array.from({ length: MEDIA_PAGE_VIDEO_SLOT_COUNT }, () => ({ url: '', caption: '' })),
  showSocialSection: false, // Hidden until official social accounts are configured (Spec §7 §13)
  socialLinks: {
    facebook: '',
    instagram: '',
    linkedin: '',
    youtube: '',
  },
  initiatingAttribution: 'Good Deed Day Australia Initiative (Attribution pending confirmation)',
};

/**
 * Isolated prototype demonstration dataset.
 * Never published to production; can be toggled off or reset at any time in Light Up Australia or /admin.
 */
const DEMO_SEED_COUNTS: ReadonlyArray<{ localityId: string; count: number }> = [
  { localityId: 'nsw-2026-bondi', count: 48 },
  { localityId: 'nsw-2000-sydney', count: 64 },
  { localityId: 'nsw-2150-parramatta', count: 29 },
  { localityId: 'nsw-2300-newcastle', count: 21 },
  { localityId: 'nsw-2500-wollongong', count: 16 },
  { localityId: 'nsw-2481-byron-bay', count: 12 },
  { localityId: 'nsw-2650-wagga', count: 9 },
  { localityId: 'vic-3000-melbourne', count: 57 },
  { localityId: 'vic-3182-st-kilda', count: 24 },
  { localityId: 'vic-3220-geelong', count: 18 },
  { localityId: 'vic-3350-ballarat', count: 11 },
  { localityId: 'qld-4000-brisbane', count: 42 },
  { localityId: 'qld-4217-surfers-paradise', count: 22 },
  { localityId: 'qld-4810-townsville', count: 14 },
  { localityId: 'qld-4870-cairns', count: 13 },
  { localityId: 'wa-6000-perth', count: 36 },
  { localityId: 'wa-6160-fremantle', count: 15 },
  { localityId: 'wa-6725-broome', count: 7 },
  { localityId: 'sa-5000-adelaide', count: 27 },
  { localityId: 'sa-5290-mount-gambier', count: 6 },
  { localityId: 'tas-7000-hobart', count: 19 },
  { localityId: 'tas-7250-launceston', count: 11 },
  { localityId: 'act-2600-canberra', count: 23 },
  { localityId: 'nt-0800-darwin', count: 12 },
  { localityId: 'nt-0870-alice-springs', count: 8 },
];

export const INITIAL_MEDIA_RELEASES: readonly MediaRelease[] = [
  {
    id: 'mr-001',
    title: 'Good Deed Day Proposed for 14 December Across Australia',
    slug: 'good-deed-day-proposed-14-december',
    summary:
      'A national grassroots invitation for Australians of all faiths, cultures, and backgrounds to transform 14 December into a day of remembrance, goodness, and unity.',
    fullContent:
      'In remembrance of the victims of the Bondi tragedy, community organisers are proposing 14 December as Good Deed Day — a National Day of Remembrance, Goodness and Unity.\n\nUnder the banner "Be the Light. Do Good.", every Australian is invited to perform at least one intentional act of kindness, compassion, generosity, or service.\n\nParticipation is completely free and requires no membership, registration, or login. Every completed good deed can be logged on the Light Up Australia dashboard, illuminating communities across every state and territory.\n\nMedia and community leaders wishing to provide a statement of support or attend the proposed launch in Sydney are invited to connect via the Contact page.',
    publishedAt: '2026-11-15',
    status: 'published',
  },
  {
    id: 'mr-002',
    title: 'Provisional National Media Launch Announced for Bondi Beach',
    slug: 'provisional-national-media-launch-bondi',
    summary:
      'Faith and community leaders are invited to stand together at Bondi Beach on Monday, 14 December 2026 at 8 am (provisional, subject to confirmation).',
    fullContent:
      'Plans are underway for a proposed national media launch at Bondi Beach, Sydney on Monday, 14 December 2026 at 8:00 am.\n\nAll launch arrangements remain provisional until confirmed by the organisers. Media outlets seeking accreditation, interviews, or advance briefing materials can submit an enquiry through the Media Centre or Contact page.',
    publishedAt: '2026-11-28',
    status: 'published',
  },
];

export const INITIAL_RESOURCES: readonly CampaignResource[] = [
  {
    id: 'res-logo-horiz',
    title: 'Good Deed Day — Horizontal Logo (PNG)',
    category: 'Official Logos',
    description: 'Approved horizontal full-colour transparent logo for websites, headers, and digital documents.',
    fileFormat: 'PNG',
    downloadUrl: '/assets/logos/GoodDeedLogo-Transparent-Horizontal.png',
    downloadFilename: 'GoodDeedLogo-Transparent-Horizontal.png',
    status: 'published',
  },
  {
    id: 'res-logo-square',
    title: 'Good Deed Day — Vertical Emblem Logo (PNG)',
    category: 'Official Logos',
    description: 'Vertical transparent emblem suited for social media profiles, tiles, and newsletters.',
    fileFormat: 'PNG',
    downloadUrl: '/assets/logos/GoodDeedLogo-Transparent-Vertical.png',
    downloadFilename: 'GoodDeedLogo-Transparent-Vertical.png',
    status: 'published',
  },
  {
    id: 'res-logo-white',
    title: 'Good Deed Day — White Reverse Logo (PNG)',
    category: 'Official Logos',
    description: 'High-contrast white transparent logo for deep teal backgrounds and dark banners.',
    fileFormat: 'PNG',
    downloadUrl: '/assets/logos/GoodDeedLogo-Transparent-White.png',
    downloadFilename: 'GoodDeedLogo-Transparent-White.png',
    status: 'published',
  },
  {
    id: 'res-logo-white-bg',
    title: 'Good Deed Day — Vertical White Background Logo (PNG)',
    category: 'Official Logos',
    description: 'Vertical full-colour logo on white background for print and documents.',
    fileFormat: 'PNG',
    downloadUrl: '/assets/logos/GoodDeedLogo-Vertical-White-Background.png',
    downloadFilename: 'GoodDeedLogo-Vertical-White-Background.png',
    status: 'published',
  },
  {
    id: 'res-social-kit',
    title: 'Social Media Captions & Hashtag Pack',
    category: 'Social Media Resources',
    description: 'Ready-to-use Australian social post templates, suggested captions, and official campaign hashtags.',
    fileFormat: 'TXT',
    downloadFilename: 'good-deed-day-social-pack.txt',
    generatedTextContent: `GOOD DEED DAY — 14 DECEMBER
Be the Light. Do Good.
Where good overcomes evil and light overcomes darkness.

SUGGESTED CAPTIONS:
1. On 14 December, we choose light over darkness. Join Good Deed Day across Australia — do one good deed and log it at Light Up Australia. #GoodDeedDay #BeTheLight #DoGood #LightUpAustralia

2. One good deed can change someone's day. One good deed can change someone's life. Collective good deeds can change a city and a nation. #GoodDeedDayAustralia #14December

3. Standing together across all faiths, cultures, ages and backgrounds for a National Day of Remembrance, Goodness and Unity. #GoodDeedDay #BeTheLight`,
    status: 'published',
  },
  {
    id: 'res-poster-a4',
    title: 'A4 Community & Workplace Poster Brief',
    category: 'Printable Resources',
    description: 'Printable A4 announcement sheet for noticeboards, schools, places of worship, and workplaces.',
    fileFormat: 'TXT / Print',
    downloadFilename: 'good-deed-day-a4-poster-text.txt',
    generatedTextContent: `GOOD DEED DAY — 14 DECEMBER
A National Day of Remembrance, Goodness and Unity

BE THE LIGHT. DO GOOD.
Where good overcomes evil and light overcomes darkness.

Everyone can do a good deed:
- Say a kind word
- Help someone
- Show compassion
- Give generously
- Forgive someone
- Serve your community

Participation is free and requires no registration.
Log your good deed and watch Australia light up.`,
    status: 'published',
  },
  {
    id: 'res-vision-doc',
    title: 'National Vision and Statement',
    category: 'National Campaign Documents',
    description: 'Complete approved National Vision and Statement explaining the purpose and heart of 14 December.',
    fileFormat: 'TXT',
    downloadFilename: 'good-deed-day-national-vision.txt',
    generatedTextContent: `GOOD DEED DAY — NATIONAL VISION AND STATEMENT
14 December — A National Day of Remembrance, Goodness and Unity

In remembrance of the victims of the Bondi tragedy, we propose setting apart 14 December as Good Deed Day — a national day of remembrance, goodness and unity.

Across all faiths, cultures, ages and backgrounds, we invite every Australian to do a good deed, bringing forth love, goodness and light in our hearts, communities, cities and nation.

OUR PURPOSE:
- Remember: Honour the victims of the Bondi tragedy and stand with their families, loved ones and all those affected.
- Overcome: Overcome fear, hatred and division through love, forgiveness and goodness.
- Unite: Bring together people across all faiths, cultures, ages and backgrounds.
- Act: Encourage every Australian to do at least one good deed.
- Transform: Bring lasting positive change to our hearts, communities, cities and nation.
- Inspire: Establish an enduring legacy of goodness, compassion and unity.

Be the Light. Do Good.
Where good overcomes evil and light overcomes darkness.`,
    status: 'published',
  },
  {
    id: 'res-faith-guide',
    title: 'Faith Community Announcement Guide',
    category: 'Faith Community Resources',
    description: 'Congregational announcement wording and participation ideas for churches, synagogues, mosques, and temples.',
    fileFormat: 'TXT',
    downloadFilename: 'good-deed-day-faith-guide.txt',
    generatedTextContent: `FAITH COMMUNITY ANNOUNCEMENT GUIDE — GOOD DEED DAY (14 DECEMBER)

Congregational Announcement:
"On 14 December, Australians across every faith and background are invited to take part in Good Deed Day — a National Day of Remembrance, Goodness and Unity. In remembrance of the victims of the Bondi tragedy, we are encouraged to overcome darkness with light by doing at least one intentional good deed in our families, neighbourhoods, and city."`,
    status: 'published',
  },
  {
    id: 'res-school-guide',
    title: 'Schools & Workplaces Participation Guide',
    category: 'Schools & Workplaces',
    description: 'Practical, inclusive good deed ideas for classrooms, campuses, teams, and local businesses.',
    fileFormat: 'TXT',
    downloadFilename: 'good-deed-day-schools-workplaces.txt',
    generatedTextContent: `SCHOOLS & WORKPLACES PARTICIPATION GUIDE — GOOD DEED DAY

Simple ideas for 14 December:
1. Write notes of encouragement or gratitude to colleagues, teachers, or neighbours.
2. Organise a team morning tea or food drive for a local community charity.
3. Check in on someone who may be isolated or grieving.
4. Volunteer an hour of practical service in your local suburb.
5. Log your group's good deeds together on Light Up Australia.`,
    status: 'published',
  },
];

export interface PrototypeStoreState {
  demoMode: boolean;
  userSubmissions: GoodDeedSubmission[];
  enquiries: ContactEnquiry[];
  statements: StatementOfSupport[];
  organisations: SupportingOrganisation[];
  mediaReleases: MediaRelease[];
  mediaCoverage: MediaCoverageItem[];
  resources: CampaignResource[];
  settings: CampaignSettings;
  lastSubmissionTimestamp: number;
}

function getInitialStoreState(): PrototypeStoreState {
  return {
    demoMode: true,
    userSubmissions: [],
    enquiries: [],
    statements: [], // Intentionally empty — never fabricate endorsements (Spec §7 §08)
    organisations: [], // Intentionally empty — never publish unapproved logos (Spec §7 §09)
    mediaReleases: [...INITIAL_MEDIA_RELEASES],
    mediaCoverage: [], // Empty until official media coverage links are confirmed
    resources: [...INITIAL_RESOURCES],
    settings: { ...DEFAULT_SETTINGS },
    lastSubmissionTimestamp: 0,
  };
}

export function loadStoreState(): PrototypeStoreState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getInitialStoreState();
    const parsed = JSON.parse(raw) as Partial<PrototypeStoreState>;
    const base = getInitialStoreState();
    return {
      ...base,
      ...parsed,
      demoMode: typeof parsed.demoMode === 'boolean' ? parsed.demoMode : base.demoMode,
      lastSubmissionTimestamp:
        typeof parsed.lastSubmissionTimestamp === 'number' && Number.isFinite(parsed.lastSubmissionTimestamp)
          ? parsed.lastSubmissionTimestamp
          : 0,
      settings: {
        ...base.settings,
        ...(parsed.settings ?? {}),
        socialLinks: {
          ...base.settings.socialLinks,
          ...(parsed.settings?.socialLinks ?? {}),
        },
      },
      userSubmissions: Array.isArray(parsed.userSubmissions) ? parsed.userSubmissions : [],
      enquiries: Array.isArray(parsed.enquiries) ? parsed.enquiries : [],
      statements: Array.isArray(parsed.statements) ? parsed.statements : base.statements,
      organisations: Array.isArray(parsed.organisations) ? parsed.organisations : base.organisations,
      mediaReleases: Array.isArray(parsed.mediaReleases) ? parsed.mediaReleases : base.mediaReleases,
      mediaCoverage: Array.isArray(parsed.mediaCoverage) ? parsed.mediaCoverage : base.mediaCoverage,
      resources: Array.isArray(parsed.resources) ? parsed.resources : base.resources,
    };
  } catch {
    return getInitialStoreState();
  }
}

export function resetStoreState(): PrototypeStoreState {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors in private browsing
  }
  return getInitialStoreState();
}

export function saveStoreState(state: PrototypeStoreState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in private browsing
  }
}

export function buildDashboardData(state: PrototypeStoreState): {
  aggregates: LocalityAggregate[];
  stats: NationalStats;
} {
  const map = new Map<string, LocalityAggregate>();

  if (state.demoMode) {
    for (const seed of DEMO_SEED_COUNTS) {
      const loc = AUSTRALIAN_LOCATIONS.find((l) => l.id === seed.localityId);
      if (!loc) continue;
      map.set(loc.id, {
        localityId: loc.id,
        suburb: loc.suburb,
        postcode: loc.postcode,
        state: loc.state,
        lat: loc.lat,
        lng: loc.lng,
        count: seed.count,
        lastUpdated: '2026-12-01T00:00:00.000Z',
        isDemo: true,
      });
    }
  }

  for (const sub of state.userSubmissions) {
    if (sub.moderationStatus === 'hidden') continue;
    const existing = map.get(sub.localityId);
    if (existing) {
      map.set(sub.localityId, {
        ...existing,
        count: existing.count + 1,
        categories: {
          ...(existing.categories ?? {}),
          [sub.category]: (existing.categories?.[sub.category] ?? 0) + 1,
        },
        lastUpdated: sub.createdAt,
        isDemo: existing.isDemo && sub.isDemo,
      });
    } else {
      map.set(sub.localityId, {
        localityId: sub.localityId,
        suburb: sub.suburb,
        postcode: sub.postcode,
        state: sub.state,
        lat: sub.lat,
        lng: sub.lng,
        count: 1,
        categories: { [sub.category]: 1 },
        lastUpdated: sub.createdAt,
        isDemo: false,
      });
    }
  }

  const aggregates = Array.from(map.values()).sort((a, b) => b.count - a.count);

  const stateBreakdown: Record<AustralianState, number> = {
    NSW: 0,
    VIC: 0,
    QLD: 0,
    WA: 0,
    SA: 0,
    TAS: 0,
    ACT: 0,
    NT: 0,
  };

  let totalDeeds = 0;
  for (const agg of aggregates) {
    totalDeeds += agg.count;
    stateBreakdown[agg.state] += agg.count;
  }

  const statesParticipating = (Object.keys(stateBreakdown) as AustralianState[]).filter(
    (s) => stateBreakdown[s] > 0
  ).length;

  return {
    aggregates,
    stats: {
      totalDeeds,
      communitiesIlluminated: aggregates.length,
      statesParticipating,
      stateBreakdown,
    },
  };
}

export interface SubmitGoodDeedInput {
  locationInput: string;
  state?: AustralianState | '';
  category: GoodDeedCategory;
  description?: string;
  honeypot?: string;
}

export async function submitGoodDeedToStore(
  state: PrototypeStoreState,
  input: SubmitGoodDeedInput
): Promise<
  | { ok: true; nextState: PrototypeStoreState; submission: GoodDeedSubmission }
  | { ok: false; error: string }
> {
  // Simulate brief async backend validation latency
  await new Promise((resolve) => setTimeout(resolve, 260));

  if (input.honeypot && input.honeypot.trim().length > 0) {
    return { ok: false, error: 'Automated submission blocked.' };
  }

  const now = Date.now();
  if (now - state.lastSubmissionTimestamp < 1500) {
    return { ok: false, error: 'Please wait a moment before logging another good deed.' };
  }

  const resolved = resolveLocation(input.locationInput, input.state);
  if (!resolved.ok) {
    return { ok: false, error: resolved.reason };
  }

  const cleanDescription = input.description?.trim().slice(0, 280);
  if (containsProfanity(cleanDescription)) {
    return { ok: false, error: PROFANITY_ERROR_MESSAGE };
  }

  const submission: GoodDeedSubmission = {
    id: `gd-${now}-${Math.random().toString(36).slice(2, 7)}`,
    campaignYear: state.settings.campaignYear,
    createdAt: new Date(now).toISOString(),
    postcode: resolved.location.postcode,
    localityId: resolved.location.id,
    suburb: resolved.location.suburb,
    state: resolved.location.state,
    lat: resolved.location.lat,
    lng: resolved.location.lng,
    category: input.category,
    description: cleanDescription || undefined,
    status: 'recorded',
    moderationStatus: 'approved',
    isDemo: false,
  };

  const nextState: PrototypeStoreState = {
    ...state,
    userSubmissions: [submission, ...state.userSubmissions],
    lastSubmissionTimestamp: now,
  };
  saveStoreState(nextState);

  return { ok: true, nextState, submission };
}

export interface SubmitEnquiryInput {
  fullName: string;
  organisation?: string;
  position?: string;
  email: string;
  phone?: string;
  category: EnquiryCategory;
  message: string;
  statementText?: string;
  websiteUrl?: string;
  orgCategory?: string;
  logoUrl?: string;
  photoUrl?: string;
  consentAccepted: boolean;
  honeypot?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function submitEnquiryToStore(
  state: PrototypeStoreState,
  input: SubmitEnquiryInput
): Promise<{ ok: true; nextState: PrototypeStoreState; enquiry: ContactEnquiry } | { ok: false; error: string }> {
  await new Promise((resolve) => setTimeout(resolve, 240));

  if (input.honeypot && input.honeypot.trim().length > 0) {
    return { ok: false, error: 'Automated submission blocked.' };
  }
  if (!input.fullName.trim()) {
    return { ok: false, error: 'Please enter your full name.' };
  }
  if (!EMAIL_REGEX.test(input.email.trim())) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  const normalizedWebsite = normalizeWebsiteUrl(input.websiteUrl ?? '');
  if (normalizedWebsite === null) {
    return {
      ok: false,
      error: 'Please enter a valid website address (e.g. example.org.au or https://example.org.au).',
    };
  }
  if (input.logoUrl?.trim() && !isSafeImageSrc(input.logoUrl)) {
    return { ok: false, error: 'Please provide a valid logo image URL or upload an image file.' };
  }
  if (input.photoUrl?.trim() && !isSafeImageSrc(input.photoUrl)) {
    return { ok: false, error: 'Please provide a valid photo URL or upload an image file.' };
  }
  if (!input.message.trim()) {
    return { ok: false, error: 'Please enter your message.' };
  }
  if (!input.consentAccepted) {
    return { ok: false, error: 'Please accept the privacy policy consent notice to continue.' };
  }
  if (
    findProfanityInFields([
      input.fullName,
      input.organisation,
      input.position,
      input.message,
      input.statementText,
      input.orgCategory,
    ])
  ) {
    return { ok: false, error: PROFANITY_ERROR_MESSAGE };
  }

  const enquiry: ContactEnquiry = {
    id: `enq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
    fullName: input.fullName.trim(),
    organisation: input.organisation?.trim() || undefined,
    position: input.position?.trim() || undefined,
    email: input.email.trim(),
    phone: input.phone?.trim() || undefined,
    category: input.category,
    message: input.message.trim(),
    statementText: input.statementText?.trim() || undefined,
    websiteUrl: normalizedWebsite || undefined,
    orgCategory: input.orgCategory?.trim() || undefined,
    logoUrl: input.logoUrl?.trim() || undefined,
    photoUrl: input.photoUrl?.trim() || undefined,
    consentAccepted: true,
  };

  let nextOrganisations = state.organisations;
  let nextStatements = state.statements;

  if (enquiry.category === 'Supporting organisation') {
    const newOrg: SupportingOrganisation = {
      id: `org-sub-${enquiry.id}`,
      name: enquiry.organisation || enquiry.fullName,
      category: enquiry.orgCategory || 'Community Organisation',
      website: enquiry.websiteUrl,
      logoUrl: enquiry.logoUrl,
      status: 'draft',
      displayOrder: state.organisations.length + 1,
    };
    nextOrganisations = [...state.organisations, newOrg];
  } else if (
    enquiry.category === 'Statement of Support' ||
    enquiry.category === 'Faith and community leader participation'
  ) {
    const statementBody = enquiry.statementText || enquiry.message;
    if (statementBody) {
      const newStmt: StatementOfSupport = {
        id: `stmt-sub-${enquiry.id}`,
        fullName: enquiry.fullName,
        position: enquiry.position || 'Community Leader',
        organisation: enquiry.organisation || 'Australia',
        statement: statementBody,
        photoUrl: enquiry.photoUrl,
        status: 'draft',
        displayOrder: state.statements.length + 1,
      };
      nextStatements = [...state.statements, newStmt];
    }
  }

  const nextState: PrototypeStoreState = {
    ...state,
    enquiries: [enquiry, ...state.enquiries],
    organisations: nextOrganisations,
    statements: nextStatements,
  };
  saveStoreState(nextState);

  return { ok: true, nextState, enquiry };
}

export function updateSubmissionModeration(
  state: PrototypeStoreState,
  id: string,
  moderationStatus: ModerationStatus
): PrototypeStoreState {
  const nextState: PrototypeStoreState = {
    ...state,
    userSubmissions: state.userSubmissions.map((s) => (s.id === id ? { ...s, moderationStatus } : s)),
  };
  saveStoreState(nextState);
  return nextState;
}

export function deleteSubmissionFromStore(
  state: PrototypeStoreState,
  id: string
): PrototypeStoreState {
  const nextState: PrototypeStoreState = {
    ...state,
    userSubmissions: state.userSubmissions.filter((s) => s.id !== id),
  };
  saveStoreState(nextState);
  return nextState;
}

export function setEnquiryDoneInStore(
  state: PrototypeStoreState,
  id: string,
  done: boolean
): PrototypeStoreState {
  const nextState: PrototypeStoreState = {
    ...state,
    enquiries: state.enquiries.map((e) => (e.id === id ? { ...e, done } : e)),
  };
  saveStoreState(nextState);
  return nextState;
}

export function deleteEnquiryFromStore(
  state: PrototypeStoreState,
  id: string
): PrototypeStoreState {
  const nextState: PrototypeStoreState = {
    ...state,
    enquiries: state.enquiries.filter((e) => e.id !== id),
  };
  saveStoreState(nextState);
  return nextState;
}

function makeCmsId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export function addStatementToStore(
  state: PrototypeStoreState,
  input: Omit<StatementOfSupport, 'id' | 'displayOrder'>
): PrototypeStoreState {
  const nextItem: StatementOfSupport = {
    ...input,
    id: makeCmsId('stmt'),
    displayOrder: state.statements.length + 1,
  };
  const nextState: PrototypeStoreState = {
    ...state,
    statements: [...state.statements, nextItem],
  };
  saveStoreState(nextState);
  return nextState;
}

export function updateStatementInStore(
  state: PrototypeStoreState,
  id: string,
  partial: Partial<Omit<StatementOfSupport, 'id' | 'displayOrder'>>
): PrototypeStoreState {
  const nextState: PrototypeStoreState = {
    ...state,
    statements: state.statements.map((item) =>
      item.id === id ? { ...item, ...partial, id: item.id, displayOrder: item.displayOrder } : item
    ),
  };
  saveStoreState(nextState);
  return nextState;
}

export function setStatementStatusInStore(
  state: PrototypeStoreState,
  id: string,
  status: PublicationStatus
): PrototypeStoreState {
  const nextState: PrototypeStoreState = {
    ...state,
    statements: state.statements.map((item) => (item.id === id ? { ...item, status } : item)),
  };
  saveStoreState(nextState);
  return nextState;
}

export function deleteStatementFromStore(state: PrototypeStoreState, id: string): PrototypeStoreState {
  const nextState: PrototypeStoreState = {
    ...state,
    statements: state.statements.filter((item) => item.id !== id),
  };
  saveStoreState(nextState);
  return nextState;
}

export function addOrganisationToStore(
  state: PrototypeStoreState,
  input: Omit<SupportingOrganisation, 'id' | 'displayOrder'>
): PrototypeStoreState {
  const nextItem: SupportingOrganisation = {
    ...input,
    id: makeCmsId('org'),
    displayOrder: state.organisations.length + 1,
  };
  const nextState: PrototypeStoreState = {
    ...state,
    organisations: [...state.organisations, nextItem],
  };
  saveStoreState(nextState);
  return nextState;
}

export function updateOrganisationInStore(
  state: PrototypeStoreState,
  id: string,
  partial: Partial<Omit<SupportingOrganisation, 'id' | 'displayOrder'>>
): PrototypeStoreState {
  const nextState: PrototypeStoreState = {
    ...state,
    organisations: state.organisations.map((item) =>
      item.id === id ? { ...item, ...partial, id: item.id, displayOrder: item.displayOrder } : item
    ),
  };
  saveStoreState(nextState);
  return nextState;
}

export function setOrganisationStatusInStore(
  state: PrototypeStoreState,
  id: string,
  status: PublicationStatus
): PrototypeStoreState {
  const nextState: PrototypeStoreState = {
    ...state,
    organisations: state.organisations.map((item) => (item.id === id ? { ...item, status } : item)),
  };
  saveStoreState(nextState);
  return nextState;
}

export function deleteOrganisationFromStore(state: PrototypeStoreState, id: string): PrototypeStoreState {
  const nextState: PrototypeStoreState = {
    ...state,
    organisations: state.organisations.filter((item) => item.id !== id),
  };
  saveStoreState(nextState);
  return nextState;
}

export function addMediaReleaseToStore(
  state: PrototypeStoreState,
  input: Omit<MediaRelease, 'id' | 'slug'>
): PrototypeStoreState {
  const slug =
    input.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || makeCmsId('release');
  const nextItem: MediaRelease = {
    ...input,
    id: makeCmsId('mr'),
    slug,
  };
  const nextState: PrototypeStoreState = {
    ...state,
    mediaReleases: [nextItem, ...state.mediaReleases],
  };
  saveStoreState(nextState);
  return nextState;
}

export function updateMediaReleaseInStore(
  state: PrototypeStoreState,
  id: string,
  partial: Partial<Omit<MediaRelease, 'id' | 'slug'>>
): PrototypeStoreState {
  const nextState: PrototypeStoreState = {
    ...state,
    mediaReleases: state.mediaReleases.map((item) =>
      item.id === id ? { ...item, ...partial, id: item.id, slug: item.slug } : item
    ),
  };
  saveStoreState(nextState);
  return nextState;
}

export function setMediaReleaseStatusInStore(
  state: PrototypeStoreState,
  id: string,
  status: PublicationStatus
): PrototypeStoreState {
  const nextState: PrototypeStoreState = {
    ...state,
    mediaReleases: state.mediaReleases.map((item) => (item.id === id ? { ...item, status } : item)),
  };
  saveStoreState(nextState);
  return nextState;
}

export function deleteMediaReleaseFromStore(state: PrototypeStoreState, id: string): PrototypeStoreState {
  const nextState: PrototypeStoreState = {
    ...state,
    mediaReleases: state.mediaReleases.filter((item) => item.id !== id),
  };
  saveStoreState(nextState);
  return nextState;
}

export function addMediaCoverageToStore(
  state: PrototypeStoreState,
  input: Omit<MediaCoverageItem, 'id'>
): PrototypeStoreState {
  const nextItem: MediaCoverageItem = {
    ...input,
    id: makeCmsId('cov'),
  };
  const nextState: PrototypeStoreState = {
    ...state,
    mediaCoverage: [nextItem, ...state.mediaCoverage],
  };
  saveStoreState(nextState);
  return nextState;
}

export function updateMediaCoverageInStore(
  state: PrototypeStoreState,
  id: string,
  partial: Partial<Omit<MediaCoverageItem, 'id'>>
): PrototypeStoreState {
  const nextState: PrototypeStoreState = {
    ...state,
    mediaCoverage: state.mediaCoverage.map((item) =>
      item.id === id ? { ...item, ...partial, id: item.id } : item
    ),
  };
  saveStoreState(nextState);
  return nextState;
}

export function setMediaCoverageStatusInStore(
  state: PrototypeStoreState,
  id: string,
  status: PublicationStatus
): PrototypeStoreState {
  const nextState: PrototypeStoreState = {
    ...state,
    mediaCoverage: state.mediaCoverage.map((item) => (item.id === id ? { ...item, status } : item)),
  };
  saveStoreState(nextState);
  return nextState;
}

export function deleteMediaCoverageFromStore(state: PrototypeStoreState, id: string): PrototypeStoreState {
  const nextState: PrototypeStoreState = {
    ...state,
    mediaCoverage: state.mediaCoverage.filter((item) => item.id !== id),
  };
  saveStoreState(nextState);
  return nextState;
}

export function addResourceToStore(
  state: PrototypeStoreState,
  input: Omit<CampaignResource, 'id'>
): PrototypeStoreState {
  const nextItem: CampaignResource = {
    ...input,
    id: makeCmsId('res'),
  };
  const nextState: PrototypeStoreState = {
    ...state,
    resources: [nextItem, ...state.resources],
  };
  saveStoreState(nextState);
  return nextState;
}

export function updateResourceInStore(
  state: PrototypeStoreState,
  id: string,
  partial: Partial<Omit<CampaignResource, 'id'>>
): PrototypeStoreState {
  const nextState: PrototypeStoreState = {
    ...state,
    resources: state.resources.map((item) =>
      item.id === id ? { ...item, ...partial, id: item.id } : item
    ),
  };
  saveStoreState(nextState);
  return nextState;
}

export function setResourceStatusInStore(
  state: PrototypeStoreState,
  id: string,
  status: PublicationStatus
): PrototypeStoreState {
  const nextState: PrototypeStoreState = {
    ...state,
    resources: state.resources.map((item) => (item.id === id ? { ...item, status } : item)),
  };
  saveStoreState(nextState);
  return nextState;
}

export function deleteResourceFromStore(state: PrototypeStoreState, id: string): PrototypeStoreState {
  const nextState: PrototypeStoreState = {
    ...state,
    resources: state.resources.filter((item) => item.id !== id),
  };
  saveStoreState(nextState);
  return nextState;
}

export function getVisibleResources(
  resources: CampaignResource[],
  selectedCategory = 'All'
): CampaignResource[] {
  return resources.filter(
    (r) => r.status === 'published' && (selectedCategory === 'All' || r.category === selectedCategory)
  );
}

export function getVisibleMediaReleases(releases: MediaRelease[]): MediaRelease[] {
  return releases
    .filter((rel) => rel.status === 'published')
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

export function getVisibleMediaCoverage(
  coverage: MediaCoverageItem[],
  coverageFilter = 'All'
): MediaCoverageItem[] {
  return coverage.filter(
    (item) => item.status === 'published' && (coverageFilter === 'All' || item.mediaType === coverageFilter)
  );
}
