/**
 * The about pages, one list in one order (round 198; the review hand-off's 72.20). The about pages' own row, the More
 * menu and the footer each listed a different set; Corrections was only in the row, Privacy only in the footer, and
 * Posting terms in none. All three now read this list: the row and the footer whole, More the first four and "All about
 * pages" (the row on /about). Questions (round 196) follows the four the hand-off names first.
 */
export interface AboutPage { id: string; href: string; label: string }

export const ABOUT_PAGES: readonly AboutPage[] = [
  { id: 'about', href: '/about', label: 'About' },
  { id: 'how', href: '/about/how', label: 'How it is made' },
  { id: 'data', href: '/about/data', label: 'The data' },
  { id: 'privacy', href: '/about/how#privacy', label: 'Privacy' },
  { id: 'questions', href: '/about/questions', label: 'Questions' },
  { id: 'corrections', href: '/about/corrections', label: 'Corrections' },
  { id: 'changes', href: '/changes', label: 'Changes' },
  { id: 'formats', href: '/about/formats', label: 'Formats' },
  { id: 'posting', href: '/about/posting', label: 'Posting terms' }
];

/** How many of the list More shows before "All about pages". */
export const MORE_ABOUT = 4;
/** Where "All about pages" leads: the about pages' row on /about. */
export const ALL_ABOUT_HREF = '/about#about-pages';
