/**
 * Round 415 (the owner's request of 26 December 2026; Design's reply 25): the Regions page's box, "Your state, province or
 * country". A typed word gives the places it names, by the search's own reading of place names (`placesNamed`), each with
 * the count of the reference's species native there. A place of several of Kew's regions, spelt whole, is followed by each
 * of them, so a country then its state is a second press and not a second page.
 */
import { regionFold, regionOf, level3Of, COUNTRIES, LEVEL3, type Country } from './tdwg';
import { nameOrder } from './order';
import { placeWords } from '$lib/weather/place';
import { placesNamed, EVERYDAY, KEWS_NAME_FOR, type Place, type Typed } from './place-names';

export interface LiveRow { label: string; said: string; n: number; href: string }
export interface LiveCounts { region: (code: string) => number; country: (iso: string) => number }

/** The country Kew counts by one region of the country's own name (Pakistan): its name typed is the region. */
const twinOf = (code: string): Country | undefined => [...COUNTRIES.values()].find((c) => !c.shared && c.regions.length === 1 && c.regions[0] === code && regionFold(regionOf(code)!.label) === regionFold(c.name));
/** The country a level-3 region is in, where one alone holds it or most of it. */
const inCountry = (code: string): Country | undefined => [...COUNTRIES.values()].find((c) => !c.shared && c.regions.includes(code));

/**
 * Round 417 (the reviewer's replies 114 and 115): a country's part that Kew counts in another region than the country's own. "United
 * Kingdom" opened Great Britain with no word of Northern Ireland, and "Italy" nothing of Sicily. Which regions hold a part is the
 * countries' table's own `also`; this gives each part's name, since the table says only that there is one. Every such region is
 * here or in `PART_LEFT` (tests/unit/r415a holds both to the table), so a country cannot lose a part unsaid.
 */
