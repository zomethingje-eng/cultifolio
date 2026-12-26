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
import { readFileSync } from 'node:fs';
import { matchStrict, speciesOf, type Kew } from '../select-species-lib';
import { words } from '../../src/lib/dossier/kew-names';

export type SourceId = 'try' | 'cactecodb' | 'austraits' | 'eflora' | 'palmtraits';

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
  palmtraits: {
    name: 'PalmTraits 1.0 (Kissling et al. 2019, Scientific Data 6, 178, doi:10.1038/s41597-019-0189-0)',
    version: 'Dryad doi:10.5061/dryad.ts45225, the files of the "Sep 09, 2020 version", downloaded by the owner 13 December 2026',
    licence: 'CC0',
    licenceRead: '"License: Public domain" with the CC0 mark, on the Dryad page, read by the owner 13 December 2026',
    what: 'MaxStemHeight_m, "Maximum stem height" (m), and Max_Blade_Length_m for a palm with no visible stem; one source line a species'
  },
  eflora: {
    name: 'e-Flora of South Africa (SANBI)',
    version: 'v1.42 of 2023-07-26, dwca-flora_descriptions-v1.42.zip',
    licence: 'CC BY 4.0',
    licenceRead: 'CC BY 4.0 in its eml.xml; the citations in reference.txt are marked one by one, and only a text whose own is marked [CC BY] is taken (7,409 of the 43,078 say "All rights reserved")',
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
  const leading = rows.filter((r) => r.status !== 'Misapplied' && speciesOf(kew, r.id) === m.id);
  const via = leading.map((r) => `${r.name} ${r.authors}`.trim() + ` (Kew: ${r.status.toLowerCase()}${r.homotypic ? ', homotypic' : ''})`).join('; ');
  // The owner's rule of 12 December 2026 (round 262's trial, its recommendation 3): a homotypic synonym (the same type
  // renamed, or a spelling Kew files as orthographic) is the same plant and is taken; a heterotypic one (another taxon
  // Kew sinks into the species) measures a part of it and is left out. Kew's names file says which; where the rows the
  // name leads by are not all homotypic, it is left out (rule 3: not guessed).
  if (!leading.length || !leading.every((r) => r.homotypic || r.status === 'Orthographic')) return { id: null, why: `heterotypic: Kew sinks this taxon into the species, so its figure is of a part of it (the owner's rule, 12 December 2026): ${via || 'no row leads to it'}` };
  return { id: m.id, how: 'synonym', via };
}

/**
 * Round 264: the owner's synonym rule for a match made by another authority (TRY 55040's, through GBIF's backbone): what
 * Kew says of `name` against the page of Kew's `pageId`. "same" where Kew accepts the name as the page's own, "homotypic"
 * where every row of the name that leads to the page is homotypic or a spelling; otherwise why it is left out: Kew
 * sinks another taxon into the species, or Kew holds no row of the name leading to the page (not guessed, rule 3).
 */
export function synonymRule(kew: Kew, name: string, pageId: string | null, spellings: ReadonlySet<string> = SPELLINGS_TAKEN): { take: true; kind: 'same' | 'homotypic' | 'spelling' } | { take: false; why: string } {
  if (!pageId) return { take: false, why: 'a synonym on a page Kew does not hold: Kew cannot say whether it is the same plant' };
  const all = kew.byWords.get(words(name)) ?? [];
  const rows = all.filter((r) => r.status !== 'Misapplied' && speciesOf(kew, r.id) === pageId);
  if (!rows.length) {
    // A spelling Kew does not list (the owner took "Robinia pseudacacia" and "Impatiens wallerana" as the same plant, 12
    // December 2026): a name Kew holds no row of at all, within two letters of the page's own accepted name, taken only
    // where the pair is on the owner's list (his yes of 14 December 2026 to the 53 pairs read; `SPELLINGS_TAKEN`). A pair
    // within two letters that is not on it is refused, and says so, for the owner to read.
    const own = kew.rows.get(pageId);
    if (!all.length && own && editWithin(words(name), words(own.name), SPELLING_LETTERS)) {
      if (spellings.has(spellingPair(name, own.name))) return { take: true, kind: 'spelling' };
      return { take: false, why: `a spelling Kew does not list, within ${SPELLING_LETTERS} letters of ${own.name}, not on the owner's list of spellings taken (${SPELLINGS_FILE}): not read, so not taken` };
    }
    return { take: false, why: `Kew holds no row of ${name} leading to the page: whether it is the same plant is not known` };
  }
  if (rows.some((r) => r.status === 'Accepted' && r.id === pageId)) return { take: true, kind: 'same' };
  if (rows.every((r) => r.homotypic || r.status === 'Orthographic')) return { take: true, kind: 'homotypic' };
  return { take: false, why: `heterotypic: Kew sinks this taxon into the species, so its figure is of a part of it (the owner's rule, 12 December 2026): ${rows.map((r) => `${r.name} ${r.authors}`.trim() + ` (Kew: ${r.status.toLowerCase()})`).join('; ')}` };
}

