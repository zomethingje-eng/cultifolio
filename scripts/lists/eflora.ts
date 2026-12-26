/**
 * Round 418: the e-Flora of South Africa (SANBI), read as two lists: where a plant grows, and when it flowers. The
 * archive holds descriptions published over a century in many works, each text with the citation of its own work. The
 * rules are the reviewer's replies 118 and 119 (26 December 2026) and the owner's yes of the same day:
 *
 * 1. Only a text whose own citation is marked [CC BY] is read, in English. One whose citation says "All rights
 *    reserved", or "Copyright held by" beside [CC BY], is left out: two marks that disagree are not permission.
 * 2. One habitat text a page, chosen by what its work covers and not by its age alone: a work on all of South Africa or
 *    southern Africa, or a revision of the plant's group (`tier` 1); then a flora of one region (2); then any other
 *    paper (3). Within each, the newest. A work that does not cover South Africa is left out.
 * 3. The row's head names the area the work covers, from a fixed table (`WORKS`) or the title's own words; a work whose
 *    area neither settles says "By the e-Flora of South Africa".
 * 4. A text that says only an altitude, or "Uncertain", says no habitat and is not read.
 * 5. No text that names a place narrower than a region, on any page (`namesAPlace`): some texts say where the last plants of a
 *    rare species stand. The rule knows the words it allows, not the places it refuses: a capitalised word it does not know
 *    keeps the text off the page, so it errs on the careful side and this file names no such place. A text left out
 *    is dropped before a page is matched, so nothing the site writes says which page had one.
 * 6. The words are the work's own, unaltered. A flowering time is the part of a description that says it, with
 *    "southern hemisphere" beside it; it is never added to the counted months.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { unzipSync, strFromU8 } from 'fflate';
import { SYNONYM_LEFT_OUT, ccByMarked, splitAuthor } from '../size/size-lib';
import { EFLORA_AREAS, EFLORA_HABITAT_FOLD } from '../../src/lib/dossier/eflora-areas';
import type { Row } from './list-lib';
import type { ListReader } from './loader';

export const EFLORA_FILE = 'dwca-flora_descriptions-v1.42.zip';
/** Kew's four areas of South Africa: the Cape Provinces, KwaZulu-Natal, the Free State and the Northern Provinces. */
export const SOUTH_AFRICA_L3: ReadonlySet<string> = new Set(['CPP', 'NAT', 'OFS', 'TVL']);

// ---- the works ------------------------------------------------------------------------------------------------------

export type Area = (typeof EFLORA_AREAS)[number]['id'];
export interface Work { tier: 1 | 2 | 3; area: Area; year: number }

/** The volumes of the series Strelitzia that cover an area of their own, by number. */
export const WORKS: Readonly<Record<string, { tier: 1 | 2; area: Area }>> = {
  '6': { tier: 2, area: 'north' }, // Seed plants of the northern provinces of South Africa
  '9': { tier: 2, area: 'cape' }, // Cape Plants
  '29': { tier: 2, area: 'cape' }, // Plants of the Greater Cape Floristic Region 1
  '30': { tier: 2, area: 'cape' }, // Plants of the Greater Cape Floristic Region 2
  '36': { tier: 1, area: 'southern' }, // Identification guide to the southern African grasses
  '38': { tier: 2, area: 'free-state' }, // Plants of the Free State
  '41': { tier: 2, area: 'eastern-cape' }, // A Flora of the Eastern Cape Province
  '42': { tier: 1, area: 'southern' } // Iridaceae of southern Africa
};
const REVISION = /revis|taxonom|systematic|monograph|synopsis|conspectus|review|\bgenus\b|\bgenera of\b|\bspecies of\b/i;

