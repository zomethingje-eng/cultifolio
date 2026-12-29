/**
 * A browse result as CSV (round eighty-seven, C4): every result, not one page; plain numbers (no thousands separator,
 * no unit in a cell), ISO dates, UTF-8 with a byte-order mark so a spreadsheet reads the names' accents, CRLF lines,
 * and a text cell that begins with = + - @ (or a tab or a carriage return) prefixed with ' so no spreadsheet runs it
 * as a formula. Numbers are never prefixed: they are written as numbers, which is what the guard keeps them apart from.
 *
 * Each column's meaning and source (rule 1) are in a second file, `sourcesCsv`, which the page links beside the first.
 */
import { keyAt, slugAt, habitatAt, type BrowseTable } from './table';
import { SEASON_HEAD } from '$core/season-key';
import { regionOfOrigin, regionOf } from './tdwg';
import { climateWordOf } from './climate-words';
import { KEW_DAY, GROWN_DAY } from './sources';
import { dayIso } from '$dossier/changed';
import { lowAt, nightsOf, type Prepared } from './engine';
import { LETTER_GROUP } from './habitat-filters';
import { ARCH } from '$core/arch';

export const BOM = '﻿';
const RISKY = /^[=+\-@\t\r]/;
/** One cell: a number as it is, text quoted where it must be and guarded against formulas, nothing for none. */
export function csvCell(v: string | number | null | undefined): string {
  if (v === null || v === undefined) return '';
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : '';
  const s = RISKY.test(v) ? `'${v}` : v;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
export const csvLine = (cells: ReadonlyArray<string | number | null | undefined>) => cells.map(csvCell).join(',') + '\r\n';

const iso = (day: number) => (day > 0 ? dayIso(day) : null);
/** The code a page's origin is in TDWG's scheme: a level-3 region's letters, or a wider region's number. */
const codeOfOrigin = (name: string) => regionOfOrigin(name) ?? null;

export interface Column { head: string; meaning: string; source: string; asOf: string }
/** The columns, in order, each with what it is and where it is from. `built` is the reference's build day (ISO), or null. */
export function columns(built: string | null): Column[] {
  const b = built ?? 'not stated';
  return [
    { head: 'species', meaning: 'The name the page heads: the accepted name in Kew\'s checklist', source: "Kew, World Checklist of Vascular Plants (Govaerts et al.), CC BY 3.0", asOf: KEW_DAY },
    { head: 'page', meaning: 'The species page', source: 'Cultifolio', asOf: b },
    { head: 'kew_plant_name_id', meaning: "Kew's plant_name_id for the name; empty where the page is not one of Kew's names", source: "Kew, World Checklist of Vascular Plants", asOf: KEW_DAY },
    { head: 'gbif_key', meaning: "The page's own GBIF backbone key; empty where it has none", source: 'GBIF Backbone Taxonomy, CC BY 4.0', asOf: b },
    { head: 'family', meaning: 'The family', source: "Kew, World Checklist of Vascular Plants", asOf: KEW_DAY },
    { head: 'english_name', meaning: 'The English name the page heads with; empty where it holds none', source: 'The species page names its sources for each name', asOf: b },
    { head: 'native_to', meaning: "The regions Kew gives as native, as TDWG codes separated by ';': three letters for a level-3 region, a number for a wider region where Kew gives no finer one", source: "Kew, World Checklist of Vascular Plants; codes of TDWG's World Geographical Scheme for Recording Plant Distributions, 2nd edition (Brummitt 2001)", asOf: KEW_DAY },
    { head: 'native_to_names', meaning: "The same regions by name, separated by ';'", source: "As native_to", asOf: KEW_DAY },
    { head: 'habitat_climate', meaning: "Whether the page has a habitat climate: known; none (its records allow none); pending (still to be built); not asked (no GBIF key, so GBIF's records were not asked); not checked (a source refused)", source: "The species page, from CHELSA's monthly climate and NASA POWER's daily extremes at its wild records (GBIF, iNaturalist)", asOf: b },
    { head: 'record_low_c', meaning: "The record low of the habitat, in degrees Celsius to a tenth: the lowest night in NASA POWER's daily series at the habitat's typical spot, as the species page gives it. Empty where the page has none; the whole column is empty where this build of the index holds no record lows (one built before round eighty-seven's)", source: "NASA POWER daily (the species page's extremes; each page says its years and day read)", asOf: b },
    { head: 'record_low_reads_warm', meaning: "yes where the weather cell the record low is read in is under 80% land: the sea keeps its nights warmer than the land's, so the low is likely too mild. Empty elsewhere", source: "As record_low_c, and the cell's share of land counted on NOAA's ETOPO 2022 map", asOf: b },
    { head: 'record_count', meaning: "The spots with a wild record that the habitat climate rests on, one a coordinate to about 100 m however many records stand there: GBIF records in the native range placed to within 10 km (or, where the page says so, 30 km). Empty where the page has no habitat climate, or the index was built before round 180", source: 'GBIF occurrence records, as the species page names the download', asOf: b },
    { head: 'rain_mm_year', meaning: "The rain a year in the habitat, whole millimetres, as the species page's rain card gives it. Empty where the page has no habitat climate", source: 'CHELSA V2.1, 1981–2010 (Karger et al.), CC0', asOf: b },
    { head: 'rain_reads_high', meaning: "yes where rain gauges show CHELSA's rain to be too high: the north of Chile, to 27.15 degrees south, where it is above all 78 gauges read and more than twice 69 of them, and the high plain of Chile, Bolivia and north-west Argentina, where it is above all 35. Empty elsewhere", source: "As rain_mm_year, beside the gauges of Chile's water authority and weather service, compiled by CR2, and NOAA's GHCN-Monthly v4 for Bolivia and Argentina", asOf: b },
    { head: 'rain_season', meaning: "The habitat year's season in the species page's words (Wet summers, Wet winters, Rain spread, Rainy season, Wet, freezing winters, Little rain, No season to read). Empty where the page has no habitat climate", source: 'Worked out from CHELSA V2.1 by the rule /about/how gives', asOf: b },
    // Round 202 (the review hand-off's 77.2 and 77.3): three columns more, each with its meaning, source and day (rule 1).
    { head: 'coldest_month_night_c', meaning: "The habitat's coldest month's mean nightly low, in degrees Celsius to a tenth: the lowest of the twelve monthly mean nights of the habitat's median year, as the species page's chart gives it. A month's mean, not a record low, and never merged with record_low_c. Empty where the page has no habitat climate, and the whole column where this build of the index holds none", source: 'CHELSA V2.1, 1981–2010 (Karger et al.), CC0', asOf: b },
    { head: 'care_group', meaning: "The page's plant group; the column keeps the name it had, care group (Cactus or succulent; Bulb, tuber or caudex; Orchid; Carnivorous plant; Temperate garden plant; Tropical foliage plant; Epiphyte; Fern or moss), from the reference's own table where Kew's description of the species agrees, or from Kew's description alone. Empty where the page states no group, and the whole column where this build of the index holds none", source: "The reference's table of plant groups, read against Kew's description (World Checklist of Vascular Plants)", asOf: KEW_DAY },
    { head: 'kew_life_form', meaning: "Kew's description of the species' life form, in Kew's own words. Empty where Kew's file gives none, and the whole column where this build of the index holds none", source: "Kew, World Checklist of Vascular Plants (lifeform_description), CC BY 3.0", asOf: KEW_DAY },
    { head: 'grown', meaning: "iNaturalist's observations of the species marked captive or cultivated, a count; empty where the species list does not count the species (not a count of none)", source: 'iNaturalist, observations/species_counts?captive=true, as scripts/species-list.txt counts them', asOf: GROWN_DAY },
    { head: 'page_changed', meaning: 'The day the page last changed in substance', source: 'Cultifolio', asOf: b }
  ];
}

/** The result's CSV, the byte-order mark first. */
export function browseCsv(p: Prepared, rows: readonly number[], built: string | null): string {
  const t: BrowseTable = p.t;
  const out: string[] = [BOM + csvLine(columns(built).map((c) => c.head))];
  const nights = nightsOf(t);
  const seas = new Set(t.sea ?? []), wets = new Set(t.wet ?? []);
  const grpOf = (i: number) => { const k = t.grp?.length === t.n ? LETTER_GROUP[t.grp[i]] : undefined; return k ? ARCH[k].lab : null; };
  const lifeOf = (i: number) => { const k = t.life?.length === t.n ? t.life[i] : -1; return k >= 0 ? t.lifes?.[k] ?? null : null; };
  for (const i of rows) {
    const key = keyAt(t, i);
    const names = t.origin[i].map((o) => t.origins[o]);
    const h = habitatAt(t, i);
    out.push(csvLine([
      t.name[i],
      `https://cultifolio.com/species/${slugAt(t, i)}`,
      /^k\d+$/.test(key) ? Number(key.slice(1)) : null,
      t.gbif[i] || null,
      t.family[i] >= 0 ? t.families[t.family[i]] : null,
      t.common[i] || null,
      names.map((n) => codeOfOrigin(n) ?? '').filter(Boolean).join(';') || null,
      names.map((n) => { const c = codeOfOrigin(n); return c ? regionOf(c)!.label : n; }).filter(Boolean).join(';') || null,
      climateWordOf(t.climate[i], t.gbif[i]),
      lowAt(p.lows, i),
      seas.has(i) && lowAt(p.lows, i) != null ? 'yes' : null,
      h.rec,
      h.rain,
      wets.has(i) && h.rain != null ? 'yes' : null,
      h.yr ? SEASON_HEAD[h.yr] : null,
      lowAt(nights, i),
      grpOf(i),
      lifeOf(i),
      t.grown[i] >= 0 ? t.grown[i] : null,
      iso(t.changed[i])
    ]));
  }
  return out.join('');
}

/** The second file: each column of the first, what it is, its source and its day. */
export function sourcesCsv(built: string | null): string {
  return BOM + csvLine(['column', 'meaning', 'source', 'as_of']) + columns(built).map((c) => csvLine([c.head, c.meaning, c.source, c.asOf])).join('');
}
