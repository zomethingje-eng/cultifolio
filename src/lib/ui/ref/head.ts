/**
 * What a species page says of itself to a search engine and a link preview, and the credit lines for photographs shown
 * outside a species page. Pure functions, so the rules are tested apart from the page (round sixty; X).
 *
 * The head: with a climate, the title names what only this page has and the description is the page's own figures, each
 * with its source; without one, a true list of what the page holds. Never the uncredited Wikipedia lead, which a search
 * engine already has from Wikipedia, and never "the cultivation it suggests", which the sheet does not give (the
 * self-review's 14, the round forty-two review A5, product 6).
 */
import { TITLE_ROOM } from './head-site';
import { clip } from '$core/text';
import { cultigenOf } from '$core/cultigen';
import { aLabel } from '$core/arch';
import { licenceLabel, licenceTag, type LicenceTag } from '$core/licence';
import { splitCommonsCredit } from '$dossier/photo-credit';
import { temp, rain, rainSay, ruleRain, METRIC, type Units } from '$core/units';
import { isHigh, rainTail } from '$core/rain-note';
import { yearRain } from '$climate/year-rain';

export { OG_ALT, TITLE_ROOM, BRAND, brandTitle } from './head-site';

type M = { tmax: number; tmin: number; precipMm: number; dli?: number };
export interface HeadInput {
  name: { scientific: string; family?: string | null };
  common?: string | null;
  climate: { status: string; months?: M[]; records?: number; extremes?: { minP01: number; years: number } | null; annualRain?: { p50?: number | null } | null; gauges?: string | null };
  native: number;
  photos: number;
  summary: boolean;
  /** Kew's own words (WCVP): its life form, climate and range (round 188; 73.3 and 73.7). */
  kew?: { lifeform?: string | null; climate?: string | null; area?: string | null } | null;
  /** The native regions in words: one phrase, or none (`rangeSaid`). */
  nativeNames?: readonly string[];
  /** The older names the page shows under "Also called", Kew's first. */
  synonyms?: readonly string[];
  /** Open records inside the range (GBIF). */
  /** The spots with a record in the native range, whatever the licence (round 429; the open ones alone before). */
  records?: number;
  /** Kew lists the plant only as a cultigen, IUCN as extinct in the wild, or some of its records may be of planted ones (round 436): its spots are not called wild. */
  cultigen?: boolean;
}

/** A common name worth adding: not the genus again (Welwitschia's English name is "Welwitschia"). */
export const commonOf = (h: HeadInput) => (h.common && h.common.toLowerCase() !== h.name.scientific.split(' ')[0].toLowerCase() ? h.common : null);


/**
 * The page's title: its names, then the first description of what the page holds that is true of it and fits in
 * TITLE_ROOM characters. Where none fits, the shortest true one is added all the same: a search result cuts a title's end,
 * and what it cuts is then the description, never a name (round 103; the launch review's round 2: 10,368 pages without a
 * habitat climate were titled by their name alone, and about 23,900 titles ran past 60 characters). The names are those
 * the page holds, never cut.
 */
export function speciesTitle(h: HeadInput): string {
  const c = commonOf(h);
  const nm = `${h.name.scientific}${c ? ` (${c})` : ''}`;
  const parts: string[] = [];
  if (h.climate.status === 'ok' && h.climate.months?.length) {
    // Round 188 (73.7): a page with a climate and no cold figures (the cold ones are titled by `coldTitle`) says what it
    // holds in the words a grower searches: "native range, rainfall, habitat climate", where "habitat rain and light" was.
    if (h.native) parts.push('native range, rainfall, habitat climate');
    parts.push('rainfall and habitat climate');
    parts.push('habitat climate');
  } else {
    // Round 188 (73.3): Kew's life form, in its words, where the page has no climate: "succulent subshrub, native range".
    const lf = lifeformOf(h);
    if (lf && h.native) parts.push(`${lf}, native range`);
    if (h.native && h.photos) parts.push('native range and photographs');
    if (h.native) parts.push('native range');
    if (lf) parts.push(lf); // the life form alone only where no range is held: "tree" says less of the page than "native range"
    if (h.photos) parts.push('photographs');
    parts.push('names and registers'); // every page holds its names, as the description says of a page with nothing else
  }
  const fits = parts.find((p) => `${nm}: ${p}`.length <= TITLE_ROOM);
  return `${nm}: ${fits ?? parts.reduce((a, b) => (b.length < a.length ? b : a))}`;
}