/** What a citation's work covers; null where it does not cover South Africa. */
export function workOf(cite: string): Work | null {
  const head = cite.split('[')[0];
  if (/Fl\. Zambes|Fl\. Trop\. E/.test(head)) return null;
  const year = Number(/\b((?:18|19|20)\d\d)[a-z]?\./.exec(head)?.[1] ?? 0);
  const known = WORKS[/Strelitzia (\d+)/.exec(head)?.[1] ?? ''];
  if (known) return { ...known, year };
  if (/Fl\. S\. Africa/.test(head)) return { tier: 1, area: 'southern', year };
  // The title alone: a journal's own name ("S. African J. Bot.") says nothing of what the paper covers.
  const title = head.replace(/^.*?\b(?:18|19|20)\d\d[a-z]?\.\s*/, '').replace(/(?:S\. African J|J\. S\. African|Fl\. Pl\. (?:South |S\. )?Africa).*$/, '');
  const area: Area = /southern Africa/i.test(title) ? 'southern' : /South Africa/.test(title) ? 'south-africa' : 'unsaid';
  return { tier: REVISION.test(title) ? 1 : 3, area, year };
}

/** A citation the site may read a text under (rule 1). */
export const openCitation = (cite: string | undefined): cite is string => ccByMarked(cite) && !/copyright held/i.test(cite!);
/** The citation as the row gives it: without the mark, which /about/data states. */
export const citeWords = (cite: string): string => cite.replace(/\s*\[CC BY\]\.?/g, '').replace(/\s+/g, ' ').trim();

// ---- the place rule -------------------------------------------------------------------------------------------------