/** How many letters a spelling may differ from the page's own name (round 264): "pseudacacia" is one from "pseudoacacia". */
export const SPELLING_LETTERS = 2;
/**
 * The spellings Kew does not list that are taken (round 264; the owner's yes of 14 December 2026): the 53 name pairs read
 * in the trial, as written and the page's accepted name, one a line, tab between. `editWithin` finds a candidate; only
 * this list takes it.
 */
export const SPELLINGS_FILE = 'scripts/size/spellings-taken.tsv';
export const spellingPair = (asWritten: string, page: string) => `${words(asWritten)}\u0000${words(page)}`;
export function readSpellings(text: string): Set<string> {
  const out = new Set<string>();
  for (const l of text.split(/\r?\n/)) {
    if (!l.trim() || l.startsWith('#') || l.startsWith('as written\t')) continue;
    const [a, b] = l.split('\t');
    if (a?.trim() && b?.trim()) out.add(spellingPair(a.trim(), b.trim()));
  }
  return out;
}
export const SPELLINGS_TAKEN: ReadonlySet<string> = readSpellings(readFileSync(new URL('./spellings-taken.tsv', import.meta.url), 'utf8'));
/** Whether two strings are within `n` single-letter edits. */
export function editWithin(a: string, b: string, n: number): boolean {
  if (Math.abs(a.length - b.length) > n) return false;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length] <= n;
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

/**
 * Whether an e-Flora text may be taken: its own citation is marked [CC BY] (the reviewer's reply 117 of 26 December 2026). Until round 417
 * this file said that every citation was, and 708 sentences marked "All rights reserved" were in the trial's table with 29 of another mark
 * or none. The table was never published. No mark, no text; [CC BY-SA] is not [CC BY].
 */
export const ccByMarked = (citation: string | undefined): boolean => !!citation && citation.includes('[CC BY]') && !/all rights reserved/i.test(citation);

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

/*
 * Round 264: the size row's order and the one rule for two figures that contradict outright (the owner's answer of 14
 * December 2026 to item 1, "Your rec"; docs/TRIALS-264.md). The order, the row first and the rest "Also:": CactEcoDB and
 * PalmTraits; the e-Flora's sentence; AusTraits; TRY's global mean; TRY 55040's stated maxima (A); the tallest measured
 * (B). In an outright contradiction the lower-ranked source's figure is not shown, and the record says which and why.
 * Round 262's rule (A not shown where under half the global mean) is this rule: A now ranks below the mean.
 *
 * An outright contradiction: a figure more than twice a maximum another source states (a stated maximum is a ceiling; a
 * mean, another maximum or a measured plant over twice it cannot both stand), with no regional words on either to explain
 * it (AusTraits' "in Australia" for a species native beyond). A maximum over twice a mean is no contradiction: a maximum
 * may be far above a mean. A quoted sentence and a palm's leaf blade are not heights, so they are never compared. Nothing
 * is blended and no value is changed: a figure is shown as its source gives it, or not shown and listed.
 */
export type RowSource = SourceId | 'try55040-a' | 'try55040-b';
/** The order of the row's sources, the first the row; sources in one group rank alike (a palm is no cactus). */
export const ROW_ORDER: ReadonlyArray<ReadonlyArray<RowSource>> = [['cactecodb', 'palmtraits'], ['eflora'], ['austraits'], ['try'], ['try55040-a'], ['try55040-b']];
export const rankOf = (s: RowSource): number => ROW_ORDER.findIndex((g) => g.includes(s));
/** Each source as the record names it in a figure's reason. */
export const ROW_NAMES: Record<RowSource, string> = { cactecodb: 'CactEcoDB', palmtraits: 'PalmTraits', eflora: 'the e-Flora of South Africa', austraits: 'AusTraits', try: 'TRY', 'try55040-a': 'TRY 55040', 'try55040-b': 'TRY 55040' };
/** What a figure is: a stated maximum, a species mean, the tallest plant measured, or neither (a quoted sentence, a leaf blade). */
export type FigureKind = 'maximum' | 'mean' | 'measured' | 'other';
export const KIND_WORDS: Record<FigureKind, string> = { maximum: 'stated maximum', mean: 'mean', measured: 'tallest measured', other: 'figure' };
export type Figure = { source: RowSource; kind: FigureKind; metres: number | null; /** Words that explain a figure by its region ("in Australia"); such a figure contradicts nothing. */ regional?: string };
/** How many times a stated maximum another figure must pass to contradict it. */
export const CONTRADICTS = 2;
const passes = (a: Figure, ceiling: Figure) => ceiling.kind === 'maximum' && a.kind !== 'other' && a.metres !== null && ceiling.metres !== null && a.metres > CONTRADICTS * ceiling.metres;
/** Whether two figures contradict outright: one more than twice the other's stated maximum, neither explained by its region. */
export function contradict(a: Figure, b: Figure): boolean {
  if (a.regional || b.regional || a.kind === 'other' || b.kind === 'other') return false;
  return passes(a, b) || passes(b, a);
}
const metresText = (x: number) => (x >= 10 ? x.toFixed(0) : x >= 1 ? x.toFixed(1).replace(/\.0$/, '') : x.toFixed(2).replace(/0$/, '')) + ' m';
const whose = (name: string) => (name.endsWith('s') ? `${name}'` : `${name}'s`);
/** The record's words for a figure not shown: "TRY's mean, 0.8 m, not shown: over twice PalmTraits' stated maximum". */
export function heldWords(f: Figure, by: Figure): string {
  const mine = `${whose(ROW_NAMES[f.source])} ${KIND_WORDS[f.kind]}, ${metresText(f.metres!)}, not shown`;
  const theirs = `${whose(ROW_NAMES[by.source])} ${KIND_WORDS[by.kind]}`;
  return passes(f, by) ? `${mine}: over twice ${theirs}` : `${mine}: under half ${theirs}, ${metresText(by.metres!)}`;
}
export type Held<F extends Figure = Figure> = { fig: F; by: F; why: string };
/**
 * The rule over one page's figures: in the order, each figure shown unless it contradicts one shown above it from a
 * higher-ranked source; then it is held, with the figure it contradicts and the reason. A figure held contradicts nothing
 * below it. Two of one rank are both shown. The row (the first shown) is never held: nothing ranks above it.
 */