function and(xs: string[]): string {
  return xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`;
}

/**
 * A source's detail as a sentence of its own: capitalised, with its full stop, and with its article when the detail
 * begins by naming the source ("occurrence source did not answer" read "Occurrence source did not answer."), and when
 * it says a source did not answer, when (round sixty-one; visitor 16). A fixed rule over the dossier's string.
 */
export function detailSentence(t: string | null | undefined, fallback: string): string {
  let x = (t ?? '').trim() || fallback.trim();
  if (/^[a-z][\w-]* source\b/.test(x)) x = `the ${x}`;
  if (/(did not answer|refused the request)$/.test(x.replace(/\.$/, ''))) x = `${x.replace(/\.$/, '')} when this page was built`;
  const y = x.charAt(0).toUpperCase() + x.slice(1);
  return /[.!?]$/.test(y) ? y : `${y}.`;
}

/** Kew's life form as a title says it: its own words, lower case as Kew writes them; none past 30 characters. */
const lifeformOf = (h: HeadInput): string | null => {
  const t = h.kew?.lifeform?.trim();
  return t && t.length <= 30 ? t : null;
};
const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const fit = (lead: string, parts: Array<string | null | undefined>, max = 160): string => {
  const xs = parts.filter((x): x is string => !!x);
  const line = (k: number) => `${lead}${xs.slice(0, k).join('; ')}.`;
  let k = xs.length;
  while (k > 1 && line(k).length > max) k--;
  return line(k).length > max ? clip(line(k), max) : line(k);
};
/** The native range in Kew's words where it gives them, else the regions' names (WCVP either way). */
const rangeOf = (h: HeadInput): string | null => {
  const a = h.kew?.area?.trim();
  // A cultigen, or an artificial hybrid, is native nowhere (round 420): the line had read 'native to “as a cultigen from Peru”'.
  if (cultigenOf(a)) return a!.length <= 60 ? `Kew gives its area “${a}” (WCVP)` : null;
  if (a && a.length <= 60) return `native to “${a}” (WCVP, in Kew's words)`;
  const ns = h.nativeNames ?? [];
  if (!ns.length) return null;
  return `native to ${ns.join(', ')} (WCVP)`;
};

/**
 * Round 188 (the review hand-off's 73.7): a page with a habitat climate and no cold figures was described by one figure
 * ("… in habitat: 2,880 mm of rain a year (CHELSA)."). It is described from what it holds: the year's rain, the months
 * under 5 mm, the wettest and driest month, Kew's climate word and the native range, each with its source, quotes and
 * figures only (rule 3). At most 160 characters, parts left off the end.
 */
export function climateOnlyDescription(h: HeadInput, u: Units = METRIC): string | null {
  const m = h.climate.status === 'ok' && h.climate.months?.length === 12 ? h.climate.months : null;
  if (!m) return null;
  const yr = yearRain(m, h.climate.annualRain);
  const dry = m.filter((x) => x.precipMm < 5).length;
  const wet = m.reduce((b, x, i) => (x.precipMm > m[b].precipMm ? i : b), 0), dri = m.reduce((b, x, i) => (x.precipMm < m[b].precipMm ? i : b), 0);
  const rainPart = `${rainSay(yr.mm, u)} of rain ${yr.cells ? 'a year' : 'in the median year'}${dry ? `, ${dry} month${dry === 1 ? '' : 's'} under ${ruleRain(5, u)}` : ''}, wettest ${MONTH[wet]}, driest ${MONTH[dri]} (CHELSA${rainTail(isHigh(h.climate))})`;
  const kc = h.kew?.climate?.trim();
  return fit(`${h.name.scientific} in habitat: `, [rainPart, kc ? `Kew: “${kc}” (WCVP)` : null, rangeOf(h)]);
}

/**
 * Round 188 (the review hand-off's 73.3): a page with no habitat climate said "native range, with its source." of
 * pages that hold Kew's life form, climate and range words, older names and records. It now quotes them: "Tromotriche
 * ruschiana, Apocynaceae: “succulent subshrub”, “desert or dry shrubland” (WCVP, in Kew's words); native to “SW. Namibia
 * (Klinghardt Mts.)”; also called …; 2 wild spots in its range (GBIF)." A page holding none of these is described as before.
 */
export function noClimateDescription(h: HeadInput): string | null {
  const kw = [h.kew?.lifeform?.trim(), h.kew?.climate?.trim()].filter((x): x is string => !!x);
  const syn = (h.synonyms ?? []).slice(0, 2);
  const n = h.records ?? 0;
  // Kew's words and Kew's range in Kew's words are one source, said once: “succulent subshrub”, native to “SW. Namibia” (WCVP, in Kew's words).
  const KEW = " (WCVP, in Kew's words)";
  const rg = rangeOf(h);
  const kewPart = kw.length ? (rg?.endsWith(KEW) ? `${kw.map((x) => `“${x}”`).join(', ')}, ${rg}` : `${kw.map((x) => `“${x}”`).join(', ')}${KEW}`) : null;
  const facts = [kewPart, kewPart && rg?.endsWith(KEW) ? null : rg, syn.length ? `also called ${syn.join(', ')}` : null, n > 0 ? `${n.toLocaleString('en-US')} ${h.cultigen ? '' : 'wild '}spot${n === 1 ? '' : 's'} in its range (GBIF)` : null];
  if (!facts.some(Boolean)) return null;
  const c = h.climate.status;
  const state = c === 'pending' ? 'habitat climate pending' : c === 'refused' ? 'habitat climate not checked' : c === 'unchecked' ? 'habitat climate not asked' : null;
  // A check that did not happen is said before the older names and the records, so the length cut leaves those off first (rule 2).
  const [a, b, ...rest] = facts;
  return fit(`${h.name.scientific}${h.name.family ? `, ${h.name.family}` : ''}: `, [a, b, state, ...rest]);
}

/** The meta description, at most 155 characters, cut at a word by `clip`. */
export function speciesDescription(h: HeadInput, u: Units = METRIC): string {
  const c = h.climate;
  if (c.status === 'ok' && c.months?.length === 12) {
    const m = c.months;
    const yr = yearRain(m, c.annualRain); // the median of the cells' own years when the dossier has it (round sixty-three)
    const cold = m.reduce((b, x, i) => (x.tmin < m[b].tmin ? i : b), 0);
    const dl = m.map((x) => x.dli).filter((x): x is number => x != null);
    // The habitat, never "in the wild": the floor is one reanalysis cell at a typical spot, and a link preview unfurls this
    // line (round sixty-two; outside review A3). Each figure by its own name; whole parts are left off the end when the line
    // would pass 155 characters, so no figure is cut from its source.
    const night = c.extremes ? `cold floor ${temp(c.extremes.minP01, u, 1)}, 1 night in 100 at a typical spot (NASA POWER)` : `coldest month, mean nightly low ${temp(m[cold].tmin, u, 1)} (CHELSA)`;
    // The monthly medians added are the median year's total, and said so (round sixty-seven; triage-66 N11).
    const wet = yr.cells ? `${rain(yr.mm, u)} of rain a year (median across the range, CHELSA${rainTail(isHigh(c))})` : `${rain(yr.mm, u)} of rain in the median year (CHELSA)`;
    const light = dl.length ? `${Math.round(Math.min(...dl))}–${Math.round(Math.max(...dl))} DLI open-sky light (CHELSA)` : '';
    const n = c.records ?? 0;
    const parts = [night, wet, light, `from ${n.toLocaleString('en-US')} ${h.cultigen ? '' : 'wild '}spot${n === 1 ? '' : 's'}`].filter(Boolean);
    const line = (k: number) => `${h.name.scientific} habitat: ${parts.slice(0, k).join('; ')}.`;
    let k = parts.length;
    while (k > 1 && line(k).length > 155) k--;
    return clip(line(k), 155);
  }
  const has = [h.native ? 'native range' : '', h.photos ? 'photographs' : '', h.summary ? 'a quoted, credited Wikipedia summary' : ''].filter(Boolean);
  // `unchecked`: a page without a GBIF key, whose records were not asked (round seventy-nine; `$core/no-gbif`).
  const state = c.status === 'pending' ? 'habitat climate pending' : c.status === 'refused' ? 'habitat climate not checked' : c.status === 'unchecked' ? 'habitat climate not asked' : ''; // round eighty-five (S9): the glossary's two words
  const lead = `${h.name.scientific}${h.name.family ? `, ${h.name.family}` : ''}`;
  const body = has.length ? `${and(has)}, ${has.length === 1 ? 'with its source' : 'each with its source'}` : 'names and registers, each with its source';
  return clip(`${lead}: ${body}${state ? `; ${state}` : ''}.`, 155);
}

/** The photograph host's name, for a tile that carries only a thumbnail address: its source, when nothing more is known. */
export function photoSource(url: string | null | undefined): string | null {
  if (!url) return null;
  if (/^https:\/\/(?:inaturalist-open-data\.s3\.amazonaws\.com|static\.inaturalist\.org)\//.test(url)) return 'iNaturalist';
  if (/^https:\/\/upload\.wikimedia\.org\//.test(url)) return 'Wikimedia Commons';
  if (/^https:\/\/api\.gbif\.org\//.test(url)) return 'GBIF';
  if (/^https:\/\/img\.cultifolio\.com\/paper\//.test(url)) return 'a published paper';
  return null;
}

/** A licence named inside an author's line: "(CC BY)", "CC-BY-SA 4.0", "CC0", "public domain". */
const NAMED_LICENCE = /\b(?:cc[\s-]?0|cc[\s-]by(?:[\s-](?:sa|nc|nd))*|public domain)\b/gi;

/**
 * A photograph's credit, as the species page's gallery, compare and the hero word it: the author's line, its licence
 * named once. When the author's line names a licence other than the one the source tags it with, the credit says the
 * two disagree, rather than printing "(CC BY) · CC0" as if both held (round sixty-two; outside review A35).
 */
export function photoCredit(p: { attribution: string; licence?: LicenceTag | null }): string {
  const c = creditParts(p);
  return !c.lic || (c.named && !c.disagree) ? c.who : c.disagree ? `${c.who} · the source tags it ${c.lic}: the two licences disagree` : `${c.who} · ${c.lic}`;
}

/** The parts of a credit: the source's licence, the author's line, whether that line names a licence, and whether it names another. */
/**
 * The author's line with the licence words taken out, for a credit that names the licence beside it (round eighty-four;
 * W2, A13: the hero's credit read "CC BY · (c) Oleksandr Shynder, some rights reserved (CC BY)", the licence twice). Only
 * the words that say the licence go: "some rights reserved", "(CC BY)", ", CC BY-SA 4.0,"; the author, the "(c)" and
 * "via GBIF" stay. A line that is nothing but a licence is left whole.
 */
export function withoutLicence(who: string): string {
  const out = who
    .replace(/,?\s*(?:some|no|all) rights reserved/gi, '')
    .replace(/\s*\(\s*(?:cc[\s-]?0|cc[\s-]by(?:[\s-](?:sa|nc|nd))*(?:\s[\d.]+)?|public domain)\s*\)/gi, '')
    .replace(/,\s*(?:cc[\s-]?0|cc[\s-]by(?:[\s-](?:sa|nc|nd))*(?:\s[\d.]+)?|public domain)(?=\s*(?:[,;]|$))/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
  return out && out !== '(c)' ? out : who;
}

export function creditParts(p: { attribution: string; licence?: LicenceTag | null }): { lic: string; who: string; named: boolean; disagree: boolean; whoAlone: string } {
  const lic = p.licence ? licenceLabel(p.licence) : '';
  const who = shownAttribution(p); // "author not stated" where the line names no one (round eighty-two)
  // Spaces made hyphens before tagging: `licenceTag` reads "by-sa" and "by-nc", and "CC BY SA" with spaces was read as
  // CC BY, so an author's line agreeing with the source was said to disagree (round sixty-two; the words review's 4).
  const named = [...who.matchAll(NAMED_LICENCE)].map((x) => licenceTag(x[0].replace(/^cc[\s-]?0$/i, 'cc0').replace(/^(cc[\s-].*)$/i, (t) => t.replace(/[\s_]+/g, '-'))));
  // The author's line without its licence words, where the licence is said beside it and agrees (round eighty-four).
  const whoAlone = lic && named.length && !named.some((t) => t !== p.licence) ? withoutLicence(who) : who;
  return { lic, who, named: named.length > 0, disagree: !!lic && named.some((t) => t !== p.licence), whoAlone };
}

/**
 * A photograph's licence with its version and address, where its source states them (round 372; the reviewer's reply 82: the
 * licence asks for a link). Commons' line names the version ("CC BY-SA 3.0 de"). iNaturalist's line does not; its photograph's
 * page links the licence, read at 4.0 for CC BY-SA on 22 December 2026 (photograph 145086665, by the owner), and the records it
 * sends GBIF carry CC BY 4.0 and CC0 1.0. Null where no version is stated (GBIF's own photographs, a list of versions), never guessed.
 */
export function licenceLink(p: { src: string; attribution: string; licence?: LicenceTag | null }): { label: string; href: string } | null {
  if (creditParts(p).disagree) return null;
  if (p.src === 'inat') {
    if (p.licence === 'cc0') return { label: 'CC0', href: 'https://creativecommons.org/publicdomain/zero/1.0/' };
    return p.licence === 'by' || p.licence === 'by-sa' ? { label: `${licenceLabel(p.licence)} 4.0`, href: `https://creativecommons.org/licenses/${p.licence}/4.0/` } : null;
  }
  if (p.src === 'paper') { // the version the paper states (round 454)
    const v = /, CC BY (\d\.\d)(?=, from a paper by |; the paper names )/.exec(p.attribution)?.[1];
    if (p.licence === 'cc0') return { label: 'CC0', href: 'https://creativecommons.org/publicdomain/zero/1.0/' };
    return v ? { label: `CC BY ${v}`, href: `https://creativecommons.org/licenses/by/${v}/` } : null;
  }
  if (p.src !== 'commons' || (p.licence !== 'by' && p.licence !== 'by-sa')) return null;
  const m = /\bCC BY(-SA)? (\d\.\d)(?: ([a-z]{2}))?(?=,? via |$)/.exec(p.attribution.trim());
  if (!m || (p.licence === 'by-sa') !== !!m[1]) return null;
  return { label: `${licenceLabel(p.licence)} ${m[2]}${m[3] ? ` ${m[3]}` : ''}`, href: `https://creativecommons.org/licenses/${p.licence}/${m[2]}/${m[3] ? `${m[3]}/` : ''}` };
}

/**
 * A credit's words for a photograph whose source names no author (round eighty-two; the independent reviews' 26 and 1):
 * "author not stated", never the licence alone. iNaturalist's CC0 line is "no rights reserved", with no name; a line
 * that is only a licence, or starts with its comma, names no one either. The fill gives iNaturalist's CC0 photographs
 * their observer (`cc0Credit`); a Commons or GBIF file with no author keeps these words.
 */
export const AUTHOR_NOT_STATED = 'author not stated';
const LICENCE_ONLY = /^(?:cc[\s-]?0|public domain|pd|cc[\s-]by(?:[\s-]sa)?(?:\s[\d.]+)?)$/i;
export function shownAttribution(p: { attribution: string }): string {
  const a = p.attribution.trim();
  if (!a || LICENCE_ONLY.test(a)) return `${AUTHOR_NOT_STATED}${a ? `, ${a}` : ''}`;
  if (/^(?:\(c\)\s*)?,?\s*no rights reserved(?:\s*\((?:cc0)\))?$/i.test(a)) return `${AUTHOR_NOT_STATED}, no rights reserved`;
  if (/^,/.test(a)) return `${AUTHOR_NOT_STATED}${a}`;
  return a;
}

/** A credit that names a paper and no photographer (round 454): never after "Photo:", which would call its authors that. */
const NO_ONE_NAMED = /^From a paper by /;

/** A lead photograph's text for a screen reader: whose it is, read on from "photograph" (round 456, the reviewer's: "photograph From a paper by …"). */
export function photoAlt(p: { attribution: string }): string {
  const a = shownAttribution(p);
  return `photograph ${NO_ONE_NAMED.test(a) ? `f${a.slice(1)}` : a}`;
}

/** A tile's credit line: the author and licence where the tile has them, else the source it came from, else nothing. */
export function tileCredit(t: { credit?: string | null; thumb?: string | null }): string | null {
  // The index's credit, licence first (`tileCreditOf`; round sixty-three). One that is a licence alone, as an index built
  // before round eighty-two wrote for iNaturalist's CC0 line, says that no author is stated (round eighty-two).
  if (t.credit && NO_ONE_NAMED.test(t.credit)) return t.credit; // the authors of a paper, not of the photograph (round 454)
  if (t.credit?.trim()) return `Photo: ${t.credit.trim()}${t.credit.includes(',') ? '' : `, ${AUTHOR_NOT_STATED}`}`;
  const s = photoSource(t.thumb);
  return s ? `Photo: ${s}` : null;
}

/** An author's name in a tile's credit is cut past this many characters, at a word, so the index stays small. */
export const TILE_AUTHOR_MAX = 40;
/** The source's own words around the author in a credit line, which a tile has no room for: the species page keeps them. */
const INAT_LINE = /^(?:\(c\)|©)?\s*(.+?),\s*(?:some|no) rights reserved(?:\s*\(([^)]*)\))?$/i;
const VIA_LINE = /^(.+?),\s*([^,]+?),\s*(?:iNaturalist via GBIF|via GBIF|via Wikimedia Commons)$/;

/**
 * A licence as a credit line words it, tagged: spaces made hyphens as `creditParts` does, and Commons' "Public domain"
 * and "PD-…" as public domain, never CC0, which the tile and the hero once called them (round sixty-nine; triage-68 K3).
 */
const lineTag = (t: string) => licenceTag(t.trim().replace(/^(?:Public domain|PD\b.*)$/i, 'public domain').replace(/^(cc[\s-].*)$/i, (x) => x.replace(/[\s_]+/g, '-')));

/**
 * The credit a tile gives the index's thumbnail, as the index carries it: the licence, then the author, in the species
 * page's words for that photograph (`creditParts`) with the source's own wording around the author left off ("(c) …,
 * some rights reserved (CC BY)" is "CC BY, …"). Licence first, as the species page's hero gives it, because a tile's one
 * line is cut at its end on a phone and the licence must survive the cut. Null, so the tile names the source instead,
 * when the line cannot be said short and true: no licence, an author's line naming another licence than the source's,
 * or a line in no form the build writes (round sixty-three; REVIEW-TRIAGE-61's deferred list).
 */
export function tileCreditOf(p: { attribution: string; licence?: LicenceTag | null } | null | undefined): string | null {
  if (!p) return null;
  const c = creditParts(p);
  if (!c.lic || c.disagree || c.lic === 'restricted' || c.lic === 'licence not stated') return null;
  // A Commons line is split where its licence reads strictly, since a version list ("CC BY-SA 2.5,2.0,1.0") holds commas (round sixty-nine).
  // iNaturalist's CC0 line names no one ("no rights reserved"): the licence alone is the credit, as the species page gives
  // it (round seventy-one; S-F6: 807 tiles, Geissorhiza aspera's on the front page, said "Photo: iNaturalist").
  // Since round eighty-two the tile says so: "CC0, author not stated", never the licence alone (the reviews' 26 and 1).
  if (p.licence === 'cc0' && /^no rights reserved$/i.test(p.attribution.trim())) return `${c.lic}, ${AUTHOR_NOT_STATED}`;
  // A paper's picture (round 454): the photographer, or the paper where it names none.
  const pp = /^(?:From a paper by (.+?) \(.*\), CC[^;]*; the paper names no photographer|(.+?), CC[^,]*, from a paper by .+)$/.exec(p.attribution.trim());
  if (pp) return pp[1] ? `From a paper by ${pp[1]}, ${c.lic}` : `${c.lic}, ${pp[2]}`;
  const raw = p.attribution.trim(); // the source's own line, not the page's "author not stated" words (round eighty-two)
  const cm = splitCommonsCredit(raw);
  const m = cm ? [raw, cm.author, cm.short] : INAT_LINE.exec(raw) ?? VIA_LINE.exec(raw);
  // The licence the line names must be the source's own; "author not stated" is said as that, under CC0 or public domain only (the build drops it otherwise).
  if (!m || (m[2] && lineTag(m[2]) !== p.licence)) return null;
  let who = m[1].trim();
  if (!who) return null;
  if (who.length > TILE_AUTHOR_MAX) who = `${who.slice(0, TILE_AUTHOR_MAX).replace(/[\s,;]+\S*$/, '')}…`;
  return `${c.lic}, ${who}`;
}

/**
 * The header's group, said as the archetype table's listing it is (round seventy-one; S-F7): "· cactus or succulent"
 * under Euphorbia peplus, a weedy annual, and Pseudobombax calcicola, which Kew calls a tree, read as what the plant is.
 * The tier says how it was listed: by name, by its genus or by its family; or that the group is Kew's words' own (round 416).
 */
export function groupLine(arch: { arch: { lab: string }; tier: 'species' | 'genus' | 'family' | 'kew' }): string {
  if (arch.tier === 'kew') return `${aLabel(arch.arch.lab)}, by Kew's description`;
  return `listed ${arch.tier === 'species' ? 'by name' : `by its ${arch.tier}`} as ${aLabel(arch.arch.lab)}`;
}

/**
 * The evidence line when no georeferenced record lies inside the stated range (round seventy-one; S-F4): with records
 * outside it, the count and that the range and the records disagree. Ixora coccinea's 1,749 records and Ceropegia
 * penduliflora's 49 read "No georeferenced records inside the stated native range." and nothing more.
 */
export function noneInRange(outside: number | null | undefined): { tone: 'warn' | 'muted'; text: string } {
  return outside
    ? { tone: 'warn', text: `No georeferenced record lies inside the stated native range, and ${outside === 1 ? 'the one georeferenced record read lies' : `all ${outside} georeferenced records read lie`} outside it: the range and the records disagree. They are not used, and no map marker or climate is derived from them.` }
    : { tone: 'muted', text: 'No georeferenced records inside the stated native range.' };
}

/**
 * Why the name's author is not GBIF's, for a species on a homonym key (round seventy-one; agent B's need, S-B2): the
 * record of the backbone row says the name is cited as Kew accepts it, and the page says so under the name. Null otherwise.
 */
export function kewCitedNote(upstream: Record<string, { detail?: string } | undefined>, name?: { scientific: string; authorship?: string; cited?: { gbif: string; kew: string } }): string | null {
  // The structured field first (round seventy-two, A; F13): the backbone's citation, and Kew's, which the page shows.
  if (name?.cited) return `GBIF's backbone cites this name as ${name.scientific}${name.cited.gbif.trim() ? ` ${name.cited.gbif.trim()}` : ', with no author'}; the page cites it as Kew's World Checklist cites the entry it links.`;
  // A dossier built before: its record's sentence.
  const d = upstream['gbif.species']?.detail?.trim();
  if (!d || !/is cited as Kew (?:accepts|cites) it/.test(d)) return null;
  return /[.!?]$/.test(d) ? d : `${d}.`;
}
