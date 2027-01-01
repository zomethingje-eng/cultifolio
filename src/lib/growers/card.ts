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

/** The reviewer's reply 155: of several plants some died, which is no loss of the plant and is said in the heading: "2 of 5 plants died". */
const someDied = (r: Report): string | null => (r.status.state === 'alive' && r.count?.lost && r.count.of ? `${r.count.lost.toLocaleString('en-GB')} of ${r.count.of.toLocaleString('en-GB')} plants died` : null);
/**
 * Where it grows and for how long: "9 years on a windowsill". The two are joined only where the grower said how long it has
 * grown there (round 406); else the setting alone: until then "windowsill, eleven years" gave a windowsill the years the
 * plant had been held. Round 458: how it was raised and when it was got stand among the facts, not in the title.
 */
export function cardTitle(r: Report): { name: string; rest: string } {
  const place = SETTINGS.find((s) => s.k === r.setting)?.label ?? r.setting, there = r.stoodMonths ? ageWords(r.stoodMonths) : '';
  if (r.status.state !== 'lost') return { name: r.species.name, rest: [`${there ? `${there} ` : ''}${place}`.trim(), someDied(r)].filter(Boolean).join(', ') }; // a guide being written may not say where yet
  // Round 458 (the reviewer's reply 153): a loss is seen first, in the heading: "died after 2 years on a windowsill". Where the time
  // held and the time in the place differ, or only one is known, the two are said apart, as above.
  const m = heldMonths(r), many = r.count?.lost != null && r.count.of != null ? `${r.count.lost} of ${r.count.of} ` : '';
  const died = `${many}died${m == null ? '' : m ? ` after ${ageWords(m)}` : ' within a month'}`;
  return { name: r.species.name, rest: !place ? died : there && m != null && ageWords(m) === there ? `${died} ${place}` : `${died}, ${there ? `${there} ` : ''}${place}` };
}
/**
 * Round 458 (the reviewer's reply 153): how many guides, and how many of them are of a plant that died: "6 growers' guides, 1 of a
 * plant that died". `lost` null where not every guide counted was read, so nothing is said of it (rule 2).
 */
