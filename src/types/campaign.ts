import type { AustralianState } from '../data/australianLocations';

export const GOOD_DEED_CATEGORIES = [
  'Kindness',
  'A kind word or encouragement',
  'Compassion',
  'Generosity',
  'Helping someone',
  'Forgiveness',
  'Community service',
  'Other good deed',
] as const;

export type GoodDeedCategory = (typeof GOOD_DEED_CATEGORIES)[number];

export const ENQUIRY_CATEGORIES = [
  'General enquiry',
  'Statement of Support',
  'Faith and community leader participation',
  'Supporting organisation',
  'Media enquiry',
  'Campaign resources',
  'Volunteer or partnership enquiry',
] as const;

export type EnquiryCategory = (typeof ENQUIRY_CATEGORIES)[number];

export type ModerationStatus = 'approved' | 'pending' | 'hidden';
export type PublicationStatus = 'draft' | 'approved' | 'published';

export interface GoodDeedSubmission {
  id: string;
  campaignYear: number;
  createdAt: string;
  postcode: string;
  localityId: string;
  suburb: string;
  state: AustralianState;
  lat: number;
  lng: number;
  category: GoodDeedCategory;
  description?: string;
  status: 'recorded';
  moderationStatus: ModerationStatus;
  isDemo: boolean;
}

export interface LocalityAggregate {
  localityId: string;
  suburb: string;
  postcode: string;
  state: AustralianState;
  lat: number;
  lng: number;
  count: number;
  categories?: Partial<Record<GoodDeedCategory, number>>;
  lastUpdated: string;
  isDemo: boolean;
}

export interface PublicDeedFeedItem {
  id: string;
  localityId: string;
  suburb: string;
  state: AustralianState;
  postcode: string;
  category: GoodDeedCategory;
  createdAt: string;
}

export interface NationalStats {
  totalDeeds: number;
  communitiesIlluminated: number;
  statesParticipating: number;
  stateBreakdown: Record<AustralianState, number>;
}

export interface StatementOfSupport {
  id: string;
  fullName: string;
  position: string;
  organisation: string;
  photoUrl?: string;
  statement: string;
  videoUrl?: string;
  status: PublicationStatus;
  displayOrder: number;
}

export interface SupportingOrganisation {
  id: string;
  name: string;
  logoUrl?: string;
  website?: string;
  category: string;
  status: PublicationStatus;
  displayOrder: number;
}

export interface MediaRelease {
  id: string;
  title: string;
  slug: string;
  summary: string;
  fullContent: string;
  publishedAt: string;
  imageUrl?: string;
  pdfUrl?: string;
  status: PublicationStatus;
}

export interface MediaCoverageItem {
  id: string;
  title: string;
  organisation: string;
  publishedAt: string;
  mediaType: 'Television' | 'Radio' | 'Newspaper' | 'Online' | 'Video';
  externalUrl: string;
  status: PublicationStatus;
}

export interface CampaignResource {
  id: string;
  title: string;
  category:
    | 'Official Logos'
    | 'Social Media Resources'
    | 'Printable Resources'
    | 'National Campaign Documents'
    | 'Faith Community Resources'
    | 'Schools & Workplaces'
    | 'Videos';
  description: string;
  fileFormat: string;
  downloadUrl?: string;
  downloadFilename?: string;
  generatedTextContent?: string;
  status: PublicationStatus;
}

export interface ContactEnquiry {
  id: string;
  createdAt: string;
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
  done?: boolean;
}

export interface HomeMediaPairItem {
  videoUrl: string;
  pdfUrl: string;
  pdfLabel?: string;
}

export interface SlideshowImageItem {
  id: string;
  url: string;
  alt?: string;
  order: number;
}

export interface MediaPageVideoItem {
  url: string;
  caption?: string;
}

export interface CampaignSettings {
  campaignYear: number;
  campaignDateLabel: string;
  launchDateLabel: string;
  launchTimeLabel: string;
  launchLocationLabel: string;
  launchIsProvisional: boolean;
  showHomeMediaLaunch?: boolean;
  showMediaPageLaunch?: boolean;
  showUnderConstructionBanner: boolean;
  showStoryVideo: boolean;
  storyVideoUrl: string;
  storyVideoCaption?: string;
  storyVideoUrl2?: string;
  storyVideoCaption2?: string;
  storyVideoUrl3?: string;
  storyVideoCaption3?: string;
  homeMediaPairsHeading?: string;
  homeMediaPairs?: HomeMediaPairItem[];
  showHomeSlideshow?: boolean;
  homeSlideshowHeading?: string;
  homeSlideshowIntervalMs?: number;
  homeSlideshowPreventDownload?: boolean;
  homeSlideshowDriveFolderName?: string;
  homeSlideshowDriveFolderId?: string;
  homeSlideshowImages?: SlideshowImageItem[];
  homeSlideshowSyncedAt?: string;
  mediaPageVideosHeading?: string;
  mediaPageVideos?: MediaPageVideoItem[];
  showSocialSection: boolean;
  socialLinks: {
    facebook: string;
    instagram: string;
    linkedin: string;
    youtube: string;
  };
  initiatingAttribution: string;
}