/** Names of vegetation and of rock spread over a whole region, taken off before a text's words are read. */
const SPREAD = /\b(?:Sub-?\s?Escarpment (?:Grassland|Savanna)|Albany Thicket|Eastern Fynbos-\s?Renosterveld|Rainshadow Valley Karoo|Indian (?:Ocean )?Coastal Belt|Drakensberg(?: Grassland| Escarpment| Mountains?| Mts\.?)?|(?:Mesic |Dry )?Highveld Grassland|Vredefort Dome Savanna|Fish River [Ss]crub|Dohne [Ss]ourveld|(?:Upper|Lower|Nama|Succulent|Great|Little) Karoo|Table Mountain (?:[Ss]andstones?|[Gg]roup|(?:geological )?[Ss]eries)|Cape (?:[Gg]ranite|[Ss]andstones?|[Ff]loristic|[Pp]rovinces?|[Ss]ourveld|[Ff]olded|[Ff]lats))\b/g;
/** Regions as wide as a province or nearly, countries, continents and seas. */
const WIDE: ReadonlySet<string> = new Set(['Africa', 'African', 'Cape', 'Karoo', 'Karroo', 'Namaqualand', 'Kalahari', 'Drakensberg', 'Natal', 'KwaZulu-Natal', 'KZN', 'Transvaal', 'Transkei', 'Zululand', 'Mpumalanga', 'Limpopo', 'Gauteng', 'State', 'Lesotho', 'Swaziland', 'Eswatini', 'Namibia', 'Namib', 'Botswana', 'Zimbabwe', 'Mozambique', 'Zambia', 'Malawi', 'Tanzania', 'Angola', 'Kenya', 'Madagascar', 'Europe', 'Asia', 'Australia', 'Australian', 'America', 'American', 'Argentina', 'Brazil', 'India', 'Mexico', 'Mediterranean', 'Indian', 'Atlantic', 'Ocean', 'Afro-montane', 'Afromontane', 'Highveld', 'Lowveld', 'Bushveld', 'Escarpment', 'Biome', 'Acocks', "Acocks's", 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December', 'Jan', 'Feb', 'Mar', 'Apr', 'Jun', 'Jul', 'Aug', 'Sep', 'Sept', 'Oct', 'Nov', 'Dec']);
/** A feature written as part of a name: a capitalised word and one of these, "Such River" and "River Such" alike. */
const FEATURE = '(?:Rivers?|Mountains?|Mts?|Berg|Hills?|Valley|Bay|Range|Pass|Poort|Nek|Kop|Kloof|Peaks?|Point|Islands?|Plateau|District|Divisions?|Reserve|Park|Dam|Town|City|Forest|Lake|Vlei|Peninsula|Gorge|Falls|Beach|Estuary|Mouth)';
const NAMED = new RegExp(`\\b[A-Z][A-Za-z'’\\-]+ ${FEATURE}\\b|\\b(?:River|Mount|Lake|Cape|Port|Fort|St\\.?|Mt\\.?) [A-Z][a-z]+`);
/** Words that place a plant with no capital: a farm, a distance or a bearing from anywhere but the sea, a grid square, coordinates, one mountain alone. */
const PLACED = [
  /\bfarms?\b/i,
  /\b\d+(?:[.,]\d+)?\s?(?:km|kms|kilomet\w+|miles?|mi)\b(?!\.?\s+(?:of|from)\s+(?:the\s+)?(?:coast|sea|shore|beach)|\s+inland)/i,
  /\b(?:north|south|east|west)(?:-?(?:east|west))?(?:wards?)? (?:of|from) (?:the )?[A-Z]/i,
  /\b[NSEW]{1,3} (?:of|from) (?:the )?[A-Z]/,
  /\b[1-3]\d[1-3]\d\s?[A-D]{2}\b|\d\s?°\s?\d|\d+\s?°\s?[NSEW]\b|\b\d{1,2}\s\d{1,2}'?\s?[SE]\b/,
  /\bnature reserve\b|\bnational park\b/i,
  /\b(?:single|one|only) (?:mountain|hill|site|locality|farm|valley|kloof|koppie)\b/i,
  /\btype locality\b/i
];
/** Whether a text names a place narrower than a region. `ordinary`: a word known to be no name (the archive writes it without a capital, or it is a plant group's). */
export function namesAPlace(text: string, ordinary: (word: string, starts?: boolean) => boolean): boolean {
  const t = text.replace(SPREAD, ' ');
  if (NAMED.test(t) || PLACED.some((r) => r.test(t))) return true;
  for (const m of t.matchAll(/(?<![A-Za-z])[A-Z][A-Za-z'’\-]+/g)) {
    const w = m[0].replace(/['’\-]+$/, ''), starts = !t.slice(0, m.index).trim() || /[.;:]\s*$/.test(t.slice(0, m.index));
    if (w.length < 3 || WIDE.has(w) || ordinary(w, starts)) continue;
    // "S-facing", "SW-facing", "Fynbos-Renosterveld": each part by itself, the compass's letters being no name.
    const parts = w.split('-');
    if (parts.length > 1 && parts.every((x) => /^[NSEW]{1,3}$/.test(x) || WIDE.has(x) || ordinary(x, starts))) continue;
    return true;
  }
  return false;
}
/** The archive's ordinary words: written without a capital in its descriptions (three times; once for a word that starts a sentence), or the name of a genus or a family it holds. */
export function ordinaryWords(texts: Iterable<string>, groups: Iterable<string>): (word: string, starts?: boolean) => boolean {
  const n = new Map<string, number>();
  for (const t of texts) for (const m of t.matchAll(/(?<![A-Za-z])[a-z]{3,}(?![A-Za-z])/g)) n.set(m[0], (n.get(m[0]) ?? 0) + 1);
  const g = new Set(groups);
  return (w, starts = false) => g.has(w) || (n.get(w.toLowerCase()) ?? 0) >= (starts ? 1 : 3);
}

// ---- the texts ------------------------------------------------------------------------------------------------------

/** A text filed as a habitat that tells one plant from another, or says only how far it spreads. */
const NO_HABITAT = /\bis distinguished from\b|^Form A\b|^To the \w+ part of the Flora\b|^(?:It occurs )?almost throughout\b|^A widespread, cosmopolitan \w+\.?$|^Widespread(?: and common)?(?:, [\d\-\s]+m)?\.?$/i;
/** A text that says no habitat: an altitude alone, that it is not known, or none of it a habitat. */
export const saysNothing = (text: string): boolean => NO_HABITAT.test(text.trim()) || /^(?:uncertain|unknown|not known|(?:habitat\??)?(?:alt(?:itude)?\.?|up to|from|below|above|to|c\.|\d[\d\s,.\-–()]*|m\b|a\.s\.l|[\s,.:;?\-–])*)\.?$/i.test(text.trim());

const M = '(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sept?|Oct|Nov|Dec)[a-z]*';
const WHEN = `(?:${M}|spring|summer|autumn|winter|year|months|rain)`;
const FLOWERING = new RegExp(`\\b(?:Flowering(?: time| period| season)?|Flowers?(?: mainly| mostly| usually)? (?:in|from|between|throughout))\\b[\\s:]*(?:[a-z(±,\\s-]*)${WHEN}[^A-Z]*(?:${WHEN}[^A-Z]*)*`);
const SEASON = '(?:spring|summer|autumn|winter)';
/** How the words after "Flowering time" begin where they do say a time; anything else ("in terminal cymes") is not read as one. */
const SAYS_WHEN = new RegExp(`^[(±\\s]*(?:${M}\\b|(?:in|from|between|during|throughout|at|around)? ?(?:the )?(?:early|late|mid|end|beginning|middle|very)?[ -]?(?:of )?(?:the )?(?:${M}\\b|${SEASON}|year)|all year|year-round|almost all year|throughout|probably|possibly|usually|mainly|mostly|chiefly|predominantly|occasionally|sporadic|peaking|(?:has been )?recorded|noted|varying|commences|begins|occurs|takes place|is (?:from|in|between|mainly)|(?:closely )?correlated with)`, 'i');
/** A plant's other parts: a line that goes on to them is a description, not a time. */
const OTHER_PARTS = /\b(?:perianth|petals?|tepals?|sepals?|stamens?|corm|bracts?|bracteoles?|recognised|distinguish\w*|mentioned|cymes?|anthers?)\b/i;
/** The part of a description that says when the plant flowers, as written; null where it says no month, season or year, or it is not clear that it does. */
/** The words after "Flowering time": the row's head says those. */
const saidOf = (line: string): string => line.replace(/^(?:Flowering(?: time| period| season)?|Flowers?)\s*:?\s*(?=[a-z(±]|[A-Z][a-z]{2,8}\b)/, '').trim();
export function floweringIn(text: string): string | null {
  const m = FLOWERING.exec(text);
  if (!m) return null;
  // The pattern stops at a capital letter: where that is inside a sentence ("in the Western Cape"), the sentence is taken to its end.
  let end = m.index + m[0].length;
  if (/\b(?:the|in|of|at|from|to|and|near|around|for|with|by)\s*$/.test(m[0]) && end < text.length) { const rest = /^.*?\.(?=\s+[A-Z]|\s*$)/.exec(text.slice(end)); end += rest ? rest[0].length : text.length - end; }
  const line = text.slice(m.index, end).trim().replace(/\s+/g, ' '), said = saidOf(line);
  // Half of a bracket: the line was cut in the archive, or here.
  if ((line.match(/\(/g) ?? []).length !== (line.match(/\)/g) ?? []).length) return null;
  return SAYS_WHEN.test(said) && !OTHER_PARTS.test(line) ? line : null;
}
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
/** The months a flowering time names, its ranges filled; a rarer month in brackets is left out. */
export function monthsOf(text: string): Set<number> {
  const out = new Set<number>();
  for (const m of text.replace(/\([^)]*\)/g, ' ').matchAll(new RegExp(`(${M})\\.?(?:\\s*(?:-|–|to)\\s*(${M}))?`, 'g'))) {
    const a = MONTHS.indexOf(m[1].slice(0, 3).toLowerCase()), b = m[2] ? MONTHS.indexOf(m[2].slice(0, 3).toLowerCase()) : a;
    for (let i = a; ; i = (i + 1) % 12) { out.add(i); if (i === b) break; }
  }
  return out;
}
/** The row's words of a flowering time: the row's head says "Flowering time", so the words do not say it again. */
export function floweringWords(line: string): string {
  const said = saidOf(line);
  const words = /\b(?:Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec)\.$/.test(said) ? said : said.replace(/[.,;:\s]+$/, '');
  return words.length > 60 ? `${words} (southern hemisphere)` : `${words}, southern hemisphere`;
}

/** A text as a row's fact carries it to the page's choice: the work's tier, year and area, the words, the citation. */
interface Text { tier: number; year: number; area: Area; text: string; cite: string }
const pack = (t: Text): string => JSON.stringify([t.tier, t.year, t.area, t.text, t.cite]);
const unpack = (f: string): Text => { const [tier, year, area, text, cite] = JSON.parse(f) as [number, number, Area, string, string]; return { tier, year, area, text, cite }; };
const inOrder = (facts: readonly string[]): Text[] => facts.map(unpack).sort((a, b) => a.tier - b.tier || b.year - a.year || (a.text < b.text ? -1 : 1));
/** The entry's parts: the words and the citation of each area of `EFLORA_AREAS`, in its order. */
function partsOf(texts: readonly Text[]): string[] {
  const out = EFLORA_AREAS.flatMap(() => ['', '']);
  for (const t of texts) { const i = EFLORA_AREAS.findIndex((a) => a.id === t.area) * 2; if (!out[i]) { out[i] = t.text; out[i + 1] = t.cite; } }
  return out;
}

export interface EfloraTables { taxon: string; reference: string; description: string }
const tsv = (text: string): string[][] => text.split(/\r?\n/).filter(Boolean).slice(1).map((l) => l.split('\t'));

/** The archive's three tables as rows of the two lists (`what`); a text the rules leave out gives none. */
export function efloraRows(z: EfloraTables, what: 'habitat' | 'flowering'): Row[] {
  const refs = new Map(tsv(z.reference).map((r) => [r[1], r[2]] as const));
  const taxa = tsv(z.taxon), texts = tsv(z.description);
  const names = new Map(taxa.map((t) => [t[0], t[2]] as const));
  const ordinary = ordinaryWords(texts.map((t) => t[1] ?? ''), taxa.map((t) => (t[2] ?? '').split(' ')[0]).concat(texts.flatMap((t) => (t[1] ?? '').match(/\b[A-Z][a-z]+aceae\b/g) ?? [])));
  const rows: Row[] = [];
  for (const [id, text, type, source, lang] of texts) {
    const given = names.get(id), cite = refs.get(source);
    if (!given || !text || !openCitation(cite) || (lang && !/^english$/i.test(lang))) continue;
    const work = workOf(cite);
    if (!work) continue;
    let words: string | null;
    if (what === 'habitat') words = type === 'Habitat' ? text.replace(/\s+/g, ' ').trim() : null;
    else words = type === 'Distribution' || type === 'ChromosomeNr' ? null : floweringIn(text);
    if (!words || (what === 'habitat' && saysNothing(words)) || namesAPlace(words, ordinary)) continue;
    const { name, author } = splitAuthor(given);
    if (SYNONYM_LEFT_OUT.get(name)) continue;
    rows.push({ name, author: author || undefined, fact: pack({ ...work, text: what === 'flowering' ? floweringWords(words) : words, cite: citeWords(cite) }) });
  }
  return rows;
}

/** One habitat text, by the works' order. */
export const chooseHabitat = (facts: readonly string[]): readonly string[] => partsOf(inOrder(facts).slice(0, 1));
/** One flowering time, by the works' order; and with it the next that shares no month with it. */
export function chooseFlowering(facts: readonly string[]): readonly string[] {
  const all = inOrder(facts), first = all[0], a = monthsOf(first.text);
  const other = a.size ? all.find((t) => { const b = monthsOf(t.text); return t.area !== first.area && b.size > 0 && ![...b].some((m) => a.has(m)); }) : undefined;
  return partsOf(other ? [first, other] : [first]);
}

function open(dir: string): EfloraTables {
  const z = unzipSync(readFileSync(join(dir, EFLORA_FILE)), { filter: (f) => /^(?:taxon|reference|description)\.txt$/.test(f.name) });
  for (const m of ['taxon.txt', 'reference.txt', 'description.txt']) if (!z[m]) throw new Error(`${EFLORA_FILE} holds no ${m}`);
  return { taxon: strFromU8(z['taxon.txt']), reference: strFromU8(z['reference.txt']), description: strFromU8(z['description.txt']) };
}
const scope: ListReader['scope'] = { words: 'South Africa: pages Kew gives no native area there', strict: true, has: (_e, p) => !!p && [...p.native].some((a) => SOUTH_AFRICA_L3.has(a)) };
export const LIST_READERS_EFLORA: readonly ListReader[] = [
  { id: 'eflora-habitat', folder: '20-eflora-south-africa', scope, rows: (dir) => efloraRows(open(dir), 'habitat'), word: chooseHabitat },
  { id: 'eflora-flowering', folder: '20-eflora-south-africa', scope, rows: (dir) => efloraRows(open(dir), 'flowering'), word: chooseFlowering }
];
export { EFLORA_HABITAT_FOLD };
