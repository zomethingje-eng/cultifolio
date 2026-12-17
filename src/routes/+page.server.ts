import { READY_VIEWS } from '$lib/browse/views';
import { corpusNow, getDossier, resolveSlug } from '$lib/server/dossiers';
import { frontPhotoOf, frontTileOf, leadFrom } from '$lib/ui/ref/lead-figure';
import { unitsFor } from '$lib/server/units';
import { temp } from '$core/units';
import { catalogueRows, rowItemsOf, featuredOfCorpus, startersOfCorpus, byOf, chipOf, homeWindow, HOME_ITEMS, type Item } from '$lib/server/catalogue';
import { grownChipFrom, grownFrom } from '$lib/ui/ref/most-grown';
import { lookupOf } from '$lib/server/lookup';
import { browseCounts, hasBrowse } from '$lib/browse/load.server';
import { frontReport } from '$lib/server/front-report';
import { FRONT_PAIR, pairSide, type PairSide } from '$lib/ui/front-pair';
import { examplePreview } from '$lib/ui/front-plants';
import { DOORS, startersOn } from '$dossier/starters';
import { sixPropsOf } from '$lib/ui/ref/six-props';
import { growingYear } from '$core/sheet';
import { habitatLatOf } from '$core/hemisphere';
import { slugify } from '$core/names';
import { regionOf } from '$lib/browse/tdwg';
import { changedLately, latestReaders } from '$lib/changes/rounds';
import type { PageServerLoad } from './$types';

/** Rows in the first window: a phone shows about ten; the rest come from /api/rows as the reader nears the end (round forty-seven, 1). */
export { HOME_WINDOW as _WINDOW } from '$lib/server/catalogue';

/** The front page's lead species (round 135, the owner's choice): its coldest night on record, and where it came from. */
const LEAD_SLUG = 'welwitschia-mirabilis';
/** Round 271 (the owner's decision of 17 December 2026): the front page's photograph pinned for a species, by its source's
 *  id: Welwitschia mirabilis in open desert at low sun (iNaturalist, Thibaud Aronson, CC BY-SA, Erongo Region, 2016).
 *  Where the record no longer holds it, the wild rule picks (`frontPhotoOf`). Its crop is the card's own, centred: the plant
 *  fills the card's width, so no crop clears the name written over its foot, and one kept to the foot (tried) cut the
 *  horizon and sky on a phone, which are why it was chosen. */
