/**
 * Round 250 (the second review's round 89; REVIEW 77, step two, and its finding 77.12): ready-made views. Each is a browse
 * address with a name, and the name is the rule that made it: the page titles each one with the browse engine's own
 * `titleOf`, the words the browse page heads that address with, so a view's name can never say more than its filters do
 * (rule 3: no written text about a species). Its count is what the address gives today, read from the same index.
 *
 * Two of the review's examples are not here, and the record says why: "native to one region only" (the index's filter
 * "only there" needs the regions ticked; no filter counts a species' regions) and "added this week" (the index holds no
 * day a species was added).
 */
import { EMPTY, queryString, type BrowseQuery } from './engine';

export interface ReadyView {
  /** A stable name for the view, its anchor on /views. */
  id: string;
  /** The filters, as the browse page reads them from an address. */
  q: Partial<BrowseQuery>;
}

/** In this order on /views: cold, dry and wet habitats, then the kinds of plant growers ask after. Round 251: a view of the
 *  fog deserts' succulents in place of orchids of wet, freezing winters, which held no species in the live index. */
export const READY_VIEWS: readonly ReadyView[] = [
  { id: 'arid-record-low-20', q: { group: ['arid'], cold: ['m20'], sort: 'low' } },
  { id: 'geophyte-cape-wet-winters', q: { r: ['CPP'], group: ['geophyte'], season: ['wet-winters'] } },
  { id: 'under-100-mm', q: { rain: ['r100'] } },
  { id: 'little-rain-fog', q: { season: ['little-rain'] } },
  { id: 'over-2000-mm', q: { rain: ['wet'] } },
  { id: 'cold-nights', q: { night: ['m10'], sort: 'night' } },
  { id: 'arid-little-rain', q: { group: ['arid'], season: ['little-rain'] } },
  { id: 'carnivorous', q: { group: ['carnivore'] } }
];

/** The view's whole query: no filter but its own. */
export const queryOfView = (v: ReadyView): BrowseQuery => ({ ...EMPTY, ...v.q });

/** The view's browse address. */
export const hrefOfView = (v: ReadyView): string => `/browse${queryString(queryOfView(v))}`;
