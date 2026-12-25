import { HostedSite, StudioProfile } from '../types/studio';

export const DEFAULT_STUDIO_PROFILE: StudioProfile = {
  wordmark: 'Samuel Studios',
  fullName: 'Samuel Robert',
  headline: 'Designed with intent. Built to perform.',
  tagline: 'The Web Studio by Samuel Robert',
  introNote: 'Websites for businesses that need one',
  heroDescription:
    'Websites designed for businesses that need one — sharp layouts, fast loading, and ready to preview across desktop, tablet, and mobile screens.',
  bio: 'Samuel Studios designs and builds websites for businesses that need one: sites that look sharp, load fast, and do their job from day one.',
  location: '',
  foundedYear: '2026',
  websitesDisplayCount: '',
  industriesServedCount: '',
  socials: [
    {
      id: 'instagram',
      platform: 'Instagram',
      handle: '',
      url: '',
    },
    {
      id: 'facebook',
      platform: 'Facebook',
      handle: '',
      url: '',
    },
    {
      id: 'email',
      platform: 'Email',
      handle: '',
      url: '',
    },
    {
      id: 'github',
      platform: 'GitHub',
      handle: '',
      url: '',
    },
  ],
};

export const INITIAL_HOSTED_SITES: HostedSite[] = [];