export interface Part { code: string; part: string; unsaid?: true }
export const PARTED: Readonly<Record<string, readonly Part[]>> = {
  AU: [{ code: 'NFK', part: 'Lord Howe Island' }],
  CO: [{ code: 'SWC', part: 'San Andrés and Providencia' }, { code: 'CPI', part: 'Malpelo' }],
  CR: [{ code: 'CPI', part: 'Cocos Island' }],
  ES: [{ code: 'MOR', part: 'Ceuta and Melilla' }],
  GB: [{ code: 'IRE', part: 'Northern Ireland' }],
  HN: [{ code: 'SWC', part: 'its Caribbean islands' }],
  ID: [{ code: 'NWG', part: 'the west of New Guinea' }],
  IN: [{ code: 'EHM', part: 'Sikkim and Arunachal Pradesh' }],
  IT: [{ code: 'SIC', part: 'Sicily' }],
  MM: [{ code: 'AND', part: 'the Coco Islands' }],
  MY: [{ code: 'BOR', part: 'Sabah and Sarawak' }],
  NI: [{ code: 'SWC', part: 'its Caribbean islands' }],
  NL: [{ code: 'NLA', part: 'Bonaire' }, { code: 'LEE', part: 'Saba and St. Eustatius' }],
  PG: [{ code: 'SOL', part: 'Bougainville' }],
  // The places are named and no more: the site says neither that Pakistan is with them nor that it is without.
  PK: [{ code: 'WHM', part: 'Azad Kashmir and the Northern Areas', unsaid: true }],
  RU: [{ code: 'BLT', part: 'Kaliningrad' }],
  TW: [{ code: 'CHS', part: 'Kinmen and Matsu' }],
  VE: [{ code: 'LEE', part: 'Aves Island' }]
};
/** The regions of the table's `also` said nowhere, and why: Clipperton is no part of French Polynesia; the Channel Islands and the U.S. outlying islands are places of their own there. */
export const PART_LEFT: Readonly<Record<string, readonly string[]>> = { PF: ['CPI'], GB: ['FRA'], UM: ['HAI', 'HAW', 'LIN'] };
/** The small places beside a larger country in a region of Kew's, which take nothing from "the whole country" (Monaco, San Marino) or belong to it (Åland, Svalbard). */
const SMALL: ReadonlySet<string> = new Set(['AD', 'AX', 'BV', 'GG', 'GI', 'IM', 'JE', 'MC', 'PM', 'SJ', 'SM', 'UM', 'VA']);
/** Whether a region of this country's holds a neighbour's land too: Ukraine's with Moldova, Borneo. */
const withOther = (r: string, iso: string) => [...COUNTRIES.values()].some((o) => o.iso !== iso && !SMALL.has(o.iso) && !PART_LEFT[o.iso]?.includes(r) && (o.also.includes(r) || (o.shared && o.regions.includes(r))));
/** Whether it holds any other country's land, a small one's too: Great Britain's has the Isle of Man (reply 121), so the kingdom is counted "in" it. */
const holdsOther = (r: string, iso: string) => [...COUNTRIES.values()].some((o) => o.iso !== iso && !PART_LEFT[o.iso]?.includes(r) && (o.regions.includes(r) || o.also.includes(r)));
/** The country whose regions a wider region is, one for one (China, Brazil): its row says what a country's row says, not "a wider region". */
const wholeOf = (code: string): Country | undefined => { const k = [...level3Of(code)].sort().join(); return [...COUNTRIES.values()].find((c) => !c.shared && [...c.regions].sort().join() === k); };
/** A region's name in "without …", where Kew's own says little (reply 121): what the country holds of it. */
const PART_SAID: Readonly<Record<string, string>> = { GGI: 'Bioko and Annobón' };
const takesMore = (c: Country) => c.regions.some((r) => withOther(r, c.iso));
/** "a", "a and b", "a, b and c". */
const listed = (x: readonly string[]) => (x.length < 2 ? x.join('') : `${x.slice(0, -1).join(', ')} and ${x[x.length - 1]}`);
/** What a country's row of several regions is: the whole of it, or Kew's regions where they are more than the country, or less. */
const COUNT = ['none', 'one', 'two', 'three', 'four'];
function wholeSaid(c: Country): string {
  const missing = (PARTED[c.iso] ?? []).filter((x) => !x.unsaid), parts = missing.flatMap((x) => x.part.split(' and ')), without = parts.length ? `without ${listed(parts)}` : '';
  if (!takesMore(c)) return without || 'the whole country';
  return without ? `all but ${COUNT[missing.length] ?? missing.length} of the regions Kew counts it in: ${without}` : 'every region Kew counts it in';
}
/** Where a country's row goes. Kew counts it "as" a region only where the region is that country alone under another name; in one shared with a neighbour, "in" (reply 116).
 * It goes to the region's own page where Kew counts it by one, else the browse view of its regions.
 * Round 418: worked out once a country, since only the count differs: the Regions page asked for all 250 on every visit, 3.4 ms of it. */
