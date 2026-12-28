export type NavPage =
  | 'landing'
  | 'subjects'
  | 'dashboard'
  | 'pyq'
  | 'trends'
  | 'mocks'
  | 'simulator'
  | 'tutor'
  | 'revision'
  | 'formulas'
  | 'current-affairs'
  | 'analytics'
  | 'search'
  | 'profile'
  | 'settings'
  | 'admin';

export const ROUTE_PATHS: Record<NavPage, string> = {
  landing: '/',
  subjects: '/subjects',
  dashboard: '/dashboard',
  pyq: '/pyq',
  trends: '/trends',
  mocks: '/mock-tests',
  simulator: '/simulator',
  tutor: '/ai-tutor',
  revision: '/revision',
  formulas: '/formulas',
  'current-affairs': '/current-affairs',
  analytics: '/analytics',
  search: '/search',
  profile: '/profile',
  settings: '/settings',
  admin: '/admin',
};

export const PAGE_TITLES: Record<NavPage, string> = {
  landing: 'Final Revision Home',
  subjects: 'Subjects Hub',
  dashboard: 'Dashboard',
  pyq: 'Question Practice',
  trends: 'Most Repeated Concepts',
  mocks: 'Mock Tests',
  simulator: 'SSC Exam Interface',
  tutor: 'AI Tutor',
  revision: 'Revision Mode',
  formulas: 'Formula & Grammar Sheets',
  'current-affairs': 'Current Affairs',
  analytics: 'Smart Analytics',
  search: 'Search',
  profile: 'Profile',
  settings: 'Settings',
  admin: 'Admin Studio',
};

export function pathToNavPage(pathname: string): NavPage {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/login' || clean === '/signup') return 'dashboard';
  const entries = Object.entries(ROUTE_PATHS) as Array<[NavPage, string]>;
  const match = entries.find(([, route]) => route === clean);
  return match ? match[0] : 'landing';
}
