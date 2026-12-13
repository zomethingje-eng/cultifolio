/**
 * Size in habitat, the table (round 255; the owner's size hand-off of 11 December 2026, its round 90): one row for each
 * species and source of a statement of the plant's size in its habitat, matched to the reference's pages through Kew's
 * names on the whole name. Nothing here is shown on a page; round 255 draws the row from this table.
 *
 * The rules (rule 3, and the hand-off's "must not"):
 * - A name is matched by Kew's strict rule (`matchStrict`, scripts/select-species-lib.ts): Kew's rows of species rank of
 *   the same words, every one leading to the same accepted species, or with an author the rows of that author first. A
 *   name is never shortened: a variety or subspecies does not stand for its species, a hybrid is not its parent, and a
 *   name Kew leads to two species is no match. Each refusal is logged with its reason.
 * - A match through a name Kew holds as a synonym is marked `synonym`, with Kew's row, for the owner to read.
 * - A regional source is kept to species Kew gives as native to its region (`NATIVE`).
 * - No number is parsed out of a sentence: the e-Flora's sentence is quoted whole, as written; whether a sentence states a
 *   height decides only which sentence is taken (`statesHeight`).
 * - Nothing is blended: each source's statement is its own row.
 */
import { matchStrict, speciesOf, type Kew } from '../select-species-lib';
import { words } from '../../src/lib/dossier/kew-names';

export type SourceId = 'try' | 'cactecodb' | 'austraits' | 'eflora';

/** Each source as the record names it: what it is, its version and its licence as its own page states it. */
export const SOURCES: Record<SourceId, { name: string; version: string; licence: string; licenceRead: string; what: string }> = {
  try: {
    name: 'TRY plant trait database, the "global spectrum" file (Díaz et al. 2022)',
    version: 'TRY File Archive entry 81, version 1.0 of 2022-04-12, DOI 10.17871/TRY.81',
    licence: 'CC BY',
    licenceRead: '"Rights of use: Public, CC BY", on the archive page, read 11 December 2026 by the owner',
    what: 'Plant height (m), a species mean of plants growing wild within the species range'
  },
  cactecodb: {
    name: 'CactEcoDB V1 (Thompson et al.)',
    version: 'CactEcoDB_V1.csv in Figshare DOI 10.6084/m9.figshare.30940019, version 2 of 2025-12-23; paper DOI 10.1038/s41597-026-06936-7',
    licence: 'CC BY 4.0',
    licenceRead: '"Licence: CC BY 4.0" (creativecommons.org/licenses/by/4.0), on the Figshare page, read 11 December 2026; Figshare\'s API gives no licence for either version',
    what: 'max_height (cm): maximum observed height or stem length of a mature individual'
  },
  austraits: {
    name: 'AusTraits 7.0.0',
    version: 'Zenodo record 15718081, austraits-7.0.0.zip of 2025-06-20 (md5 f169a9bca41d847df4fb8c6011ee3ea8)',
    licence: 'CC BY 4.0',
    licenceRead: 'cc-by-4.0, on the Zenodo record, read 11 December 2026',
    what: 'plant_height (m), the minima and maxima of species descriptions'
  },
  eflora: {
    name: 'e-Flora of South Africa (SANBI)',
    version: 'v1.42 of 2023-07-26, dwca-flora_descriptions-v1.42.zip',
    licence: 'CC BY 4.0',
    licenceRead: 'CC BY 4.0 in its eml.xml; each citation in reference.txt marked [CC BY]',
    what: 'a Morphology description\'s sentence that states a height, quoted whole'
  }
};

/**
 * Where a regional source is kept (the owner's decision 4): Kew's level-3 areas where the species is native (not
 * introduced, its place not doubtful). The e-Flora: South Africa's four (Cape Provinces, KwaZulu-Natal, Free State,
 * Northern Provinces), Lesotho and Eswatini, and Namibia (with the Caprivi Strip), Botswana, Zimbabwe and Mozambique.
 * AusTraits: Australia's (Kew's region 50).
 */
export const NATIVE: Record<'eflora' | 'austraits', { areas?: ReadonlySet<string>; region?: string; words: string }> = {
  eflora: { areas: new Set(['CPP', 'NAT', 'OFS', 'TVL', 'LES', 'SWZ', 'NAM', 'CPV', 'BOT', 'ZIM', 'MOZ']), words: 'native to South Africa, Lesotho, Eswatini, Namibia, Botswana, Zimbabwe or Mozambique' },
  austraits: { region: '50', words: 'native to an Australian region' }
};

/** A species' native places as Kew's distribution file gives them: level-3 areas and level-2 regions. */
export type Native = { areas: Set<string>; regions: Set<string> };

export function nativeHere(src: 'eflora' | 'austraits', n: Native | undefined): boolean {
  if (!n) return false;
  const r = NATIVE[src];
  if (r.areas) for (const a of n.areas) if (r.areas.has(a)) return true;
  if (r.region && n.regions.has(r.region)) return true;
  return false;
}

