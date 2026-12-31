/**
 * A guide's card in words (round 140, used by the desk now and by the species page in round 141; GROWERS round 36):
 * the title put together by rule, never typed (the species, how long and where); the grower's words cut at a sentence end
 * near 280 characters. Nothing here says what the plant needs (rule 3); a card shows only what its guide holds (rule 2).
 * Temperatures in the reader's unit.
 *
 * Round 458 (reports and guides made one thing): under the title who, how many plants, the hemisphere and whether it is from
 * their log or from memory; then how it has gone, in their words; then labelled rows in one order (`guideRows`), each with
 * the grower's words and what they put in from their log, an empty one left out; what belongs to no row is `aboutFacts`.
 */
import type { Report } from './report';
import { CAUSES, SETTINGS, WATERS, SUNS, type Cause } from './report-terms';
import { MEASURES } from '$lib/db/types';
import { MON as MONTH, runs } from '$core/runs';
import { genusOf } from '$core/names';
import { heldMonths } from './held';

const SETTING_SHORT: Record<string, string> = { outdoors: 'outdoors', greenhouse: 'greenhouse', coldframe: 'cold frame', windowsill: 'windowsill', lights: 'under lights', indoors: 'indoors', seasons: 'indoors in winter, outside in summer' };
const RAISED_SHORT: Record<string, string> = { seed: 'from seed', spore: 'from spores', cutting: 'from a cutting', offset: 'from an offset', division: 'from a division', graft: 'grafted', bought: 'bought' };
const STEP: Record<string, string> = { all: 'all mineral', most: 'mostly mineral', half: 'half mineral', some: 'some mineral', none: 'no mineral' };
export const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** The UTC day of an instant the server stamped (a post's, a change's): the day as the server's log says it. */
export const utcDay = (iso: string): string => new Date(iso).toISOString().slice(0, 10);

export const settingWords = (s: string) => SETTING_SHORT[s] ?? s;
export const raisedWords = (r: string) => RAISED_SHORT[r] ?? r;
export const stepWords = (s: string) => STEP[s] ?? s;

/** A length of time as said on a card: "2 months", "11 months", "1 year", "11 years". */
export function ageWords(months: number): string {
  if (months < 12) return `${months} month${months === 1 ? '' : 's'}`;
  const y = Math.floor(months / 12);
  return `${y} year${y === 1 ? '' : 's'}`;
}

/** Round 406: `since` said as what it is: a plant's month of acquisition, a batch's of sowing or starting; "since" where an older report from memory was asked no more than that. */
const began = (r: Report) => (r.subject === 'plant' ? (r.basis === 'memory' && r.format < 4 ? 'since' : 'acquired') : r.raised === 'seed' || r.raised === 'spore' ? 'sown' : 'started');
export const sinceWords = (r: Report): string | null => (r.since ? `${began(r)} ${mon(r.since)}` : null);

/**
 * Where it grows and for how long: "9 years on a windowsill". The two are joined only where the grower said how long it has
 * grown there (round 406); else the setting alone: until then "windowsill, eleven years" gave a windowsill the years the
 * plant had been held. Round 458: how it was raised and when it was got stand among the facts, not in the title.
 */
export function cardTitle(r: Report): { name: string; rest: string } {
  const place = SETTINGS.find((s) => s.k === r.setting)?.label ?? r.setting;
  return { name: r.species.name, rest: `${r.stoodMonths ? `${ageWords(r.stoodMonths)} ` : ''}${place}`.trim() }; // a guide being written may not say where yet
}
/** Round 458: how many plants it speaks of, as its grower says, or a batch's that are alive. */
export const plantsWords = (r: Report): string | null => { const n = r.plants ?? r.count?.alive; return n == null ? null : `${n.toLocaleString('en-GB')} plant${n === 1 ? '' : 's'}`; };

/**
 * The grower's own account, which stands above the rows in quotation marks: "How has it gone?" (round 458), under no
 * heading. A report of formats 4 and 5 was asked another question, and its words stand under it.
 */