const rowsKept = new Map<string, Omit<LiveRow, 'n'>>();
export function countryRow(c: Country, n: number): LiveRow {
  let kept = rowsKept.get(c.iso);
  if (!kept) rowsKept.set(c.iso, (kept = countryWords(c)));
  return { ...kept, n };
}
function countryWords(c: Country): Omit<LiveRow, 'n'> {
  const one = c.regions.length === 1 ? regionOf(c.regions[0]) : undefined;
  if (!one) return { label: c.name, said: c.shared ? `Kew counts it in ${c.regions.map((x) => regionOf(x)!.label).join(', ')}` : wholeSaid(c), href: `/browse?r=${c.regions.join(',')}` };
  const same = regionFold(one.label) === regionFold(c.name), but = /without .*/.exec(wholeSaid(c))?.[0] ?? '';
  return { label: c.name, said: same ? but : `Kew counts it ${c.shared || holdsOther(one.code, c.iso) ? 'in' : 'as'} ${one.label}${but && `, ${but}`}`, href: `/region/${one.slug}` };
}
function regionRow(code: string, n: number, via?: string): LiveRow {
  const r = regionOf(code)!;
  const home = r.level === 3 ? inCountry(code) : undefined;
  // One of a country's regions that has the country's own name (Italy, beside Sardegna) says what it is without.
  const others = home && home.regions.length > 1 && regionFold(home.name) === regionFold(r.label) ? home.regions.filter((x) => x !== code).map((x) => PART_SAID[x] ?? regionOf(x)!.label) : [];
  const at = others.length ? (others.length < 3 ? `without ${others.join(' and ')}` : `Kew's region of that name, one of ${others.length + 1} there`) : home && regionFold(home.name) !== regionFold(r.label) && !withOther(code, home.iso) ? home.name : '';
  const whole = r.level < 3 ? wholeOf(code) : undefined;
  const said = KEWS_NAME_FOR[code] ? `Kew's name for ${KEWS_NAME_FOR[code]}` : via && !EVERYDAY[regionFold(via)] && regionFold(via) !== regionFold(r.label) ? `the region that takes in ${via}` : whole ? wholeSaid(whole) : r.level < 3 ? 'a wider region' : at;
  return { label: r.label, said, n, href: `/region/${r.slug}` };
}

/** What a typed word that names no state or country is looked up as (round 469; the owner typed a ZIP code first): each place found, and Kew's region it is in. */
export interface Found { place: string; region: string; n: number; href: string }
/**
 * The rows of the places found: the place first, since a reader looks for theirs (Design's reply 49), then Kew's region. `at` is the region the place's point falls in and
 * every region of its square of a degree: where the place's name holds one of those ("Kansas City, Missouri"), that one is taken,
 * since the points are two kilometres coarse. Two places of one name in one region are two rows; a place at sea has none.
 */
export function foundRows(places: ReadonlyArray<{ name: string; at: { code: string; near: readonly string[] } | null }>, count: (code: string) => number): Found[] {
  return places.flatMap(({ name, at }) => {
    if (!at) return [];
    const parts = new Set(name.split(',').map(regionFold)), code = at.near.find((c) => parts.has(regionFold(regionOf(c)?.label ?? ''))) ?? at.code, r = regionOf(code);
    return r ? [{ place: placeWords({ name }), region: r.label, n: count(code), href: `/region/${r.slug}` }] : [];
  });
}

/** The regions with a word begun so: "carolina" is both, "york" New York. No typing error is read here; the server reads one. */
export const begun: Typed = (phrase, names) => {
  const f = regionFold(phrase);
  return f.length < 3 ? [] : names.filter((n) => ` ${regionFold(n)}`.includes(` ${f}`));
};

/** A name two countries go by, each typed for either: both are shown and neither is opened (round 422: "Congo" opened Congo-Brazzaville). */
const BOTH: Readonly<Record<string, readonly string[]>> = { congo: ['CON', 'ZAI'] };

/** A row to open at once, unless its region is another or a larger one than the place typed. */
const alone = (x: LiveRow) => (/^(the region that takes in|Kew counts it) /.test(x.said) ? null : x);

/**
 * The rows for a typed word, and `one`, the place to open at once: the one place the word names, where that is one region.
 * Two places spelt the same ("Georgia") are both shown and neither is taken: the reader says which. Round 417: nor is a region
 * opened that is larger than the place typed ("Scotland", "Hong Kong"): its row says what it takes in, and a press opens it.
 */
