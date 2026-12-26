import { error } from '@sveltejs/kit';
import { corpusOf, browseOf, countRender } from '$lib/browse/load.server';
import { rowsWhere, lowAt, lowParts, GENUS_PAGE_MIN } from '$lib/browse/engine';
import { slugAt, habitatAt, readRowAt } from '$lib/browse/table';
import { spanOf } from '$dossier/read-day';
import { climateWordOf } from '$lib/browse/climate-words';
import { unitsFor } from '$lib/server/units';
import type { SeasonKey } from '$core/season-key';
import type { PageServerLoad } from './$types';

/**
 * /genus/<slug>/sheet (round 180; the review hand-off's round 82, finding 82.2): the genus as one printed sheet, "the
 * coldest night on record at one typical spot in each species' habitat", coldest first (those with no rank after the others, as in the genus page's own order; round 404), each row with the records the
 * climate rests on, the rain a year and the season; the species with no figure listed after, each with why (rule 2:
 * not derived is never left off). The sources and the day are on the sheet. Read from the browse table the genus page
 * reads, so the two never disagree.
 */
export type SheetRow = { name: string; slug: string; common: string; low: number | null; rec: number | null; rain: number | null; yr: SeasonKey | null; /** Round 398: the low was read in a weather cell part sea. */ sea?: true; /** Round 414: stations show the rain far too high. */ wet?: true; why: string | null };

export const load: PageServerLoad = async ({ params, platform, fetch, locals, getClientAddress, cookies, request, setHeaders }) => {
  await countRender(platform, getClientAddress);
  const c = await corpusOf(locals, platform, fetch);
  const p = await browseOf(c, platform, fetch);
  const g = p.genusBySlug.get(params.slug);
  if (g === undefined) error(404, { message: 'The reference holds no genus of this name', browse: true });
  const rows = rowsWhere(p, { genus: g });
  if (rows.length < GENUS_PAGE_MIN) error(404, { message: 'A genus of one species has no sheet: its species page holds its figures', browse: true });
  const t = p.t;
  const seas = new Set(t.sea ?? []), wets = new Set(t.wet ?? []);
  const parts = lowParts(t);
  const all = rows.map((i) => {
    const low = lowAt(p.lows, i);
    const h = habitatAt(t, i);
    const word = climateWordOf(t.climate[i], t.gbif[i]);
    // Why a row has no record low, in the browse words: a climate with no record low shown (a sea cell, a lapse, records
    // placed loosely: its page says which), or the climate's own word.
    const why = low !== null ? null : word === 'known' ? 'no record low derived (its page says why)' : `not derived: habitat climate ${word}`;
    return { part: parts[i], name: t.name[i], slug: slugAt(t, i), common: t.common[i], low, rec: h.rec, rain: h.rain, yr: h.yr, ...(low !== null && seas.has(i) ? { sea: true as const } : {}), ...(h.rain !== null && wets.has(i) ? { wet: true as const } : {}), why };
  });
  const ranked = all.filter((r) => r.low !== null).sort((a, b) => a.part - b.part || a.low! - b.low! || a.name.localeCompare(b.name));
  const withLow: SheetRow[] = ranked.map(({ part: _, ...r }) => r);
  const without: SheetRow[] = all.filter((r) => r.low === null).map(({ part: _, ...r }) => r).sort((a, b) => a.name.localeCompare(b.name));
  setHeaders({ 'cache-control': 'public, max-age=300' });
  return {
    units: unitsFor(cookies, request),
    genus: p.genera[g],
    slug: params.slug,
    // Round 311 (C5, the owner's ruling): the span of days the genus' rows were read, said on the sheet in place of the build day.
    read: spanOf(rows.map((i) => readRowAt(t, i))),
    rows: withLow,
    last: ranked.filter((r) => r.part === 1).length,
    without,
    lowsHeld: !!p.lows
  };
};
