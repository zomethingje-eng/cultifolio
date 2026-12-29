/**
 * A report's card in words (round 140, used by the desk now and by the species page in round 141; GROWERS round 36):
 * the title put together by rule, never typed (the species, how raised, the setting, how long it stood there); the line of the
 * record's facts, each only where held; the grower's words cut at a sentence end near 280 characters. Nothing here says
 * what the plant needs (rule 3); a card shows only what its report holds (rule 2). Temperatures in the reader's unit.
 */
import type { Report } from './report';
import { CAUSES, SETTINGS, WATERS, SUNS, type Cause } from './report-terms';
import { MEASURES } from '$lib/db/types';
import { MON as MONTH } from '$core/runs';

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
 * The parts the report holds, in one order. Round 406: how long and where are joined only where the grower said how long
 * it has stood there, "from seed, 11 years on a windowsill". Else each is said apart, "from seed, acquired Sep 2015 · on
 * a windowsill when written" (the day of writing, not the reader's: nobody asks the grower again): until then "windowsill, eleven years" gave a windowsill the years the plant had been held.
 */
export function cardTitle(r: Report): { name: string; rest: string } {
  const raised = r.raised ? raisedWords(r.raised) : '';
  const place = SETTINGS.find((s) => s.k === r.setting)?.label ?? r.setting;
  const list = (xs: Array<string | null>, by: string) => xs.filter(Boolean).join(by);
  const rest = r.stoodMonths
    ? list([raised, `${ageWords(r.stoodMonths)} ${place}`], ', ')
    : list([list([raised, sinceWords(r)], ', '), r.status.state === 'lost' || r.setting === 'seasons' ? place : `${place} when written`], ' · '); // round 411: a year's round is no place of one day
  return { name: r.species.name, rest };
}

/**
 * Round 406: the grower's texts, each with the question it answers (none on a report of formats 1 to 3, whose one text
 * answers whatever its grower wrote of). A loss report's opens with what went wrong.
 */
export function wordParts(r: Report): Array<{ ask: string | null; text: string }> {
  const lost = r.kind === 'loss', asked = r.format >= 4;
  const parts = [
    { ask: r.asked === 'how' ? `How they ${lost ? 'grew' : 'grow'} it, and what happened` : asked ? `What they ${lost ? 'did' : 'do'} that the habitat's figures would not suggest` : null, text: r.words ?? '' },
    { ask: 'What went wrong, or what they lost', text: r.wrong ?? '' }
  ].filter((p) => p.text);
  return lost ? parts.reverse() : parts;
}
/** Round 411: the water and the light in the grower's own words, each under what was asked. */
export function ownWords(r: Report): Array<{ ask: string; text: string }> {
  const lost = r.kind === 'loss';
  return [
    { ask: `How often they water${lost ? 'ed' : ''} it, in summer and in winter`, text: r.waterWords ?? '' },
    { ask: `Where its light ${lost ? 'came' : 'comes'} from`, text: r.lightWords ?? '' }
  ].filter((p) => p.text);
}
/** The first of them: what a row, a shared link and the front page's card open with. */
export const leadWords = (r: Report): string | undefined => wordParts(r)[0]?.text;

/** Round 162: a live report's sharing title, its title put together by rule. */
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
/** The state chip, as of the day written, so a card never claims today. Round 406: no years on it, which read as the setting's beside it. */
export const stateChip = (r: Report) => (r.status.state === 'lost' ? 'Lost' : 'Alive when written');
/** Round 406: how long the plant was held, or the batch since its start, in its own words among the facts. */
export function heldWords(r: Report): string | null {
  const m = r.status.ageMonths, lost = r.status.state === 'lost';
  if (m == null) return null;
  const age = m ? ageWords(m) : 'under a month';
  return r.subject === 'plant' ? (lost ? `lost after ${age}` : `held ${age} when written`) : `${lost ? 'lost ' : ''}${age} after it was ${began(r)}`;
}
export const basisChip = (r: Report) => (r.basis === 'record' ? 'From their record' : 'From memory');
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
export const kindTag = (r: Report) => (r.kind === 'loss' ? 'Loss report' : "Grower's report");

const mon = (m: string) => `${MON[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`;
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