export function wordParts(r: Report): Array<{ ask: string | null; text: string }> {
  const lost = r.kind === 'loss';
  if (!r.words) return [];
  return [{ ask: r.format >= 6 || r.format < 4 ? null : r.asked === 'how' ? `How they ${lost ? 'grew' : 'grow'} it, and what happened` : `What they ${lost ? 'did' : 'do'} that the habitat's figures would not suggest`, text: r.words }];
}
/** What a row, a shared link and the front page's card open with: how it has gone; else the first box they wrote in. An older report of a loss opens with what went wrong. */
export const leadWords = (r: Report): string | undefined => (r.kind === 'loss' && r.format < 6 ? r.wrong ?? r.words : r.words ?? r.wrong) ?? r.tips ?? r.lightWords ?? r.waterWords ?? r.winterWords;

/** Round 162: a live guide's sharing title, its title put together by rule. */
export const shareTitle = (r: Report) => { const t = cardTitle(r); return t.rest ? `${t.name}, ${t.rest}` : t.name; };
/** Round 162: its sharing description, the grower's own words cut at a sentence's end near 160 characters, and their credit; the title's words where there are none. */
export function shareWords(r: Report, name: string): string {
  const w = leadWords(r)?.replace(/\s+/g, ' ').trim() ?? '';
  let cut = w;
  if (w.length > 170) {
    const ends = [...w.slice(0, 200).matchAll(/[.!?](?=\s|$)/g)].map((m) => m.index! + 1).filter((i) => i >= 60);
    const best = ends.filter((i) => i <= 170).pop() ?? ends[0];
    cut = best ? w.slice(0, best) : `${w.slice(0, 157).replace(/\s+\S*$/, '')}…`;
  }
  return `${cut || shareTitle(r) + '.'} © ${name}, CC BY 4.0.`;
}
/**
 * How it is, as of the day written, so a card never claims today (round 406). Round 458: a plant that died is said so with how
 * long it lived with them, where the guide says; one they no longer have is neither alive nor lost.
 */
export function stateChip(r: Report): string {
  const it = r.subject === 'batch' ? 'They' : 'It';
  if (r.status.state === 'gone') return r.subject === 'batch' ? 'They no longer have them' : 'They no longer have it';
  if (r.status.state !== 'lost') return 'Alive when written';
  if (r.count?.lost != null && r.count.of != null) return `${r.count.lost} of ${r.count.of} died`;
  const m = heldMonths(r);
  return m == null ? `${it} died` : m ? `${it} died after ${ageWords(m)}` : `${it} died within a month`;
}
/** Round 406: how long the plant was held, or the batch since its start, in its own words among the facts. */
export function heldWords(r: Report): string | null {
  const m = r.status.ageMonths, lost = r.status.state === 'lost';
  if (m == null) return null;
  const age = m ? ageWords(m) : 'under a month';
  return r.subject === 'plant' ? (lost ? `lost after ${age}` : r.status.state === 'gone' ? `held ${age}` : `held ${age} when written`) : `${lost ? 'lost ' : ''}${age} after it was ${began(r)}`;
}
/** Round 458: whose figures a row's are, the one spelling of it (the reviewer's to change): a row filled from the log ends with it. */
export const FROM_LOG = 'from their log';
export const basisChip = (r: Report) => (r.basis === 'record' ? cap(FROM_LOG) : 'From memory');
/**
 * Round 161 (the look hand-off's 55 e), round 173 (64.3): what the log holds, or null. No years: the years a grower has held
 * a plant are their acquisition date as entered (the title says them), not years of record. Round 411: what it holds first,
 * then its span, "1,204 waterings · 3 repots · 9 photographs · log from Apr 2019 to Dec 2026"; with none of the three,
 * how many dated lines. A span alone sounded richer than two lines years apart are.
 */