/** The ranks below species a name may carry, as written in the sources. */
const INFRA_WORD = /^(subsp|ssp|var|subvar|f|fo|forma|nothosubsp|nothovar|cv|convar|agg|aff|cf|sp|spp)\.?$/i;

export type Matched = { id: string; how: 'strict' | 'author' | 'synonym'; via?: string };
export type Refused = { id: null; why: string };

/**
 * A source's name to the species Kew accepts, by the whole name. `author` where the source gives one. A name of three
 * words or more (a variety, a subspecies, "aff.", "sp.") is refused, as is a name of one word.
 */
/**
 * Synonym matches left out by the owner's decision of 12 December 2026 (round 255's trial, docs/REVIEW-ROUND-255.md):
 * a source's name, as written, and why. Wild taxa Kew sinks into a species measure a part of it; a garden name with no
 * author is not one plant.
 */
export const SYNONYM_LEFT_OUT: ReadonlyMap<string, string> = new Map([
  ['Pyrus caucasica', 'a wild taxon Kew sinks into Pyrus communis: its figure is of a part of the species (the owner, 12 December 2026)'],
  ['Rhododendron adansonii', 'a wild taxon Kew sinks into Rhododendron ponticum: its figure is of a part of the species (the owner, 12 December 2026)'],
  ['Begonia semperflorens', 'a garden name with no author given, Kew holding two (the owner, 12 December 2026)']
]);

export function matchName(kew: Kew, name: string, author?: string | null): Matched | Refused {
  const w = name.replace(/×\s*/g, '× ').replace(/\s+/g, ' ').trim().split(' ').filter((x) => x !== '×');
  if (w.length < 2) return { id: null, why: 'not a species name (one word)' };
  if (w.length > 2) return { id: null, why: INFRA_WORD.test(w[2]) ? 'below species rank: a variety or subspecies does not stand for its species' : 'more than a genus and an epithet' };
  if (w.some((x) => INFRA_WORD.test(x))) return { id: null, why: 'not a species name ("sp.", "aff.", "cf.")' };
  const m = matchStrict(kew, w.join(' '), author ?? null);
  if (m.id === null) return { id: null, why: m.refused };
  // A synonym: no accepted row of these words leads to the species taken.
  const rows = kew.byWords.get(words(w.join(' '))) ?? [];
  const direct = rows.some((r) => r.status === 'Accepted' && r.id === m.id);
  if (direct) return { id: m.id, how: m.how === 'author' ? 'author' : 'strict' };
  const via = rows.filter((r) => r.status !== 'Misapplied' && speciesOf(kew, r.id) === m.id).map((r) => `${r.name} ${r.authors}`.trim() + ` (Kew: ${r.status.toLowerCase()})`).join('; ');
  return { id: m.id, how: 'synonym', via };
}

/**
 * Whether a sentence states a height: a figure with a unit then "high", "tall" or "in height" ("1.0-2.5 m high", "to 3 m
 * tall", "up to 30 cm high"), or "height" before a figure. Not "long": a leaf's or a stem's length is not the plant's
 * height. Only which sentence is taken depends on it; the figure is never read out of it.
 */
const FIG = String.raw`\d+(?:[.,]\d+)?(?:\s*[-–]\s*\d+(?:[.,]\d+)?)?\s*(?:mm|cm|m)\b`;
const HEIGHT = new RegExp(String.raw`${FIG}\.?\s*(?:\([^)]{0,20}\)\s*)?(?:high|tall|in height)\b|\bheight\s*(?:of\s*|up to\s*|to\s*)?(?:c\.\s*|ca\.\s*)?${FIG}`, 'i');
export const statesHeight = (s: string) => HEIGHT.test(s);

/** Sentence ends: a full stop then a space and a capital, not after the abbreviations a flora writes before a capital
 * within a sentence (c., var., sp., Mt, a genus's initial; fl. and fr. before a month). A unit's or a phrase's
 * abbreviation (diam., alt., approx., incl.) is not among them: a capital after it begins the next sentence. */
const ABBR = /(?:\b(?:c|ca|cf|subsp|ssp|var|fl|fr|e\.g|i\.e|mt|mts|st|no|nos|fig|figs|sect|ser|spp|sp|al|Mt|Prov|Distr)|\b[A-Z])\.$/;
export function sentences(text: string): string[] {
  const out: string[] = [];
  let start = 0;
  const re = /\.\s+(?=[A-Z(])/g;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    const upto = text.slice(start, m.index + 1);
    if (ABBR.test(upto)) continue;
    out.push(upto.trim());
    start = m.index + m[0].length;
  }
  const last = text.slice(start).trim();
  if (last) out.push(last);
  return out;
}

/** The e-Flora's sentence (the hand-off's item 5): the first sentence when it states a height, else the first that does; none when none does. */
export function heightSentence(text: string): string | null {
  const s = sentences(text);
  return s.find(statesHeight) ?? null;
}

