/**
 * The More menu's five rows, and the ways to find a plant (round 450; the owner's ask of 30 December 2026). The menu was
 * nineteen links in one column. It is five rows now, three of them groups that open one at a time; the ways to find a
 * plant are one list, which the front page's "More ways to find a plant" opens too.
 */
import { ABOUT_PAGES, MORE_ABOUT, ALL_ABOUT_HREF } from './about-pages';

export interface MenuLink { href: string; label: string }
export interface MenuGroup { label: string; items: readonly MenuLink[] }

/** Left by a whole load, and not asked for on a hover: another site's, and the one that answers by a redirect to another plant each time. */
export const relOf = (href: string) => (/^http|random$/.test(href) ? 'external' : undefined);

export const WAYS: readonly MenuLink[] = [
  { href: '/browse', label: 'Browse with filters' },
  { href: '/browse#map', label: 'Pick on a map' }, // the owner's ask of 31 December 2026 (UTC): the region picker of round 87, open
  { href: '/region#where', label: 'Native where you live' },
  { href: '/climate-like-yours', label: 'A climate like yours' }, // round 451, with the next
  // Round 469, at the owner's word: "Native plants in flower" is out of the menu (a region's page leads to it), and the Houseplants page is gone.
  { href: '/group', label: 'Plant groups' },
  { href: '/genus', label: 'Genera' },
  { href: '/family', label: 'Families' },
  { href: '/region', label: 'Regions' },
  { href: '/views', label: 'Ready-made views' },
  { href: '/compare', label: 'Compare species' },
  { href: '/random', label: 'A plant at random' }
];

/** The group whose last row is the example collection's. */
export const YOURS = 'Your plants';

export const MENU: ReadonlyArray<MenuLink | MenuGroup> = [
  { label: 'Find a plant', items: [{ href: '/', label: 'Reference' }, ...WAYS] },
  {
    label: YOURS,
    items: [
      { href: '/plants', label: 'My plants' },
      { href: '/today', label: 'Today' },
      { href: '/places', label: 'Spaces' }, // round 121 (MYPLANTS 29, the owner's decision 1): headings and menus say Spaces
      { href: '/propagation', label: 'Propagation' },
      { href: '/labels', label: 'Labels' },
      { href: '/backup', label: 'Backup' },
      { href: '/sync', label: 'Sync' }
    ]
  },
  { href: '/growers', label: 'Growers' },
  { href: '/settings', label: 'Settings' },
  {
    label: 'About',
    items: [
      // Round 198 (the review hand-off's 72.20, 72.9): the about pages' one list, its first four and "All about pages",
      // then the glossary at its own address. The first is named in full here, under a row that says About already.
      ...ABOUT_PAGES.slice(0, MORE_ABOUT).map((a) => ({ href: a.href, label: a.id === 'about' ? 'About Cultifolio' : a.label })),
      { href: ALL_ABOUT_HREF, label: 'All about pages' },
      { href: '/glossary', label: 'Glossary' },
      { href: 'https://github.com/zomethingje-eng/cultifolio', label: 'Source' }
    ]
  }
];

/** The page at `path` is this link's, or under it; the reference's own link has the species pages too. */
export const isHere = (href: string, path: string): boolean => (href === '/' ? path === '/' || path.startsWith('/species') : path === href || path.startsWith(`${href}/`));
