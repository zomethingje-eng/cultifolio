/**
 * Published guides (round 462; the reviewer's reply 156, the owner's yes of 1 January 2027): growing advice by a garden, a
 * society or an experienced grower, each a card that names and links its page. A card is a file of the repo,
 * `published/<id>.json`, added by hand once the owner has passed the source and the card. Its rows are the source's own
 * figures and short phrases, cut down and not reworded; the sentence each came from is kept outside the repo. Nothing of
 * it enters the dataset, the feed or a download. Pure.
 */

/** A card's rows: first "Poisonous", in its source's words, a warning and never a treatment (round 463; the reviewer's reply 159); then a grower's card's, in its order and words (`guideRows`), with Propagation (seed, cuttings, offsets, division), Temperature for a page that gives summer's with
 * winter's, and "What can go wrong" where a grower's own card has "What went wrong" (replies 157 and 44: here it is a warning).
 * A cut may not drop "can", "may", "tolerates", a time limit, a season or a condition (reply 157). */
export const ROWS = [
  { k: 'poison', label: 'Poisonous' },
  { k: 'light', label: 'Light' },
  { k: 'water', label: 'Water' },
  { k: 'winter', label: 'Winter' },
  { k: 'temperature', label: 'Temperature' },
  { k: 'mix', label: 'Mix and pot' },
  { k: 'feeding', label: 'Feeding' },
  { k: 'flowering', label: 'Flowering' },
  { k: 'sowing', label: 'Propagation' },
  { k: 'wrong', label: 'What can go wrong' },
  { k: 'tips', label: 'Tips' }
] as const;
export type RowKey = (typeof ROWS)[number]['k'];

/** The licences whose text may be shown in full, each with its address. */
export const OPEN_LICENCES: Readonly<Record<string, string>> = {
  'CC BY 4.0': 'https://creativecommons.org/licenses/by/4.0/',
  'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/',
  'OGL v3.0': 'https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/',
  'CC0 1.0': 'https://creativecommons.org/publicdomain/zero/1.0/',
  'Public domain': 'https://creativecommons.org/publicdomain/mark/1.0/'
};

/** The words a source asks for, or its licence, where the licence is not one that lets its text be shown in full (the reviewer's reply 165). */
const NC = { name: 'CC BY-NC-SA 3.0', url: 'https://creativecommons.org/licenses/by-nc-sa/3.0/' };
export const SOURCE_TERMS: Readonly<Record<string, { credit?: string; name: string; url: string }>> = {
  'Pacific Bulb Society': { credit: 'Copyright Pacific Bulb Society, www.pacificbulbsociety.org', name: `${NC.name} US`, url: `${NC.url}us/` },
  'PROSEA Handbook': { ...NC, name: `${NC.name} NL` },
  'PROTA Handbook': { ...NC, name: `${NC.name} NL` }
};