export const guidesCounted = (n: number, lost: Lost | null): string => `${n.toLocaleString('en-GB')} ${n === 1 ? "grower's guide" : "growers' guides"}${lostSaid(lost)}`;
export type Lost = { plants: number; batches: number };
/** Its second half, ", 1 of a plant that died"; empty where none did, or where not every guide was read. Only a guide where every plant died is counted (the reviewer's reply 155): a batch that lost some says so in its own heading. */
export function lostSaid(lost: Lost | null): string {
  const of = (x: number, one: string, many: string) => (x ? `${x.toLocaleString('en-GB')} of ${x === 1 ? one : many}` : '');
  const l = lost ? [of(lost.plants, 'a plant that died', 'plants that died'), of(lost.batches, 'a batch that died', 'batches that died')].filter(Boolean).join(' and ') : '';
  return l ? `, ${l}` : '';
}
export function lostAmong(reports: ReadonlyArray<unknown>): Lost {
  const lost = (reports as Report[]).filter((r) => r.kind === 'loss' && !(r.count?.lost != null && r.count.of != null && r.count.lost < r.count.of)), batches = lost.filter((r) => r.subject === 'batch').length;
  return { plants: lost.length - batches, batches };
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
/** Said of more than one plant. */
const several = (r: Report) => r.subject === 'batch' || (r.plants ?? 1) > 1;
/**
 * How it is, as of the day written, so a card never claims today (round 406). Round 458: a plant that died is said so with how
 * long it lived with them, where the guide says; one they no longer have is neither alive nor lost.
 */
export function stateChip(r: Report): string {
  const it = several(r) ? 'They' : 'It', n = (x: number) => x.toLocaleString('en-GB');
  if (!r.status.state) return ''; // a guide being written may not say yet
  if (r.status.state === 'gone') return several(r) ? 'They no longer have them' : 'They no longer have it';
  if (r.status.state !== 'lost') return r.count?.alive && r.count.of ? (r.count.alive === r.count.of ? `All ${n(r.count.of)} alive when written` : `${n(r.count.alive)} of ${n(r.count.of)} alive when written`) : 'Alive when written';
  if (r.count?.lost != null && r.count.of != null) return `${r.count.lost} of ${r.count.of} died`;
  const m = heldMonths(r);
  return m == null ? `${it} died` : m ? `${it} died after ${ageWords(m)}` : `${it} died within a month`;
}
/** The same in few words, beside a heading that has said the rest. */
export const stateTag = (r: Report): string => (r.status.state !== 'lost' ? stateChip(r) : r.subject === 'batch' && r.count?.lost != null && r.count.of != null ? stateChip(r) : several(r) ? 'They died' : 'It died');
/** Round 406: how long the plant was held, or the batch since its start, in its own words among the facts. */
export function heldWords(r: Report): string | null {
  const m = r.status.ageMonths, lost = r.status.state === 'lost';
  if (m == null) return null;
  const age = m ? ageWords(m) : 'under a month';
  return r.subject === 'plant' ? (lost ? `died after ${age}` : r.status.state === 'gone' ? `held ${age}` : `held ${age} when written`) : `${lost ? 'lost ' : ''}${age} after it was ${began(r)}`;
}
/** Round 458: whose figures a row's are, the one spelling of it (the reviewer's to change): a row filled from the log ends with it. */
export const FROM_LOG = 'from their log';
/**
 * Round 458 (the reviewer's reply 153): a guide whose rows hold both, a line of the log's and words or a choice of the grower's
 * own, says "partly from their log". How it has gone, the mix and the tips are not counted: no log could say the first or the
 * last, and nothing in a guide tells where a mix was read.
 */
export function basisChip(r: Report): string {
  if (r.basis !== 'record') return 'From memory';
  const own = !!(r.lightWords || r.waterWords || r.winterWords || r.wrong || r.water || r.sun || r.cause);
  return own ? `Partly ${FROM_LOG}` : cap(FROM_LOG);
}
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
/** Months by their whole names, as the row for water has them: "May and June", "April, May and June" (round 458; "May Jun" until then). */
const monthsWords = (ms: readonly number[]) => ms.map((m) => MONTH[m - 1]).join(', ').replace(/, (?=\w+$)/, ' and ');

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
/** The reviewer's reply 155: "no log shown for the other months" could be read as something held back. */
const NONE = '; none logged in the other months';
/** The span the counts cover; `none`, said after them, where months are left: a log whose own span the grower left out may reach further. */
export function wateringsSpan(r: Report): { span: string; none: string } {
  const w = r.waterings!, e = r.evidence, part = wateringMonths(r).length < 12;
  const of = (a: string, b: string) => (a === b ? mon(a) : `${mon(a)} to ${mon(b)}`);
  if (part && e?.first && e.last) return { span: `in a log from ${of(e.first, e.last)}`, none: NONE };
  return { span: of(w.from, w.to), none: part ? NONE : '' };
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
 * The dry months. From the app they are the months set for the plant or its space, not what was done, so they are said as planned
 * (round 458; the reviewer's reply 153), and where the log on the same card holds a watering in one of them, both are said:
 * "kept dry December to February" stood over a December watering. From memory they are the grower's own statement.
 */
export function dryWords(r: Report): string | null {
  const dry = r.dryMonths ?? r.watered?.dryMonths;
  if (!dry?.length) return null;
  const wet = dry.filter((m) => (r.waterings?.byMonth[m - 1] ?? 0) > 0), said = r.basis === 'memory' && !r.entry ? 'kept' : 'planned';
  if (!wet.length) return `${said} dry ${runs([...dry])}`;
  return `${said} dry ${runs([...dry])}; watered ${times(wet.reduce((n, m) => n + r.waterings!.byMonth[m - 1], 0))} in ${runs(wet)}`;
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
  if (r.status.lostMonth) out.push(`${r.subject === 'plant' ? 'died' : 'lost'} in ${mon(r.status.lostMonth)}`);
  return out;
}

export interface GuideRow { k: 'light' | 'water' | 'winter' | 'mix' | 'feeding' | 'flowering' | 'wrong' | 'tips'; label: string; /** The grower's words. */ text: string | null; /** What they chose on the form. */ facts: string[]; /** What they put in from their log: the site's sentence about it, never set as their words. */ log: string[]; /** What they set for the plant or its space, which no log recorded (the reviewer's reply 155): never said to be from it. */ set: string[] }
/** Round 458 (the reviewer's reply 153): what the tips box asks of a plant that died, and what its row on the card is headed. */
export const ASK_LOSS = 'What would you do differently?';
/** The same box on a card, which speaks to its reader, as "what they think killed it" beside it does. */
export const SAID_LOSS = 'What they would do differently';
/** Round 458: a guide's labelled rows, always in this order, an empty one left out. */
export function guideRows(r: Report, asGiven: (c: number) => string): GuideRow[] {
  const temp = plainDegrees(asGiven), some = (xs: Array<string | null | undefined | false>) => xs.filter((x): x is string => !!x);
  const sun = r.sun ? `${r.sun.kind === 'shade' && r.sun.pct != null ? `under ${r.sun.pct}% shade cloth` : SUNS.find((s) => s.k === r.sun!.kind)?.label ?? r.sun.kind}${r.setting === 'seasons' ? ' in summer' : ''}` : null;
  const c = r.cold?.cameThrough, cause = causeWords(r), why = r.medium?.why;
  // What came of the log, as the form puts it in; from memory the same field is the grower's own choice.
  const own = r.basis === 'memory' && !r.entry, none = { facts: [] as string[], log: [] as string[], set: [] as string[] };
  const mine = (chosen: string[], held: string[], set: string[] = []) => (own ? { ...none, facts: [...chosen, ...held, ...set] } : { facts: chosen, log: held, set });
  const rows: GuideRow[] = [
    { k: 'light', label: 'Light', text: r.lightWords ?? null, ...mine(some([sun]), [], some([r.light?.hours != null && `${r.light.hours}\u00a0h of light a day`, r.light?.ppfd != null && `${r.light.ppfd}\u00a0µmol/m²/s at the plant`])) },
    // A report of format 1 or 2 keeps its figure, its basis said in full (65.8: "(middle of 3)" said nothing).
    { k: 'water', label: 'Water', text: r.waterWords ?? null, ...mine(some([r.water && (WATERS.find((w) => w.k === r.water)?.label ?? r.water)]), some([r.waterings && (wateringMonths(r).length === 1 ? wateringsOneMonth(r) : wateringsSaid(r.waterings.byMonth)), r.watered && `watered every ${r.watered.medianDays} days, the middle of the last ${r.watered.gaps} gaps when written`]), some([dryWords(r)])) },
    // Round 189 (65.4): from memory the floor is the grower's winter minimum, as they say it; from the record, the space's.
    { k: 'winter', label: 'Winter', text: r.winterWords ?? null, ...mine([], some([c && `came through ${temp(c.lowC)}${c.roots ? `, roots ${c.roots}` : ''}${c.outcome ? `, ${c.outcome === 'diedback' ? 'died back' : c.outcome}` : ''}${c.cover ? `, covered by: ${c.cover}` : ''}`]), some([r.cold?.floorC != null && (r.basis === 'memory' && !r.entry ? `winters down to ${temp(r.cold.floorC)}` : `the space is set as no colder than ${temp(r.cold.floorC)}`)])) },
    { k: 'mix', label: 'Mix and pot', text: why ? `Why this mix: ${why}` : null, facts: some([mediumWords(r), r.mounted && 'mounted or no medium']), log: [], set: [] },
    { k: 'feeding', label: 'Feeding', text: null, ...mine([], some([r.fed && `fed ${times(r.fed.lastYear)} in the year before this was written`])) },
    { k: 'flowering', label: 'Flowering', text: null, ...mine([], flowerFacts(r)) },
    { k: 'wrong', label: 'What went wrong', text: r.wrong ?? null, facts: some([cause && `what they think killed ${r.subject === 'batch' ? 'them' : 'it'}: ${cause}`]), log: [], set: [] },
    { k: 'tips', label: r.kind === 'loss' ? SAID_LOSS : 'Tips', text: r.tips ?? null, ...none }
  ];
  return rows.filter((x) => x.text || x.facts.length || x.log.length || x.set.length);
}
/** A row's facts as one line, its first letter a capital. */
export const factsSaid = (facts: readonly string[]): string => cap(facts.join(' · '));
/**
 * What of a row the grower put in from the app, as one line: what the log holds, and straight after it that it is the log's; then
 * what they only set, which is not (the reviewer's reply 155): "9 waterings, all between April and September, from their log ·
 * planned dry December to February".
 */
export const logSaid = (x: Pick<GuideRow, 'log' | 'set'>): string => factsSaid([...(x.log.length ? [`${x.log.join(' · ')}${x.log.length > 1 ? ' ·' : ','} ${FROM_LOG}`] : []), ...x.set]);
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
  if (r.genusOthers) lines.push(genusWords(r));
  const facts = [...aboutFacts(r), wateringMonths(r).length > 1 && wateringsWords(r), evidenceBeside(r)].filter(Boolean); // one month's are said in the row for water
  if (facts.length) lines.push(facts.join(' · '));
  for (const p of wordParts(r)) lines.push('', ...(p.ask ? [`${p.ask}:`] : []), p.text.trim());
  const rows = guideRows(r, o.temp);
  if (rows.length) lines.push('', ...rows.map((x) => `${x.label}: ${[x.text?.trim(), x.facts.length ? factsSaid(x.facts) : '', logSaid(x)].filter(Boolean).join('\n')}`));
  lines.push('', `© ${o.name}, CC BY 4.0 · posted ${utcDay(o.posted)}${o.updated ? `, updated ${utcDay(o.updated)}` : ''} · Cultifolio`, o.url);
  return lines.join('\n');
}
/** Round 458: how many other species of the genus its grower says they grow the same way (the reviewer's reply 153: a number, not a tick). */
export const genusWords = (r: Report): string => genusSaid(r.species.name, r.genusOthers!);
export const genusSaid = (name: string, n: number): string => `Written about ${name}. The grower says they grow ${n.toLocaleString('en-GB')} other species of ${genusOf(name)} the same way.`;
