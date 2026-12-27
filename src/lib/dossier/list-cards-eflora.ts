/**
 * Round 418: the e-Flora of South Africa's two cards, joined to `list-cards.ts` by one line: where a plant grows and when
 * it flowers, each in the words of one published work (scripts/lists/eflora.ts holds the rules; the reviewer's replies 118
 * and 119). A card draws a row for each area the works cover, one of them filled on a page: the head names that area.
 *
 * Every page that shows nothing of a card says one and the same thing in "Lists asked for this page" (`noneSays`), whatever the
 * reason: a page whose only text named a place must not say that a text was held back.
 */
import type { ListCard } from './lists';
import { EFLORA_AREAS, EFLORA_HABITAT_FOLD } from './eflora-areas';

const CREDIT = '{e-Flora of South Africa}';
const NOTHING = 'no text shown: none is given, or it is left out by our rules';
/** The site's words beside a work's months: not the work's own, so outside the quotation marks. */
const FLOWERING_NOTE = 'months as written, southern hemisphere';
const OUTSIDE = 'Kew gives it no native area in South Africa';
/** The two cards read one source: its name, then which of its texts. The footer counts it once (`sourceCount`, by the credit). */
const SOURCE = 'e-Flora of South Africa (South African National Biodiversity Institute), v1.42 of 26 July 2023';
const base = {
  shown: true,
  set: 'open',
  name: 'e-Flora of South Africa',
  credit: 'e-Flora of South Africa',
  url: 'https://ipt.sanbi.org.za/resource?r=flora_descriptions',
  version: 'v1.42',
  publisher: 'SANBI',
  licence: 'CC BY 4.0, and only texts whose own citation is marked CC BY',
  licenceUrl: 'https://creativecommons.org/licenses/by/4.0/',
  licenceRead: '2026-12-26',
  files: [{ file: 'dwca-flora_descriptions-v1.42.zip', bytes: 15561518, sha256: '157fe16ca6a5698df24fca4796aec2d69a8da20fd38a3bd36633eb0d5cdedfe4' }]
} as const;

export const LIST_CARDS_EFLORA: readonly ListCard[] = [
  {
    ...base,
    id: 'eflora-habitat',
    source: `${SOURCE}: habitat texts from published works, each named on its page`,
    // Round 425 (Design's reply 30): moved, whole, from "Where it grows wild" to under "Habitat in brief", where a reader looks for it.
    section: 'brief',
    order: 35,
    label: 'Habitat in South Africa',
    part: 'Where a plant native to South Africa grows, in the words of one published work',
    rows: EFLORA_AREAS.map((a, i) => ({ key: a.id, section: 'brief' as const, order: 35, label: a.grows, parts: [i * 2], work: i * 2 + 1, sentences: EFLORA_HABITAT_FOLD, credit: CREDIT })),
    asked: { name: 'Habitat · e-Flora of South Africa', covers: OUTSIDE, noneSays: NOTHING },
    notes: ['One text a page. A work on the whole of South Africa or southern Africa, or a revision of the plant’s group, comes before a flora of one region, and that before any other paper; within each, the newest. The words are the work’s own. A text that says only an altitude, or how widespread the plant is, is not shown, nor one that names anywhere narrower than a region, on any page. Where no text is shown, "Lists asked for this page" says one thing, whatever the reason.']
  },
  {
    ...base,
    id: 'eflora-flowering',
    source: `${SOURCE}: flowering times from published works, each named on its page`,
    section: 'flower',
    order: 10,
    label: 'Flowering time in South Africa',
    part: 'When a plant native to South Africa flowers there, where fewer than ten flowering observations are counted',
    rows: EFLORA_AREAS.map((a, i) => ({ key: a.id, section: 'flower' as const, order: 10, label: a.flowers, parts: [i * 2], work: i * 2 + 1, note: FLOWERING_NOTE, credit: CREDIT })),
    asked: { name: 'Flowering time · e-Flora of South Africa', covers: OUTSIDE, noneSays: NOTHING },
    notes: ['The months are the work’s own, in the southern hemisphere, and are never added to the observations counted by month. Shown where fewer than ten observations are counted. Two works that share no month are both shown.']
  }
];
