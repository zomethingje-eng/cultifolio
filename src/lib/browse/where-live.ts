/**
 * Round 415 (the owner's request of 26 December 2026; Design's reply 25): the Regions page's box, "Your state, province or
 * country". A typed word gives the places it names, by the search's own reading of place names (`placesNamed`), each with
 * the count of the reference's species native there. A place of several of Kew's regions, spelt whole, is followed by each
 * of them, so a country then its state is a second press and not a second page.
 */
import { regionFold, regionOf, level3Of, COUNTRIES, LEVEL3, type Country } from './tdwg';
import { nameOrder } from './order';
import { placesNamed, type Place, type Typed } from './place-names';

export interface LiveRow { label: string; said: string; n: number; href: string }
export interface LiveCounts { region: (code: string) => number; country: (iso: string) => number }

/** The country a level-3 region is in, where one alone holds it or most of it. */
const inCountry = (code: string): Country | undefined => [...COUNTRIES.values()].find((c) => !c.shared && c.regions.includes(code));

/** Where a country's row goes: the region's own page where Kew counts it by one, else the browse view of its regions. */
export function countryRow(c: Country, n: number): LiveRow {
  const one = c.regions.length === 1 ? regionOf(c.regions[0]) : undefined;
  if (!one) return { label: c.name, said: c.shared ? `Kew counts it in ${c.regions.map((x) => regionOf(x)!.label).join(', ')}` : 'the whole country', n, href: `/browse?r=${c.regions.join(',')}` };
  const same = regionFold(one.label) === regionFold(c.name);
  return { label: c.name, said: same ? '' : c.shared ? `Kew counts it in ${one.label}` : `Kew counts it as ${one.label}`, n, href: `/region/${one.slug}` };
}
function regionRow(code: string, n: number, via?: string): LiveRow {
  const r = regionOf(code)!;
  const home = r.level === 3 ? inCountry(code) : undefined;
  const at = home && regionFold(home.name) !== regionFold(r.label) ? home.name : '';
  const said = via && regionFold(via) !== regionFold(r.label) ? `the region that takes in ${via}` : r.level < 3 ? 'a wider region' : at;
  return { label: r.label, said, n, href: `/region/${r.slug}` };
}

/** The regions with a word begun so: "carolina" is both, "york" New York. No typing error is read here; the server reads one. */
export const begun: Typed = (phrase, names) => {
  const f = regionFold(phrase);
  return f.length < 3 ? [] : names.filter((n) => ` ${regionFold(n)}`.includes(` ${f}`));
};

/**
 * The rows for a typed word, and `one`, the place to open at once: the one place the word names, where that is one region.
 * Two places spelt the same ("Georgia") are both shown and neither is taken: the reader says which.
 */
export function liveRows(typed: string, counts: LiveCounts, read: Typed = begun, max = 16): { rows: LiveRow[]; one: LiveRow | null; more: number } {
  const { found, exact } = placesNamed(typed.slice(0, 80), read, 40);
  const codes = (pl: Place) => (pl.kind === 'country' ? [...pl.c.regions] : level3Of(pl.r.code));
  const row = (pl: Place) => (pl.kind === 'country' ? countryRow(pl.c, counts.country(pl.c.iso)) : regionRow(pl.r.code, counts.region(pl.r.code), pl.via));
  const shared = (pl: Place) => pl.kind === 'country' && pl.c.shared;
  if (exact.length === 1) {
    const pl = exact[0], all = [...codes(pl)];
    if (all.length > 1 && !shared(pl)) {
      const parts = all.map((c) => regionRow(c, counts.region(c))).sort((a, b) => nameOrder(a.label, b.label)).map((x) => ({ ...x, said: '' }));
      return { rows: [{ ...row(pl), said: 'the whole of it' }, ...parts], one: null, more: 0 };
    }
    return { rows: [row(pl)], one: row(pl), more: 0 };
  }
  // The states and countries first; a wider region ("Northern Africa") only after them.
  const pool = exact.length ? exact : [...found.filter((pl) => pl.kind === 'country' || pl.r.level === 3), ...found.filter((pl) => pl.kind === 'region' && pl.r.level < 3)];
  const rows: LiveRow[] = [];
  for (const pl of pool) { const x = row(pl); if (!rows.some((o) => o.href === x.href)) rows.push(x); }
  return { rows: rows.slice(0, max), one: rows.length === 1 ? rows[0] : null, more: Math.max(0, rows.length - max) };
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