/** One row of the table. */
export type SizeRow = {
  key: string;
  page: string;
  source: SourceId;
  kind: 'number' | 'quote';
  /** The figure as the file writes it, or the sentence. */
  value: string;
  unit: string;
  min?: string;
  max?: string;
  what: 'species mean' | 'maximum' | 'minimum and maximum' | 'quote';
  /** TRY's "Plant height (n.o.)", as written: measurements before its exclusions, not the number behind the mean. */
  count?: string;
  /** How a figure was chosen where the source gives several (AusTraits). */
  basis?: string;
  reference: string;
  asGiven: string;
  how: Matched['how'];
  via?: string;
  read: string;
};

export const TABLE_HEAD = ['key', 'page', 'source', 'kind', 'value', 'unit', 'min', 'max', 'what', 'count', 'basis', 'reference', 'as_given', 'how', 'via', 'read', 'version', 'licence'] as const;
const cell = (s: string | undefined) => (s ?? '').replace(/[\t\r\n]+/g, ' ');
export const tableLine = (r: SizeRow) => [r.key, r.page, r.source, r.kind, r.value, r.unit, r.min, r.max, r.what, r.count, r.basis, r.reference, r.asGiven, r.how, r.via, r.read, SOURCES[r.source].version, SOURCES[r.source].licence].map(cell).join('\t');

/** "Ruschia pungens (A.Berger) H.Jacobsen" → the name and its author; a name below species keeps its rank words. */
export function splitAuthor(s: string): { name: string; author: string } {
  const w = s.trim().split(/\s+/);
  const out: string[] = [];
  let i = 0;
  for (; i < w.length; i++) {
    const x = w[i];
    if (i === 0 || x === '×' || (/^[a-z×-]/.test(x) && !/^(ex|in|et|&|de|van|von|du|la|le|f\.)$/.test(x))) out.push(x);
    else break;
  }
  return { name: out.join(' '), author: w.slice(i).join(' ') };
}

/*
 * SIZE-2's round 105: two checks over a species' number rows. Both report; neither changes a value, and neither chooses
 * between sources. A row's figure for the checks is its value in metres (CactEcoDB writes centimetres); a minimum and
 * maximum row is read by its maximum.
 */
const TO_M: Record<string, number> = { m: 1, cm: 0.01, mm: 0.001 };
export function metres(r: Pick<SizeRow, 'kind' | 'value' | 'unit' | 'max'>): number | null {
  if (r.kind !== 'number' || !(r.unit in TO_M)) return null;
  const v = Number(r.max ?? r.value);
  return Number.isFinite(v) && v > 0 ? v * TO_M[r.unit] : null;
}
export type SizePair = { key: string; page: string; a: SizeRow; b: SizeRow; am: number; bm: number; ratio: number; why: string };
const pairs = (rows: SizeRow[]): SizePair[] => {
  const out: SizePair[] = [];
  const nums = rows.map((r) => ({ r, m: metres(r) })).filter((x): x is { r: SizeRow; m: number } => x.m !== null);
  for (let i = 0; i < nums.length; i++)
    for (let j = i + 1; j < nums.length; j++) {
      const [x, y] = [nums[i], nums[j]];
      out.push({ key: x.r.key, page: x.r.page, a: x.r, b: y.r, am: x.m, bm: y.m, ratio: Math.max(x.m, y.m) / Math.min(x.m, y.m), why: '' });
    }
  return out;
};
/** A pair more than three times apart where one value times or divided by 10, 100 or 1,000 lands within a quarter of the other. */
export function unitSlips(rows: SizeRow[]): SizePair[] {
  const out: SizePair[] = [];
  for (const p of pairs(rows)) {
    if (p.ratio <= 3) continue;
    const [lo, hi] = p.am < p.bm ? [p.am, p.bm] : [p.bm, p.am];
    const f = [10, 100, 1000].find((k) => Math.abs(lo * k - hi) <= 0.25 * hi);
    if (f) out.push({ ...p, why: `× ${f.toLocaleString('en-GB')} lands within a quarter` });
  }
  return out;
}
const isMax = (r: SizeRow) => r.what === 'maximum' || r.what === 'minimum and maximum';
/** A pair more than three times apart, and a maximum below a mean of the same species whatever the ratio. */
export function disagreements(rows: SizeRow[]): SizePair[] {
  const out: SizePair[] = [];
  for (const p of pairs(rows)) {
    const maxBelowMean = (isMax(p.a) && p.b.what === 'species mean' && p.am < p.bm) || (isMax(p.b) && p.a.what === 'species mean' && p.bm < p.am);
    if (maxBelowMean) out.push({ ...p, why: 'a maximum below a mean' });
    else if (p.ratio > 3) out.push({ ...p, why: `${p.ratio.toFixed(1)} times apart` });
  }
  return out;
}