export function liveRows(typed: string, counts: LiveCounts, read: Typed = begun, max = 16): { rows: LiveRow[]; one: LiveRow | null; more: number } {
  const both = BOTH[regionFold(typed)];
  if (both) return { rows: both.map((c) => regionRow(c, counts.region(c))), one: null, more: 0 };
  const { found, exact } = placesNamed(typed.slice(0, 80), read, 40);
  const codes = (pl: Place) => (pl.kind === 'country' ? [...pl.c.regions] : level3Of(pl.r.code));
  // A country Kew counts as one region of another name ("Czechia", in Czechia-Slovakia) comes as that region: the word typed is said.
  const via = (pl: Place & { kind: 'region' }) => {
    // Every country in the region, not the first alone: "Lebanon" opened Lebanon-Syria with no word, where "Syria" was told.
    const home = pl.via || pl.r.level < 3 ? undefined : [...COUNTRIES.values()].find((c) => c.regions.includes(pl.r.code) && regionFold(c.name) === regionFold(typed));
    return home?.name ?? pl.via;
  };
  const row = (pl: Place) => (pl.kind === 'country' ? countryRow(pl.c, counts.country(pl.c.iso)) : regionRow(pl.r.code, counts.region(pl.r.code), via(pl)));
  const shared = (pl: Place) => pl.kind === 'country' && pl.c.shared;
  /** The row of the region that takes in the part of a country Kew counts elsewhere. */
  const elsewhere = (pl: Place): LiveRow[] => { const c = pl.kind === 'country' ? pl.c : pl.r.level === 3 ? twinOf(pl.r.code) : undefined; return (c ? PARTED[c.iso] ?? [] : []).map((h) => ({ ...regionRow(h.code, counts.region(h.code)), said: `takes in ${h.part}` })); };
  if (exact.length === 1) {
    const pl = exact[0], all = [...codes(pl)], rest = elsewhere(pl);
    if (all.length > 1 && !shared(pl)) {
      const parts = all.map((c) => regionRow(c, counts.region(c))).sort((a, b) => nameOrder(a.label, b.label)).map((x) => ({ ...x, said: '' }));
      return { rows: [{ ...row(pl), said: row(pl).said === 'the whole country' ? 'the whole of it' : row(pl).said }, ...rest, ...parts], one: null, more: 0 };
    }
    const first = pl.kind === 'region' && rest.length ? countryRow(twinOf(pl.r.code)!, counts.region(pl.r.code)) : row(pl);
    return { rows: [first, ...rest], one: rest.length ? null : alone(first), more: 0 };
  }
  // The states and countries first; a wider region ("Northern Africa") only after them.
  const pool = exact.length ? exact : [...found.filter((pl) => pl.kind === 'country' || pl.r.level === 3), ...found.filter((pl) => pl.kind === 'region' && pl.r.level < 3)];
  const rows: LiveRow[] = [];
  for (const pl of pool) for (const x of [row(pl), ...(exact.length ? elsewhere(pl) : [])]) { if (!rows.some((o) => o.href === x.href)) rows.push(x); }
  return { rows: rows.slice(0, max), one: rows.length === 1 ? alone(rows[0]) : null, more: Math.max(0, rows.length - max) };
}

/**
 * Round 416 (Design's reply 26): the places spelt nearly as a word that begins none, a typing error away ("Pensylvania"; "Nigera"
 * is one letter from Niger and from Nigeria). Each is a row to press: the reader chooses the place, never the site.
 */
export function nearRows(typed: string, counts: LiveCounts, near: Typed): LiveRow[] {
  const names = [...new Set([...COUNTRIES.values()].filter((c) => c.regions.length).map((c) => c.name).concat(LEVEL3.map((r) => r.label)))];
  const out: LiveRow[] = [];
  for (const name of near(typed.slice(0, 80), names)) {
    const pl = placesNamed(name, () => [], 4).exact[0];
    if (!pl) continue;
    const x = pl.kind === 'country' ? countryRow(pl.c, counts.country(pl.c.iso)) : regionRow(pl.r.code, counts.region(pl.r.code));
    if (!out.some((o) => o.href === x.href)) out.push(x);
  }
  return out;
}