const FRONT_PIN: Record<string, string> = { 'welwitschia-mirabilis': '145086665' };
export const load: PageServerLoad = async ({ platform, fetch, setHeaders, url, cookies, request, locals }) => {
  // One corpus for the whole page: the rows, the opened row's species and the strip (round fifty-eight).
  const c = locals?.corpus ?? (await corpusNow(platform, fetch)); // the hook's load when it held the page (round fifty-nine)
  const byParam = url.searchParams.get('by');
  const by = byOf(byParam);
  // The climate chips filter the grouped catalogue on the server (`?chip=`): the client used to fetch the whole index to
  // flatten it by chip, which the index's size would make unusable first (round thirty-nine).
  const chip = chipOf(url.searchParams.get('chip'));
  // Short and never stale: HTML names the build's hashed chunks, and a stale page after a deploy would import chunks that are gone.
  setHeaders({ 'cache-control': 'private, max-age=60', vary: 'accept-language, cookie' }); // private: the page is rendered in the reader's units, so no shared cache may hand one reader's page to another
  // The rows: the build's file under the corpus id, else derived from the index and kept (round fifty-three, 2). The one
  // opened row's species: the build's row file since round seventy-six, else from the index.
  const { cat } = await catalogueRows(platform, fetch, by, chip, c);
  const { rows } = cat;
  const look = lookupOf(c, platform, fetch);
  // The window the query asks for, read as the Worker's page cache reads it (hooks.server.ts, `homeQuery`): a value the
  // page would not act on is the same page as none, there and here (round forty-nine, 2).
  const w = homeWindow(cat, url.searchParams);
  const { start, atValid, fromValid } = w;
  type Row = Omit<(typeof rows)[number], 'items'> & { items: Item[] | undefined; itemsAt?: number; itemsCount?: number };
  const opened = w.open ? ((await rowItemsOf(c, platform, fetch, by, chip, w.open)) ?? []) : [];
  const window: Row[] = rows.slice(start, w.end).map((r): Row => {
    if (r.id !== w.open) return { ...r, items: undefined };
    return { ...r, items: opened.slice(w.part, w.part + HOME_ITEMS), itemsAt: w.part, itemsCount: opened.length };
  });
  // "Popular genera" (round seventy-five, the owner's decision; named so since round eighty-two, the second review's 3): a
  // chip like the others, off by default, the same on every device. Its counts always; the genera's names only while it is on, since its search filters the matches by them.
  const genera = await look.genera();
  const g = grownChipFrom(genera);
  const grown = g ? { ...g, names: chip === 'grown' ? [...grownFrom(genera).genera] : undefined } : null;
  // What a stranger sees first: twelve photographed species with a derived climate, one from each of the largest
  // genera, chosen by rule (the most-recorded species of the genus) and rotated by the day so the strip is not editorial.
  // The pool is the build's `featured.json` (round seventy-six), or chosen from the index once per index.
  const pool = await featuredOfCorpus(c, platform, fetch);
  const day = Math.floor(Date.now() / 86_400_000);
  // Of the species without a habitat climate, those whose climate was not checked and those still to be built, counted
  // apart from those with none derived, for the chip (round eighty-two; the independent review's 11: "Without climate
  // 10,573" was 9,653 with none and 920 not checked). The rows partition the species under a chip, so their counts add up;
  // under the other chips, from the "noclimate" chip's rows (a file the build writes, kept as any product is).
  // Of those not checked, the ones whose GBIF records were not asked (no GBIF key) are said apart where the build counted
  // them (`notAsked`, round eighty-five); a file built before has none, and the page then says the two together.
  const sum = (rs: ReadonlyArray<{ notChecked?: number; notAsked?: number; pending?: number }>) => rs.reduce<{ notChecked: number; notAsked: number | null; pending: number }>((a, r) => ({ notChecked: a.notChecked + (r.notChecked ?? 0), notAsked: a.notAsked == null || r.notAsked == null ? (r.notChecked ? null : a.notAsked) : a.notAsked + r.notAsked, pending: a.pending + (r.pending ?? 0) }), { notChecked: 0, notAsked: 0, pending: 0 });
  const without = chip === 'all' || chip === 'noclimate' ? sum(rows) : sum((await catalogueRows(platform, fetch, by, 'noclimate', c)).cat.rows);
  const featured = pool.length ? Array.from({ length: Math.min(12, pool.length) }, (_, i) => pool[(day * 12 + i) % pool.length]) : [];
  // The lead (round eighty-seven; plan D1): one figure from the reference and where it came from, read from the record of
  // the day's first species in the strip that holds it (`leadFrom`). A record that cannot be read leaves the lead out; the
  // page is drawn without it, never with a figure whose source it could not read.
  // Round 135 (the owner's decision, 28 November 2026): Welwitschia mirabilis leads every day; the day's strip is asked
  // only where its record cannot give the lead (a corpus without its climate, as the test corpus is).
  const readLead = async (slug: string) => { const k = await resolveSlug(platform, fetch, slug, c); return k ? getDossier(platform, fetch, k, c) : null; };
  const lead = await leadFrom([{ slug: LEAD_SLUG }, ...featured.filter((f) => f.slug !== LEAD_SLUG)], readLead).catch(() => null);
  // Round 194 (the review hand-off's 72, decision 5): the lead species' six cards, read from its record as its own page
  // reads them (`sixPropsOf`). None where the record is not read.
  const leadD = lead ? await readLead(lead.slug).catch(() => null) : null;
  const leadSix = leadD ? sixPropsOf(leadD) : null;
  // Round 271 (item 6): the hero's year chart follows the species page's month rule; the habitat's hemisphere and whether
  // its months may be shifted, read as that page reads them (`growingYear` at the habitat's latitude).
  const leadYear = leadD && leadD.climate.status === 'ok' && leadD.climate.months.length === 12 ? growingYear(leadD.climate.months, habitatLatOf(leadD)) : null;
  // Round 271 (UX-5 part 3): the front page's blocks, read only where the front page is drawn (no catalogue address).
  const catalogue = byParam != null || !!w.open || chip !== 'all' || fromValid || atValid;
  // The front page's hero takes a wild photograph (`frontPhotoOf`); the catalogue address's lead stays its page's.
  const leadShown = lead && leadD && !catalogue ? { ...lead, photo: frontPhotoOf(leadD, FRONT_PIN[lead.slug]) ?? lead.photo } : lead;
  // Item 7: the fixed pair, each figure read as its own page reads it (`pairSide`); a side not read leaves the pair out.
  const pair = catalogue ? null : await Promise.all(FRONT_PAIR.map(async (slug) => { const d = await readLead(slug).catch(() => null); return d ? pairSide(slug, d.name.scientific, sixPropsOf(d), frontPhotoOf(d, FRONT_PIN[slug])) : null; })).then(([x, y]) => (x && y ? ([x, y] as [PairSide, PairSide]) : null));
  // Item 8 (amendment 2): the live reports' count and the newest first report, which the editor has read.
  const u = unitsFor(cookies, request);
  const growersFront = catalogue ? null : await frontReport(platform as never, (x) => temp(x, u, 1));
  // Item 9: the example collection's preview, for a device with no plants (the browser draws its own collection's).
  const examplePlants = catalogue ? null : await examplePreview().catch(() => null);
  // The Browse table (round eighty-seven; the review of stage 1, B1 and B2). Where the corpus has a browse table
  // (`hasBrowse`), its rows are the browse pages, each with the count its page lists: the TDWG level-3 regions /region
  // names, the families /family lists, the genera with a page /genus lists, and "Grown by someone", the species with
  // iNaturalist observations in cultivation as /browse?grown=1 counts them. All from the build's few bytes of browse
  // counts, never the table itself (`browseCounts`); a count the file does not hold, or a file that cannot be read, is
  // left out, and the row shows none rather than a number it did not read. An index that counts no cultivated
  // observations has no "grown" count; one that counts some says how many species it does not count.
  // Where the corpus has no table, every browse page is a 503: the rows are the catalogue's own groupings, each with
  // its count of rows, and nothing links a page that cannot answer.
  const browsable = hasBrowse(c);
  // Round 194 (72.5): the doors, each its families' browse view with the count that view lists (the catalogue's family
  // rows, from the same index). A family the index does not hold counts none; a door with none is not drawn.
  const famRows = browsable ? await catalogueRows(platform, fetch, 'family', 'all', c).then((r) => r.cat.rows, () => null) : null;
  const doors = famRows ? DOORS.map((d) => ({ label: d.label, families: [...d.families], n: d.families.reduce((a, f) => a + (famRows.find((r) => r.label === f)?.count ?? 0), 0), href: `/browse?f=${d.families.map(slugify).join(',')}` })).filter((d) => d.n > 0) : [];
  // "A few to start with" (72.8): one a day from each door, by the rule in $dossier/starters; the strip's six under a
  // corpus that holds no starters yet.
  const starters = await startersOfCorpus(c, platform, fetch).catch(() => null);
  // Round 309 (reply 13, part 3): each of the day's six shows its page's photograph by the hero's own rule (`frontTileOf`),
  // the six pages read together; a page not read, or with no wild photograph, keeps its tile. On every address that draws
  // the strip, so a tile is the same wherever it is drawn.
  const startersDay = starters ? startersOn(starters, day) : null;
  const startersShown = startersDay ? await Promise.all(startersDay.map(async (t) => { const d = await readLead(t.slug).catch(() => null); return d ? frontTileOf(t, d, FRONT_PIN[t.slug]) : t; })) : null;
  const counts = browsable ? await browseCounts(c, platform, fetch).catch(() => null) : null;
  const rowsOf = (b: 'family' | 'origin' | 'genus') => (by === b && chip === 'all' ? Promise.resolve(rows.length) : catalogueRows(platform, fetch, b, 'all', c).then((r) => r.cat.rows.length, () => null));
  const catalogueGroups = browsable ? null : await Promise.all([rowsOf('origin'), rowsOf('family'), rowsOf('genus')]).then(([origins, families, genera]) => ({ origins, families, genera }));
  return {
    viewsCount: READY_VIEWS.length, // round 250: the Browse row's count of ready-made views (the list stays off the page's script)
    units: unitsFor(cookies, request),
    featured,
    starters: startersShown,
    doors,
    lead: leadShown,
    // The lead's first region with a page, for the "Try" line (round 102), read here: TDWG's table is 43 kB of the page's
    // script on the wire that a visitor's first download no longer carries (round 208; the review hand-off's 78.9).
    leadRegion: lead?.regionCodes?.map((code) => regionOf(code)).filter((r) => !!r?.slug).map((r) => ({ label: r!.label, slug: r!.slug }))[0] ?? null,
    leadSix,
    leadMonths: leadYear ? { south: leadYear.south, shiftable: leadYear.shiftable } : null,
    // The reader's hemisphere as the species page reads it from its cookie (the months above follow it).
    // "Changed lately" (round 87) and the readers' lines (round 102), read here: the changelog is 19 kB of script on the
    // wire that a visitor's first download no longer carries (round 208).
    lately: changedLately(4),
    readers: latestReaders(3),
    // `grownUncounted`: the counts were read and the index counts no cultivated observations (said so); with no counts read, not known.
    groups: browsable ? { regions: counts?.regions ?? null, families: counts?.families ?? null, genera: counts?.genera ?? null, grown: counts?.grown ?? null, grownNotCounted: counts?.grown != null ? (counts.grownNotCounted ?? null) : null, grownUncounted: !!counts && counts.grown === null } : null,
    catalogueGroups,
    by,
    open: w.open,
    /** The address asked for the catalogue (a grouping, an opened group, a letter): a grower with plants lands on the catalogue, not on their own list (round thirty-four, 1). */
    browse: byParam != null || !!w.open || chip !== 'all' || fromValid || atValid,
    chip,
    rows: window,
    rowCount: rows.length,
    letters: cat.letters,
    letterAt: cat.letterAt,
    start,
    total: cat.total,
    withClimate: cat.withClimate,
    notChecked: without.notChecked,
    notAsked: without.notAsked,
    pending: without.pending,
    grown,
    pair,
    growersFront,
    examplePlants
  };
};