export function evidenceLine(r: Report, but: { waterings?: boolean } = {}): string | null {
  if (r.basis !== 'record' || !r.evidence) return null;
  const n = (x: number, one: string, many: string) => `${x.toLocaleString('en-GB')} ${x === 1 ? one : many}`;
  const mon = (m: string) => `${MON[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`;
  const e = r.evidence;
  const span = e.lines === 0 ? 'no log yet' : e.first && e.last ? (e.first === e.last ? `log of ${mon(e.first)}` : `log from ${mon(e.first)} to ${mon(e.last)}`) : null;
  const parts = [e.waterings && !but.waterings ? n(e.waterings, 'watering', 'waterings') : null, e.repots ? n(e.repots, 'repot', 'repots') : null, e.photos ? n(e.photos, 'photograph', 'photographs') : null].filter((x): x is string => !!x);
  if (!parts.length && but.waterings) return null;
  if (!parts.length && e.lines) parts.push(n(e.lines, 'dated line', 'dated lines'));
  if (span) parts.push(span);
  return parts.length ? parts.join(' · ') : null;
}
const mon = (m: string) => `${MON[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const monthsWords = (ms: readonly number[]) => ms.map((m) => MON[m - 1]).join(' ');

/** Round 187 (65.1): a batch's germination, "23 of 40 up · first at day 14, last at day 25 · soaked · no bottom heat · covered".
 *  Round 442: a box left unticked is not a grower saying "not covered" (rule 2), and the forms ask only for the tick: a report that holds `covered: false` says nothing of it. */
export function germinationWords(r: Report): string | null {
  const g = r.germination;
  if (!g) return null;
  const parts = [
    g.up != null && g.sown != null ? `${g.up} of ${g.sown} up` : g.up != null ? `${g.up} up` : g.sown != null ? `${g.sown} sown` : '',
    g.firstDay != null && g.lastDay != null && g.lastDay !== g.firstDay ? `first at day ${g.firstDay}, last at day ${g.lastDay}` : g.firstDay != null ? `first at day ${g.firstDay}` : '',
    g.treatment ?? '',
    g.bottomHeat == null ? '' : g.bottomHeat ? 'bottom heat' : 'no bottom heat',
    g.covered ? 'covered' : ''
  ].filter(Boolean);
  return parts.length ? parts.join(' · ') : null;
}

/**
 * Round 431 (an outside review): the months a report's log covers, in the order they came, with the waterings of each. A log begun
 * in December said "Jan 0, Feb 0" of months nobody had logged (rule 2). The log's first and last months where the report
 * gives them, else the first and last watering's. A log that reaches every month of the year reads January first.
 */
export function wateringMonths(r: Report): Array<{ m: number; n: number }> {
  const w = r.waterings;
  if (!w) return [];
  const no = (x: string) => Number(x.slice(0, 4)) * 12 + Number(x.slice(5, 7)) - 1;
  const from = Math.min(no(r.evidence?.first ?? w.from), no(w.from)), to = Math.max(no(r.evidence?.last ?? w.to), no(w.to));
  const ms = Array.from({ length: Math.min(12, to - from + 1) }, (_, i) => (from + i) % 12);
  w.byMonth.forEach((n, m) => { if (n && !ms.includes(m)) ms.push(m); });
  if (ms.length === 12) ms.sort((a, b) => a - b);
  return ms.map((m) => ({ m, n: w.byMonth[m] }));
}
const inAll = (r: Report) => r.waterings!.byMonth.reduce((a, b) => a + b, 0);
const FEW = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
/** One month logged: said, and not drawn: "One watering recorded in December 2026". */
export const wateringsOneMonth = (r: Report): string => { const n = inAll(r), m = r.waterings!.to; return `${FEW[n] ?? n.toLocaleString('en-GB')} watering${n === 1 ? '' : 's'} recorded in ${MONTH[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`; };
/**
 * Round 436 (an outside review): the record's line as it stands beside the waterings. Where they are one month's they are said in
 * their own sentence, so the line leaves them to it, and is not drawn with nothing else to say: a report's first line read
 * "1 watering · log of Dec 2026" over "1 watering, in the log of Dec 2026".
 */
export const evidenceBeside = (r: Report): string | null => evidenceLine(r, { waterings: !!r.waterings && r.evidence?.waterings === inAll(r) && wateringMonths(r).length === 1 });
/** The span the counts cover; `none`, said after them, where months are left: a log whose own span the grower left out may reach further. */
export function wateringsSpan(r: Report): { span: string; none: string } {
  const w = r.waterings!, e = r.evidence, part = wateringMonths(r).length < 12;
  const of = (a: string, b: string) => (a === b ? mon(a) : `${mon(a)} to ${mon(b)}`);
  if (part && e?.first && e.last) return { span: `in a log from ${of(e.first, e.last)}`, none: '; no log for the other months' };
  return { span: of(w.from, w.to), none: part ? '; no log shown for the other months' : '' };
}
/** Round 187 (65.8): the waterings by month in words, for the bars' label and the copied text: "waterings by month, Apr 2022 to Dec 2026: Jan 0, Feb 0, Mar 1, …". */
export function wateringsWords(r: Report): string | null {
  if (!r.waterings) return null;
  const ms = wateringMonths(r), { span, none } = wateringsSpan(r);
  return ms.length === 1 ? wateringsOneMonth(r) : `waterings by month, ${span}: ${ms.map((x) => `${MON[x.m]} ${x.n}`).join(', ')}${none}`;
}

/** Round 187 (65.10): one measure then and now, "diameter 12 mm (Mar 2023) to 48 mm (Oct 2026)". */
export function sizeWords(r: Report): string | null {
  const z = r.size;
  if (!z) return null;
  const m = MEASURES.find((x) => x.k === z.metric);
  const v = (n: number) => `${n.toLocaleString('en-GB')}${m?.unit ? ` ${m.unit}` : ''}`;
  return `${(m?.label ?? z.metric).toLowerCase()} ${v(z.first)} (${mon(z.firstOn)}) to ${v(z.last)} (${mon(z.lastOn)})`;
}

/** Round 424: a grower's temperature as they gave it: "6 °C", not "6.0 °C", which claims a tenth nobody read; "5.5 °C" as it is. */
export const plainDegrees = (temp: (c: number) => string) => (c: number): string => temp(c).replace(/\.0(?=\D|$)/, '');

/** Round 458: a log's waterings in one line, "11 waterings, all between April and September": the form's offer and the card's row. */
export function wateringsSaid(byMonth: readonly number[]): string {
  const wet = byMonth.flatMap((n, i) => (n ? [i + 1] : [])), all = byMonth.reduce((a, b) => a + b, 0), when = runs(wet);
  const span = wet.length === 1 ? `, ${all === 1 ? '' : 'all '}in ${when}` : wet.length < 12 && !/,| and /.test(when) ? `, all between ${when.replace(' to ', ' and ')}` : '';
  return `${all.toLocaleString('en-GB')} watering${all === 1 ? '' : 's'}${span}`;
}
const times = (n: number) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);
/**
 * The months kept dry. Round 458: where the log on the same card holds a watering in one of them, both are said: "kept dry
 * December to February" stood over a December watering.
 */
export function dryWords(r: Report): string | null {
  const dry = r.dryMonths ?? r.watered?.dryMonths;
  if (!dry?.length) return null;
  const wet = dry.filter((m) => (r.waterings?.byMonth[m - 1] ?? 0) > 0);
  if (!wet.length) return `kept dry ${runs([...dry])}`;
  return `usually kept dry ${runs([...dry])}; watered ${times(wet.reduce((n, m) => n + r.waterings!.byMonth[m - 1], 0))} in ${runs(wet)}`;
}

/**
 * Its first flower and the months it flowered. Round 458: by its age only where the day it was sown is known; else from the
 * day the grower got it, said so: a plant bought in bud "first flowered at 5 months".
 */
export function flowerFacts(r: Report): string[] {
  const f = r.flowered;
  if (!f) return [];
  const got = r.subject === 'batch' ? 'they were started' : 'they got it';
  const first = f.ageMonths != null ? `first flowered at ${ageWords(f.ageMonths)}` : f.gotMonths != null ? `first flowered ${f.gotMonths ? ageWords(f.gotMonths) : 'within a month'} after ${got}` : f.months?.length ? null : 'has flowered';
  return [first, f.months?.length ? `flowered in ${monthsWords(f.months)}${f.years ? `, in ${f.years} year${f.years === 1 ? '' : 's'}` : ''}` : null].filter((x): x is string => !!x);
}

/** What of a guide belongs to no row, each only where held: which plant it is, how it was raised, when it was got, how long held. */
export function aboutFacts(r: Report): string[] {
  const out: string[] = [];
  if (r.form?.cultivar) out.push(`'${r.form.cultivar.replace(/^'|'$/g, '')}'`);
  if (r.form?.field) out.push(`field number ${r.form.field}`);
  if (r.raised) out.push(raisedWords(r.raised));
  // Round 411: from memory, a month the plant's own entry gave is said as the entry's.
  if (r.since) out.push(`${sinceWords(r)}${r.entry ? ', by their own log' : ''}`);
  const held = r.status.state === 'lost' ? null : heldWords(r); // of a plant that died the state says it
  if (held) out.push(held);
  // The years in the place are never worked out from a record, so beside "from their log" the card says whose they are.
  if (r.stoodMonths && r.basis === 'record') out.push(`how long ${r.subject === 'plant' ? 'it' : 'they'} ${r.setting === 'seasons' ? `${r.subject === 'plant' ? 'was' : 'were'} grown so` : 'stood there'}: their own answer`);
  const germ = germinationWords(r);
  if (germ) out.push(germ);
  const size = sizeWords(r);
  if (size) out.push(size);
  if (r.status.lostMonth) out.push(`lost in ${mon(r.status.lostMonth)}`);
  return out;
}

export interface GuideRow { k: 'light' | 'water' | 'winter' | 'mix' | 'feeding' | 'flowering' | 'wrong' | 'tips'; label: string; /** The grower's words. */ text: string | null; /** What they chose on the form. */ facts: string[]; /** What they put in from their log: the site's sentence about it, never set as their words. */ log: string[] }
/** Round 458: a guide's labelled rows, always in this order, an empty one left out. */
export function guideRows(r: Report, asGiven: (c: number) => string): GuideRow[] {
  const temp = plainDegrees(asGiven), some = (xs: Array<string | null | undefined | false>) => xs.filter((x): x is string => !!x);
  const sun = r.sun ? `${r.sun.kind === 'shade' && r.sun.pct != null ? `under ${r.sun.pct}% shade cloth` : SUNS.find((s) => s.k === r.sun!.kind)?.label ?? r.sun.kind}${r.setting === 'seasons' ? ' in summer' : ''}` : null;
  const c = r.cold?.cameThrough, cause = causeWords(r), why = r.medium?.why;
  // What came of the log, as the form puts it in; from memory the same field is the grower's own choice.
  const own = r.basis === 'memory' && !r.entry, split = (xs: string[]) => (own ? { facts: xs, log: [] as string[] } : { facts: [] as string[], log: xs });
  const mine = (chosen: string[], held: string[]) => { const s = split(held); return { facts: [...chosen, ...s.facts], log: s.log }; };
  const rows: GuideRow[] = [
    { k: 'light', label: 'Light', text: r.lightWords ?? null, ...mine(some([sun]), some([r.light?.hours != null && `${r.light.hours}\u00a0h of light a day`, r.light?.ppfd != null && `${r.light.ppfd}\u00a0µmol/m²/s at the plant`])) },
    // A report of format 1 or 2 keeps its figure, its basis said in full (65.8: "(middle of 3)" said nothing).
    { k: 'water', label: 'Water', text: r.waterWords ?? null, ...mine(some([r.water && (WATERS.find((w) => w.k === r.water)?.label ?? r.water)]), some([r.waterings && wateringsSaid(r.waterings.byMonth), r.watered && `watered every ${r.watered.medianDays} days, the middle of the last ${r.watered.gaps} gaps when written`, dryWords(r)])) },
    // Round 189 (65.4): from memory the floor is the grower's winter minimum, as they say it; from the record, the space's.
    { k: 'winter', label: 'Winter', text: r.winterWords ?? null, ...mine([], some([r.cold?.floorC != null && (r.basis === 'memory' && !r.entry ? `winters down to ${temp(r.cold.floorC)}` : `the space no colder than ${temp(r.cold.floorC)}`), c && `came through ${temp(c.lowC)}${c.roots ? `, roots ${c.roots}` : ''}${c.outcome ? `, ${c.outcome === 'diedback' ? 'died back' : c.outcome}` : ''}${c.cover ? `, covered by: ${c.cover}` : ''}`])) },
    { k: 'mix', label: 'Mix and pot', text: why ? `Why this mix: ${why}` : null, facts: some([mediumWords(r), r.mounted && 'mounted or no medium']), log: [] },
    { k: 'feeding', label: 'Feeding', text: null, ...mine([], some([r.fed && `fed ${times(r.fed.lastYear)} in the year before`])) },
    { k: 'flowering', label: 'Flowering', text: null, ...mine([], flowerFacts(r)) },
    { k: 'wrong', label: 'What went wrong', text: r.wrong ?? null, facts: some([cause && `what they think killed ${r.subject === 'batch' ? 'them' : 'it'}: ${cause}`]), log: [] },
    { k: 'tips', label: 'Tips', text: r.tips ?? null, facts: [], log: [] }
  ];
  return rows.filter((x) => x.text || x.facts.length || x.log.length);
}
/** A row's facts as one line, its first letter a capital. */
export const factsSaid = (facts: readonly string[]): string => cap(facts.join(' · '));
/** What of a row came from the log, as one line that says so. */
export const logSaid = (log: readonly string[]): string => `${factsSaid(log)} · ${FROM_LOG}`;
/** The grower's words in quotation marks; words they already put in them are left as they are. */
export const quoted = (s: string): string => (/^[“"]/.test(s.trim()) ? s.trim() : `“${s.trim()}”`);

export function mediumWords(r: Report): string | null {
  const m = r.medium;
  if (!m) return null;
  return [`${stepWords(m.step)}${m.pct != null ? ` (${m.pct}%)` : ''}`, [...(m.parts ?? []), ...(m.other ? [m.other] : [])].join(', '), m.pot ? `pot ${m.pot}` : ''].filter(Boolean).join(' · ');
}

export const causeWords = (r: Report): string | null => (r.cause ? (typeof r.cause === 'string' ? CAUSES.find((c) => c.k === r.cause)?.label ?? r.cause : r.cause.other) : null);

/**
 * Round 436 (an outside review): what a plant was lost to, to follow "it died after 2 years" on a short line: "it died after
 * 2 years, of cold". Nothing where the report gives no cause, or its grower was not sure.
 */
const LOST_TO: Partial<Record<Cause, string>> = { rot: ', of rot', pests: ', of pests', cold: ', of cold', heat: ', of heat', scorch: ', of sun scorch', dry: ', too dry', rooted: ', never rooted' };
export const lostTo = (r: Report): string => (!r.cause ? '' : typeof r.cause === 'string' ? LOST_TO[r.cause] ?? '' : `: “${r.cause.other}”`);

/** The grower's words cut at a sentence end near `near` characters; one long sentence is cut at a word, with an ellipsis. */
export function cutWords(text: string, near = 280): { text: string; cut: boolean } {
  const t = text.trim();
  if (t.length <= near + 40) return { text: t, cut: false };
  const ends = [...t.matchAll(/[.!?](?=\s|$)/g)].map((m) => m.index! + 1);
  const best = ends.filter((e) => e >= near * 0.5 && e <= near + 40).pop();
  if (best) return { text: t.slice(0, best), cut: true };
  const sp = t.lastIndexOf(' ', near);
  return { text: `${t.slice(0, sp > near * 0.5 ? sp : near).replace(/[,;:\s]+$/, '')}…`, cut: true };
}

/**
 * Round 191 (the review hand-off's 65.28, decision 9): a guide as plain text, so a grower can answer a forum's question
 * by pasting it: its title, its basis, their words in full, every row the card shows, the credit and licence (rule 4) and
 * the guide's address. The facts are the card's, in its order; nothing is added that the card does not say.
 */
export function reportText(r: Report, o: { name: string; posted: string; updated?: string | null; url: string; temp: (c: number) => string }): string {
  const lines = [
    shareTitle(r),
    [`Guide`, basisChip(r).toLowerCase(), stateChip(r).toLowerCase(), plantsWords(r), `${r.hemisphere}ern hemisphere${r.climate?.usda ? `, their zone ${r.climate.usda}` : ''}${r.climate?.koppen ? `, their climate ${r.climate.koppen} (Köppen)` : ''}`].filter(Boolean).join(' · ')
  ];
  if (r.genusToo) lines.push(genusWords(r));
  const facts = [...aboutFacts(r), wateringsWords(r), evidenceBeside(r)].filter(Boolean);
  if (facts.length) lines.push(facts.join(' · '));
  for (const p of wordParts(r)) lines.push('', ...(p.ask ? [`${p.ask}:`] : []), p.text.trim());
  const rows = guideRows(r, o.temp);
  if (rows.length) lines.push('', ...rows.map((x) => `${x.label}: ${[x.text?.trim(), x.facts.length ? factsSaid(x.facts) : '', x.log.length ? logSaid(x.log) : ''].filter(Boolean).join('\n')}`));
  lines.push('', `© ${o.name}, CC BY 4.0 · posted ${utcDay(o.posted)}${o.updated ? `, updated ${utcDay(o.updated)}` : ''} · Cultifolio`, o.url);
  return lines.join('\n');
}
/** Round 458: the tick "I grow the other species of the genus the same way", said on the guide. */
export const genusWords = (r: Report): string => `Written about ${r.species.name}; they say they grow the other species of ${genusOf(r.species.name)} the same way.`;