/** The line of the record's facts, in the document's order, each only where held. */
export function factsLine(r: Report, asGiven: (c: number) => string): string[] {
  const temp = plainDegrees(asGiven);
  const out: string[] = [];
  if (r.form?.cultivar) out.push(`'${r.form.cultivar.replace(/^'|'$/g, '')}'`);
  if (r.form?.field) out.push(`field number ${r.form.field}`);
  // The title says it where it does not say how long the plant has stood there (round 406).
  // Round 411: from memory, a month the plant's own entry gave is said as the entry's.
  if (r.since && r.entry) out.push(`${sinceWords(r)}, by their own record`);
  else if (r.since && r.stoodMonths) out.push(sinceWords(r)!);
  const held = heldWords(r);
  if (held) out.push(held);
  // The years in the place are never worked out from a record, so beside "From their record" the card says whose they are.
  if (r.stoodMonths && r.basis === 'record') out.push(`how long ${r.subject === 'plant' ? 'it' : 'they'} ${r.setting === 'seasons' ? `${r.subject === 'plant' ? 'was' : 'were'} grown so` : 'stood there'}: their own answer`);
  const germ = germinationWords(r);
  if (germ) out.push(germ);
  if (r.count?.alive != null) out.push(`${r.count.alive} plant${r.count.alive === 1 ? '' : 's'}`);
  if (r.count?.lost != null && r.count.of != null) out.push(`${r.count.lost} of ${r.count.of} lost`);
  if (r.light?.hours != null) out.push(`${r.light.hours}\u00a0h of light`);
  if (r.light?.ppfd != null) out.push(`${r.light.ppfd}\u00a0µmol/m²/s at the plant`);
  // A report of format 1 or 2 keeps its figure, its basis said in full (65.8: "(middle of 3)" said nothing).
  if (r.watered) out.push(`watered every ${r.watered.medianDays} days, the middle of the last ${r.watered.gaps} gaps when written`);
  const dry = r.dryMonths ?? r.watered?.dryMonths;
  if (dry?.length) out.push(`kept dry ${monthsWords(dry)}`);
  if (r.fed) out.push(`fed ${r.fed.lastYear} time${r.fed.lastYear === 1 ? '' : 's'} in the year before`);
  // Round 189 (65.4): from memory the floor is the grower's winter minimum, as they say it; from the record, the space's.
  if (r.cold?.floorC != null) out.push(r.basis === 'memory' && !r.entry ? `winters down to ${temp(r.cold.floorC)}` : `the space no colder than ${temp(r.cold.floorC)}`);
  if (r.cold?.cameThrough) out.push(`came through ${temp(r.cold.cameThrough.lowC)}${r.cold.cameThrough.roots ? `, roots ${r.cold.cameThrough.roots}` : ''}${r.cold.cameThrough.outcome ? `, ${r.cold.cameThrough.outcome === 'diedback' ? 'died back' : r.cold.cameThrough.outcome}` : ''}${r.cold.cameThrough.cover ? `, covered by: ${r.cold.cameThrough.cover}` : ''}`);
  if (r.flowered && (r.flowered.ageMonths != null || !r.flowered.months?.length)) out.push(r.flowered.ageMonths != null ? `first flowered at ${ageWords(r.flowered.ageMonths)}` : 'has flowered');
  if (r.flowered?.months?.length) out.push(`flowered in ${monthsWords(r.flowered.months)}${r.flowered.years ? `, in ${r.flowered.years} year${r.flowered.years === 1 ? '' : 's'}` : ''}`);
  const size = sizeWords(r);
  if (size) out.push(size);
  if (r.mounted) out.push('mounted or no medium');
  if (r.water) out.push(WATERS.find((w) => w.k === r.water)?.label ?? r.water);
  if (r.sun) out.push(`${r.sun.kind === 'shade' && r.sun.pct != null ? `under ${r.sun.pct}% shade cloth` : SUNS.find((s) => s.k === r.sun!.kind)?.label ?? r.sun.kind}${r.setting === 'seasons' ? ' in summer' : ''}`);
  if (r.status.lostMonth) out.push(`lost in ${mon(r.status.lostMonth)}`);
  return out;
}

export function mediumWords(r: Report): string | null {
  const m = r.medium;
  if (!m) return null;
  return [`${stepWords(m.step)}${m.pct != null ? ` (${m.pct}%)` : ''}`, [...(m.parts ?? []), ...(m.other ? [m.other] : [])].join(', '), m.pot ? `pot ${m.pot}` : ''].filter(Boolean).join(' · ');
}

export const causeWords = (r: Report): string | null => (r.cause ? (typeof r.cause === 'string' ? CAUSES.find((c) => c.k === r.cause)?.label ?? r.cause : r.cause.other) : null);

/**
 * Round 436 (an outside review): what a plant was lost to, to follow "lost" or "lost after 2 years" on a short line: "lost after
 * 2 years to cold". Nothing where the report gives no cause, or its grower was not sure.
 */
const LOST_TO: Partial<Record<Cause, string>> = { rot: ' to rot', pests: ' to pests', cold: ' to cold', heat: ' to heat', scorch: ' to sun scorch', dry: ', too dry', rooted: ', never rooted' };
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
 * Round 191 (the review hand-off's 65.28, decision 9): a report as plain text, so a grower can answer a forum's question
 * by pasting it: its title, what kind it is and its basis, every fact the card shows, the medium, the cause, the words
 * in full, the credit and licence (rule 4) and the report's address. The facts are the card's, in its order; nothing is
 * added that the card does not say.
 */
export function reportText(r: Report, o: { name: string; posted: string; updated?: string | null; url: string; temp: (c: number) => string }): string {
  const lines = [
    shareTitle(r),
    `${kindTag(r)} · ${basisChip(r).toLowerCase()} · ${stateChip(r).toLowerCase()} · ${settingWords(r.setting)}, ${r.hemisphere}ern hemisphere${r.climate?.usda ? `, their zone ${r.climate.usda}` : ''}${r.climate?.koppen ? `, their climate ${r.climate.koppen} (Köppen)` : ''}`
  ];
  const facts = factsLine(r, o.temp);
  const w = wateringsWords(r);
  if (w) facts.push(w);
  const med = mediumWords(r);
  if (med) facts.push(`medium: ${med}`);
  const cause = causeWords(r);
  if (cause) facts.push(`what they think killed it: ${cause}`);
  const ev = evidenceBeside(r);
  if (ev) facts.push(ev);
  if (facts.length) lines.push(facts.join(' · '));
  const said = [...wordParts(r), ...ownWords(r)];
  for (const p of said) lines.push('', ...(p.ask ? [`${p.ask}:`] : []), p.text.trim());
  if (said.length) lines.push('');
  lines.push(`© ${o.name}, CC BY 4.0 · posted ${utcDay(o.posted)}${o.updated ? `, updated ${utcDay(o.updated)}` : ''} · Cultifolio`, o.url);
  return lines.join('\n');
}
