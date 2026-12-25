export type SiteCategory =
  | 'All'
  | 'Product'
  | 'Editorial'
  | 'E-Commerce'
  | 'Architecture'
  | 'Interactive';

export type HostingMode = 'html' | 'url';

export type CardLayoutSize = 'standard' | 'wide';
export type CardSurfaceStyle = 'dark' | 'navy' | 'minimal';
export type CardAspectRatio = '16/10' | '4/3' | '5/4';
export type CardPreviewMode = 'embed' | 'cover';

export interface CardAppearance {
  layoutSize: CardLayoutSize;
  surfaceStyle: CardSurfaceStyle;
  aspectRatio: CardAspectRatio;
  previewMode: CardPreviewMode;
  showPalette: boolean;
  showClient: boolean;
}

export const DEFAULT_CARD_APPEARANCE: CardAppearance = {
  layoutSize: 'standard',
  surfaceStyle: 'dark',
  aspectRatio: '16/10',
  previewMode: 'embed',
  showPalette: true,
  showClient: true,
};

export interface HostedSite {
  id: string;
  title: string;
  slug: string;
  category: Exclude<SiteCategory, 'All'>;
  year: string;
  client: string;
  summary: string;
  role: string;
  stack: string;
  accentColor: string;
  palette: string[];
  hostingMode: HostingMode;
  htmlContent?: string;
  externalUrl?: string;
  featured?: boolean;
  isCustom?: boolean;
  isPrivate?: boolean;
  appearance?: CardAppearance;
  createdAt: number;
}

export interface SocialLink {
  id: string;
  platform: string;
  handle: string;
  url: string;
}

export interface StudioProfile {
  wordmark: string;
  fullName: string;
  headline: string;
  tagline: string;
  introNote: string;
  heroDescription: string;
  bio: string;
  location: string;
  foundedYear: string;
  websitesDisplayCount: string;
  industriesServedCount: string;
  socials: SocialLink[];
}

export interface ClientReview {
  id: string;
  clientName: string;
  business: string;
  quote: string;
  rating: number;
  year: string;
  hidden?: boolean;
  createdAt: number;
}