export function sizeRule<F extends Figure>(figs: readonly F[]): { shown: F[]; held: Held<F>[] } {
  const sorted = figs.map((f, i) => ({ f, i })).sort((x, y) => rankOf(x.f.source) - rankOf(y.f.source) || x.i - y.i).map((x) => x.f);
  const shown: F[] = [], held: Held<F>[] = [];
  for (const f of sorted) {
    const by = shown.find((s) => rankOf(s.source) < rankOf(f.source) && contradict(f, s));
    if (by) held.push({ fig: f, by, why: heldWords(f, by) });
    else shown.push(f);
  }
  return { shown, held };
}

/*
 * Round 264 (the owner's answer of 14 December 2026 to item 2): a figure withheld by the Corrections record
 * (corrections/corrections.json, `done: "withheld"`; src/lib/corrections.ts checks its fields). The size table reads it
 * and leaves that one source's figure off that one page; an entry whose figure is not the source's row there is refused,
 * so the table stops rather than leave out a figure nobody read.
 */
export type WithheldEntry = { page: string; source: string; withheld: { table: string; figure: string; unit: string }; reason: string; against: string[] };
export function withheldOf(raw: unknown): WithheldEntry[] {
  const es = (raw as { entries?: unknown[] } | null)?.entries;
  return Array.isArray(es) ? (es as Array<WithheldEntry & { done?: string }>).filter((e) => e && e.done === 'withheld') : [];
}
type Withholdable = { key: string; source: string; value?: string; max?: string; unit: string };
/**
 * The rows of `sources` with every withheld figure taken out. `keyOf` gives a page's key from its address (the index's
 * slug). `problems` lists each entry of these sources that does not hold: no page of that address, or no row of that
 * source on the page with that figure and unit.
 */
export function applyWithheld<R extends Withholdable>(rows: readonly R[], entries: readonly WithheldEntry[], keyOf: (page: string) => string | undefined, sources: ReadonlySet<string>): { kept: R[]; withheld: Array<{ row: R; entry: WithheldEntry }>; problems: string[] } {
  const problems: string[] = [];
  const out = new Map<R, WithheldEntry>();
  for (const e of entries) {
    if (!sources.has(e.withheld.table)) continue;
    const key = keyOf(e.page);
    if (!key) { problems.push(`corrections.json withholds the ${e.withheld.table} figure ${e.withheld.figure} ${e.withheld.unit} on ${e.page}, a page the index does not hold`); continue; }
    const mine = rows.filter((r) => r.key === key && r.source === e.withheld.table);
    const r = mine.find((x) => x.unit === e.withheld.unit && (x.value === e.withheld.figure || x.max === e.withheld.figure));
    if (!r) { problems.push(`corrections.json withholds the ${e.withheld.table} figure ${e.withheld.figure} ${e.withheld.unit} on ${e.page}, but the table's ${e.withheld.table} row there is ${mine.length ? mine.map((x) => `${x.max ?? x.value} ${x.unit}`).join(', ') : 'none'}`); continue; }
    out.set(r, e);
  }
  return { kept: rows.filter((r) => !out.has(r)), withheld: [...out].map(([row, entry]) => ({ row, entry })), problems };
}