export interface PublishedGuide {
  id: string;
  /** Null where the page names nobody and the garden itself speaks. */
  author: string | null;
  /** The garden or society, as it names itself. */
  source: string;
  /** The same in few words, for "Read it at …". */
  at: string;
  /** The year it was written or last revised, as its page says; null where it says none. */
  year: number | null;
  url: string;
  /** One of OPEN_LICENCES; null for every other page. */
  licence: string | null;
  /** A line of ours under the author's name, where a reader should know it. */
  note?: string;
  /** What it covers, where its page says so. */
  covers?: string;
  /** A guide to a genus that is about some of it alone (azaleas, garden salvias): "covers" says which, and no species without a guide is sent to it (reply 165). */
  part?: true;
  /** One of the crops a species is grown as, where the page is about that one alone: "broccoli", beside its source and its year. */
  crop?: string;
  /** Written about one species, or about a genus. */
  rank: 'species' | 'genus';
  /** That species' or genus's name, as the page writes it. */
  about: string;
  /** The species' pages it stands on, by slug; none for a guide that stands on its genus's page alone. */
  on: string[];
  /** Those of them whose species the guide never names. */
  unnamed?: string[];
  /** Where its advice was written for, as its page or its site says; or, where neither says, where the source itself is. One of the two. */
  for?: string;
  from?: string;
  /** Whose seasons its rows are in; none on a handbook of lands on both sides of the equator (reply 164), whose rows name the place of a month they give. */
  hemisphere?: 'north' | 'south';
  /** The day the page was read, YYYY-MM-DD. */
  read: string;
  /** The row that stands straight after "Poisonous": the source's own warning against growing or buying the plant (reply 161), or that it is invasive in a region it names (reply 162). */
  first?: RowKey;
  rows: Partial<Record<RowKey, string>>;
  /** Its "Poisonous" row is not of eating, sap or touch but of pollen, dust, a use as medicine or a wound: it stands on the card, and no other page is told of it (reply 166). */
  harm?: 'other';
  /** An open-licence page's own words, shown under "Read the original". */
  original?: string;
  /** The original names products that may no longer be allowed. */
  oldProducts?: boolean;
}

/** The handbooks that cover lands on both sides of the equator: their cards name no hemisphere. */
const BOTH_SIDES = new Set(['PROSEA Handbook', 'PROTA Handbook', 'Tropical Forages', 'World Agroforestry']);
/** Round 468: a wiki many growers write, north and south of the equator: only a page one placed grower wrote has a hemisphere. */
const MANY_HANDS = new Set(['Pacific Bulb Society']);
const FIELDS = new Set(['id', 'author', 'source', 'at', 'year', 'url', 'licence', 'note', 'covers', 'part', 'crop', 'rank', 'about', 'on', 'unnamed', 'for', 'from', 'hemisphere', 'read', 'first', 'rows', 'harm', 'original', 'oldProducts']);
/** Fewer rows than this are no guide, "Poisonous" counted (reply 165). */
export const LEAST_ROWS = 3;
/** Sources that write of raising a plant from seed and of nothing else: one row is a whole guide (the reviewer's source list of 2 January 2027). */
export const SEED_ALONE = new Set(['Department of Conservation (NZ)']);
/** A row is a few words, and a card never enough of them to stand in for its page. A page that is not openly licensed gives seven rows at most,
 * about eighty words and two phrases to a row, "Poisonous" left out of all three (reply 159). */
export const ROW_WORDS = 24, CARD_WORDS = 110, CLOSED = { rows: 7, words: 85, phrases: 2 } as const;
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
/** Names of products that kill, in a row's words: never shown (reply 156). "Fungicide" and the like are kinds, and no row needs them. */
const PRODUCTS = /\b(?:fungicide|insecticide|pesticide|herbicide|miticide|captan|benlate|benomyl|chinosol|malathion|imidacloprid|neonicotinoid|provado|metaldehyde|dimethoate|nicotine|physan|thiram)s?\b/i;

