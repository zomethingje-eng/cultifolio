/** What the top bar says. Detail pages set it; list pages leave it to the section name. */
export type CrumbPart = { label: string; href?: string };
export const crumb = $state<{ parts: CrumbPart[] }>({ parts: [] });
export function setCrumb(parts: CrumbPart[]) {
  crumb.parts = parts;
}

// Round 331: the trail from the route alone, which the server can draw. A page that set its trail in an effect drew it only
// after it started, so the server's bar had no trail, no back link and the whole wordmark, and the bar moved at start (round
// 318's audit: the search box 346 to 122 px at 1280, the wordmark 102 to 40 px at 390). These pages' trails are fixed by the
// route and live here, the one place they are written; the pages no longer set them.
const TRAILS: Record<string, CrumbPart[]> = {
  '/about/corrections': [{ label: 'About', href: '/about' }, { label: 'Corrections' }],
  '/about/data': [{ label: 'About', href: '/about' }, { label: 'The data' }],
  '/about/formats': [{ label: 'About', href: '/about' }, { label: 'Formats' }],
  '/about/how': [{ label: 'About', href: '/about' }, { label: 'How it is made' }],
  '/about/posting': [{ label: 'About', href: '/about' }, { label: 'Posting terms' }],
  '/about/privacy': [{ label: 'About', href: '/about' }, { label: 'Privacy' }],
  '/about/questions': [{ label: 'About', href: '/about' }, { label: 'Questions' }],
  '/changes': [{ label: 'About', href: '/about' }, { label: 'Changes' }],
  '/backup': [{ label: 'My plants', href: '/plants' }, { label: 'Backup' }],
  '/labels': [{ label: 'My plants', href: '/plants' }, { label: 'Labels' }],
  '/sync': [{ label: 'My plants', href: '/plants' }, { label: 'Sync' }],
  '/plants/flowering': [{ label: 'My plants', href: '/plants' }, { label: 'Flowering calendar' }],
  '/plants/gone': [{ label: 'My plants', href: '/plants' }, { label: 'No longer held' }],
  '/plants/import': [{ label: 'My plants', href: '/plants' }, { label: 'Import' }],
  '/plants/new': [{ label: 'My plants', href: '/plants' }, { label: 'Add a plant' }],
  '/plants/report': [{ label: 'My plants', href: '/plants' }, { label: 'Collection report' }],
  '/plants/walk': [{ label: 'My plants', href: '/plants' }, { label: 'Photo walk' }],
  '/propagation/new': [{ label: 'Propagation', href: '/propagation' }, { label: 'New batch' }],
  '/propagation/offer': [{ label: 'Propagation', href: '/propagation' }, { label: 'Seed I can offer' }],
  '/compare': [{ label: 'Species', href: '/' }, { label: 'Compare' }],
  '/desk': [{ label: 'Settings', href: '/settings' }, { label: "The editor's desk" }],
};
/** The routes whose trails are fixed (r331b holds that none of their pages sets one). */
export const FIXED_TRAIL_ROUTES = Object.keys(TRAILS);

/**
 * The trail as far as the route says it, and whether it is held: a trail whose last label is the grower's record, which only
 * the device has (a plant, a batch, a space). The server draws a held trail's first part, the back link and an empty last
 * label, and the bar gives a held trail a fixed width (+layout.svelte), so the name's arrival at start moves nothing beside it;
 * the page's own setCrumb then fills it in. Any other route has no trail here (the species page sets its own, round 331's
 * record).
 */
export function routeCrumb(id: string | null, params: Record<string, string>, url: URL): { parts: CrumbPart[]; held: boolean } {
  if (id && TRAILS[id]) return { parts: TRAILS[id], held: false };
  // The query only where the trail needs it: a prerendered page (the about pages, changes) may not read it at all.
  const loss = () => url.searchParams.get('kind') === 'loss';
  const enc = encodeURIComponent;
  switch (id) {
    case '/plants/[acc]':
      return { parts: [{ label: 'My plants', href: '/plants' }, { label: '' }], held: true };
    case '/plants/[acc]/report':
      return { parts: [{ label: 'My plants', href: '/plants' }, { label: '', href: `/plants/${enc(params.acc)}` }, { label: loss() ? 'Loss report' : 'Report' }], held: true };
    case '/propagation/[id]':
      return { parts: [{ label: 'Propagation', href: '/propagation' }, { label: '' }], held: true };
    case '/propagation/[id]/report':
      return { parts: [{ label: 'Propagation', href: '/propagation' }, { label: '', href: `/propagation/${enc(params.id)}` }, { label: loss() ? 'Loss report' : 'Report' }], held: true };
    case '/places/[id]':
      return { parts: [{ label: 'Spaces', href: '/places' }, { label: '' }], held: true };
    case '/plants/round': {
      const space = url.searchParams.get('space');
      return space
        ? { parts: [{ label: 'My plants', href: '/plants' }, { label: '', href: `/places/${enc(space)}` }, { label: 'Photo round' }], held: true }
        : { parts: [{ label: 'My plants', href: '/plants' }, { label: 'Photo round' }], held: false };
    }
  }
  return { parts: [], held: false };
}
