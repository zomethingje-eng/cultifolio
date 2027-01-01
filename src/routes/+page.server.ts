import { READY_VIEWS } from '$lib/browse/views';
import { corpusNow, getDossier, resolveSlug } from '$lib/server/dossiers';
import { leadFrom } from '$lib/ui/ref/lead-figure';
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
import { exampleNames, fromDay } from '$dossier/todays-plant';
import { rowFor } from '$lib/server/published';
import { frontPicks, todayPoolOf, todaysPlant, utcDay } from '$lib/server/todays-plant';
import { genusOf, slugify } from '$core/names';
import { POWER_YEARS } from '$climate/power';
import { SOURCE_COUNT } from '$lib/ui/footer-sources';
import { changedLately, latestReaders } from '$lib/changes/rounds';
import type { PageServerLoad } from './$types';

/** Rows in the first window: a phone shows about ten; the rest come from /api/rows as the reader nears the end (round forty-seven, 1). */
export { HOME_WINDOW as _WINDOW } from '$lib/server/catalogue';

/** The lead on the catalogue's addresses (round 135, the owner's choice; the front page's until round 360): its coldest night on record, and where it came from. */
const LEAD_SLUG = 'welwitschia-mirabilis';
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
  // The front page's blocks are read only where the front page is drawn (no catalogue address; round 271).
  const catalogue = byParam != null || !!w.open || chip !== 'all' || fromValid || atValid;
  // The lead (round eighty-seven; plan D1): one figure from the reference and where it came from, read from the record of
  // the day's first species in the strip that holds it (`leadFrom`). A record that cannot be read leaves the lead out; the
  // page is drawn without it, never with a figure whose source it could not read.
  // Round 135 (the owner's decision, 28 November 2026): Welwitschia mirabilis leads every day; the day's strip is asked
  // only where its record cannot give the lead (a corpus without its climate, as the test corpus is).
  const readLead = async (slug: string) => { const k = await resolveSlug(platform, fetch, slug, c); return k ? getDossier(platform, fetch, k, c) : null; };
  // Round 360: the first visit's front page shows today's plant instead, so the lead is read for the catalogue's addresses only.
  const lead = !catalogue ? null : await leadFrom([{ slug: LEAD_SLUG }, ...featured.filter((f) => f.slug !== LEAD_SLUG)], readLead).catch(() => null);
  // The fixed pair, each figure read as its own page reads it (`pairSide`): since round 360 the small picture on the
  // door to /compare. A side not read leaves it out.
  const pair = catalogue ? null : await Promise.all(FRONT_PAIR.map(async (slug) => { const d = await readLead(slug).catch(() => null); return d ? pairSide(slug, d.name.scientific, sixPropsOf(d)) : null; })).then(([x, y]) => (x && y ? ([x, y] as [PairSide, PairSide]) : null));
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
  // The doors' species (72.8; "A few to start with" until round 363): one a day from each door, by the rule in $dossier/starters; the strip's six under a
  // corpus that holds no starters yet.
  const starters = await startersOfCorpus(c, platform, fetch).catch(() => null);
  // Each tile shows the index's photograph, its species page's lead. Round 309 had each show its page's wild photograph by
  // the hero's rule; taken out on 18 December (rule 3): nothing in that rule reads what a photograph shows, and Kroenleinia
  // grusonii's one wild photograph showed dry grass. A hand list read by a person is to come (docs/REVIEW-ROUND-309.md).
  const startersDay = starters ? startersOn(starters, day) : null;
  // Round 360: today's plant, by the rule of $dossier/todays-plant: the build's list from the UTC day's place on; until an
  // index has written that list, the day's starters; then the day's strip (the test corpus counts nothing in cultivation).
  // Round 371 (the owner's choice): the plant is Welwitschia every day; the day's stands in where its record cannot be read.
  const date = utcDay(day);
  const todayList = catalogue ? null : await todayPoolOf(c, platform, fetch).catch(() => null);
  const today = catalogue ? null : await todaysPlant(frontPicks([...fromDay(todayList ?? [], day).slice(0, 4), ...(todayList?.length ? [] : (startersDay ?? [])).slice(0, 4), ...(todayList?.length ? [] : featured)]), date, readLead);
  // The search's example names: everyday names from the same list, one genus of the day's starters, and last the way to
  // the reader's own place.
  const named = catalogue ? [] : exampleNames(todayList?.length ? todayList : (startersDay ?? []).flatMap((s) => (s.common ? [{ slug: s.slug, name: s.name, common: s.common }] : [])), day, today?.slug ?? null);
  const exGenus = (startersDay ?? featured).map((s) => genusOf(s.name)).filter((g) => !named.some((n) => genusOf(n.name) === g));
  const examples = [
    ...named.map((n) => ({ label: n.common, href: `/species/${n.slug}` })),
    ...(exGenus.length ? [{ label: exGenus[day % exGenus.length], href: `/genus/${slugify(exGenus[day % exGenus.length])}`, sci: true }] : []),
    // Round 415 (Design's reply 25): the way to the plants native to a reader's own place, where an example region stood.
    ...(browsable ? [{ label: 'Native where you live', href: '/region#where', place: true }] : [])
  ] as Array<{ label: string; href: string; sci?: boolean; place?: boolean }>;
  const counts = browsable ? await browseCounts(c, platform, fetch).catch(() => null) : null;
  const rowsOf = (b: 'family' | 'origin' | 'genus') => (by === b && chip === 'all' ? Promise.resolve(rows.length) : catalogueRows(platform, fetch, b, 'all', c).then((r) => r.cat.rows.length, () => null));
  const catalogueGroups = browsable ? null : await Promise.all([rowsOf('origin'), rowsOf('family'), rowsOf('genus')]).then(([origins, families, genera]) => ({ origins, families, genera }));
  return {
    viewsCount: READY_VIEWS.length, // round 250: the Browse row's count of ready-made views (the list stays off the page's script)
    units: unitsFor(cookies, request),
    featured,
    doors,
    lead,
    today, guideRow: today ? rowFor(today.slug) : null,
    examples,
    nights: POWER_YEARS,
    sources: SOURCE_COUNT,
    // "Changed lately" (round 87) and the day of the last change, read here: the changelog is 19 kB of script on the
    // wire that a visitor's first download no longer carries (round 208).
    lately: changedLately(4),
    last: latestReaders(1)[0]?.date ?? null,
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