/** What is wrong with a card's file, one line each; none where it holds. */
export function faults(id: string, x: unknown): string[] {
  const g = x as PublishedGuide, out: string[] = [], bad = (why: string) => out.push(`${id}: ${why}`);
  if (!g || typeof g !== 'object') return [`${id}: not a card`];
  for (const k of Object.keys(g)) if (!FIELDS.has(k)) bad(`${k} is not a field a card holds`);
  if (g.id !== id) bad('its id is not its file\'s name');
  if (g.author !== null && !g.author?.trim()) bad('author is a name, or null where the page gives none');
  for (const k of ['source', 'at', 'about'] as const) if (typeof g[k] !== 'string' || !g[k].trim()) bad(`${k} is missing`);
  if (g.year !== null && !(Number.isInteger(g.year) && g.year > 1800 && g.year < 2200)) bad('year is a year, or null where the page gives none');
  if (!/^https:\/\//.test(g.url ?? '')) bad('url is not an https address');
  if (g.licence !== null && !Object.hasOwn(OPEN_LICENCES, g.licence)) bad('licence is an open one the site shows, or null');
  if (g.licence && Object.hasOwn(SOURCE_TERMS, g.source)) bad('its source\'s licence is not an open one');
  if (g.original && !g.licence) bad('a page with no open licence is never shown in full');
  if (g.rank !== 'species' && g.rank !== 'genus') bad('rank is species or genus');
  if (g.crop !== undefined && !/^[A-Za-z][a-z' -]{2,30}$/.test(g.crop)) bad('crop is a crop\'s name');
  if (!Array.isArray(g.on) || (!g.on.length && g.rank !== 'genus') || g.on.some((s) => !/^[a-z0-9-]+$/.test(s))) bad('on names no page');
  if (g.unnamed && (g.rank !== 'genus' || g.unnamed.some((s) => !g.on.includes(s)))) bad('unnamed is of pages a guide to a genus stands on');
  if (!g.for?.trim() === !g.from?.trim()) bad('it says where it was written for, or where its source is: one of the two');
  if (BOTH_SIDES.has(g.source)) { if (g.hemisphere !== undefined) bad('its handbook covers both sides of the equator, so it names no hemisphere'); }
  else if (MANY_HANDS.has(g.source) && !g.from) { if (g.hemisphere !== undefined) bad('growers on both sides of the equator wrote its page, so it names no hemisphere'); }
  else if (g.hemisphere !== 'north' && g.hemisphere !== 'south') bad('hemisphere is north or south');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(g.read ?? '') || Number.isNaN(Date.parse(g.read))) bad('read is not a day');
  const rows = Object.entries(g.rows ?? {});
  if (SEED_ALONE.has(g.source) ? !g.rows?.sowing : rows.length < LEAST_ROWS) bad(SEED_ALONE.has(g.source) ? 'its source writes of raising plants from seed, and it has no such row' : `${rows.length} rows, ${LEAST_ROWS} at least`);
  if (g.part !== undefined && !(g.part === true && g.rank === 'genus' && g.covers)) bad('part is of a guide to a genus that says what it covers');
  if (g.first && !g.rows?.[g.first]) bad('first is a row it has not');
  if (g.harm !== undefined && !(g.harm === 'other' && g.rows?.poison)) bad('harm is of a "Poisonous" row it has');
  for (const [k, v] of rows) {
    if (!ROWS.some((r) => r.k === k)) bad(`${k} is not a row`);
    else if (typeof v !== 'string' || !v.trim()) bad(`${k} is empty`);
    else if (words(v) > ROW_WORDS) bad(`${k} is ${words(v)} words, ${ROW_WORDS} at most`);
    else if (PRODUCTS.test(v)) bad(`${k} names a product that kills`);
  }
  const n = rows.reduce((a, [, v]) => a + words(String(v)), 0);
  if (!g.licence) {
    const own = rows.filter(([k]) => k !== 'poison'), m = own.reduce((a, [, v]) => a + words(String(v)), 0);
    if (own.length > CLOSED.rows) bad(`${own.length} rows, ${CLOSED.rows} at most from a page with no open licence`);
    if (m > CLOSED.words) bad(`its rows are ${m} words, ${CLOSED.words} at most from a page with no open licence`);
    for (const [k, v] of own) if (String(v).split(';').length > CLOSED.phrases) bad(`${k} is more than ${CLOSED.phrases} phrases`);
  }
  if (n > CARD_WORDS) bad(`its rows are ${n} words, ${CARD_WORDS} at most`);
  return out;
}

/** It warns of eating, sap or touch: what the line on another plant's page may say (`harm`). */
export const warns = (g: PublishedGuide): boolean => !!g.rows.poison && !g.harm;

/** The order of a section: a guide that warns of poison first; then guides to the species, then to the genus; the newest first in each, one with no year last. */
export const inOrder = (list: readonly PublishedGuide[]): PublishedGuide[] =>
  [...list].sort((a, b) => Number(!!b.rows.poison) - Number(!!a.rows.poison) || (a.rank === b.rank ? 0 : a.rank === 'species' ? -1 : 1) || (b.year ?? 0) - (a.year ?? 0) || (a.id < b.id ? -1 : 1));

/** Round 469 (Design's reply 47): "Soil", where the guide was written for plants on land and its row says nothing of a pot. */
const mixWord = (g: PublishedGuide, word: string) => (/\bon land\b|\bnot in pots\b|^forestry\b/.test(g.for ?? '') && !/\bpots?\b|\bpotting\b/i.test(g.rows.mix ?? '') ? 'Soil' : word);

export const rowsOf = (g: PublishedGuide): Array<{ k: RowKey; label: string; text: string }> => {
  const at = (k: RowKey) => (k === 'poison' ? 0 : k === g.first ? 1 : 2);
  return ROWS.flatMap((r) => (g.rows[r.k] ? [{ ...r, label: r.k === 'mix' ? mixWord(g, r.label) : r.label, text: g.rows[r.k]! }] : [])).sort((a, b) => at(a.k) - at(b.k));
};
export const yearOf = (g: PublishedGuide): string => (g.year == null ? 'No date given' : String(g.year));
/** What a closed guide says under its head, each on a line of its own and never cut: its warning of poison (Design's reply 46), its mix, then its water, where it gives one; and its first two rows where it gives neither (reply 167). */
export interface Brief { label: string; text: string }
export const briefOf = (g: PublishedGuide): Brief[] => {
  const two = [{ label: mixWord(g, 'Mix'), text: g.rows.mix ?? '' }, { label: 'Water', text: g.rows.water ?? '' }].filter((x) => x.text);
  return two.length ? two : rowsOf(g).filter((r) => r.k !== 'poison').slice(0, 2).map(({ label, text }) => ({ label, text }));
};

/** The page a guide is drawn on: its genus, and its species' slug; null on a genus's own page. */
export interface On { genus: string; slug: string | null }
/**
 * The sentence over a genus guide's rows, in two parts round the genus's name (Design's reply 43); none of a guide to the
 * species, nor on the genus's own page, whose heading says it. A plant since moved to another genus says so, and a guide
 * that never names the species says that.
 */
export function aboutWords(g: PublishedGuide, on: On): [string, string] | null {
  if (g.rank !== 'genus' || on.slug === null) return null;
  const moved = g.about.toLowerCase() !== on.genus.toLowerCase(), unnamed = !!g.unnamed?.includes(on.slug);
  return ['Written about the genus ', `${moved ? ', where this plant was filed before' : unnamed ? '' : ', not this species alone'}.${unnamed ? ' It does not name this species.' : ''}`];
}

/** The name its page gives a plant that stands here under another: an older name, or one Kew files elsewhere (the reviewer's reply 158); null where they agree, or where its head names the crop. */
export const listedAs = (g: PublishedGuide): string | null => (g.rank === 'species' && !g.crop && !g.on.includes(g.about.toLowerCase().replace(/[^a-z]+/g, '-')) ? g.about : null);

/** Where a card's advice belongs: "Written for Florida.", or "A source in St. Louis, Missouri." where its page does not say. */
export const whereOf = (g: PublishedGuide): string => (g.for ? `Written for ${g.for}.` : `A source in ${g.from}.`);

/** The section's closed line: "3 guides, the newest of 2017". */
export function sectionLine(list: readonly PublishedGuide[]): string {
  const y = Math.max(0, ...list.map((g) => g.year ?? 0));
  return `${list.length} guide${list.length === 1 ? '' : 's'}${y ? (list.length === 1 ? `, of ${y}` : `, the newest of ${y}`) : ''}`;
}
