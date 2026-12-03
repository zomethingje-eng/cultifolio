/**
 * A report's card in words (round 140, used by the desk now and by the species page in round 141; GROWERS round 36):
 * the title put together by rule, never typed (the species, how raised, the setting, how long held); the line of the
 * record's facts, each only where held; the grower's words cut at a sentence end near 280 characters. Nothing here says
 * what the plant needs (rule 3); a card shows only what its report holds (rule 2). Temperatures in the reader's unit.
 */
import type { Report } from './report';
import { CAUSES } from './report';

const SETTING_SHORT: Record<string, string> = { outdoors: 'outdoors', greenhouse: 'greenhouse', coldframe: 'cold frame', windowsill: 'windowsill', lights: 'under lights', indoors: 'indoors' };
const RAISED_SHORT: Record<string, string> = { seed: 'from seed', cutting: 'from a cutting', offset: 'from an offset', division: 'from a division', graft: 'grafted', bought: 'bought as a plant' };
const STEP: Record<string, string> = { all: 'all mineral', most: 'mostly mineral', half: 'half mineral', some: 'some mineral', none: 'no mineral' };
const WORD = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** The UTC day of an instant the server stamped (a post's, a change's): the day as the server's log says it. */
export const utcDay = (iso: string): string => new Date(iso).toISOString().slice(0, 10);

export const settingWords = (s: string) => SETTING_SHORT[s] ?? s;
export const raisedWords = (r: string) => RAISED_SHORT[r] ?? r;
export const stepWords = (s: string) => STEP[s] ?? s;

/** An age in months as said on a card: "2 months", "11 months", "1 year", "11 years"; in a title, in words to twelve. */
export function ageWords(months: number, spelled = false): string {
  const n = (x: number) => (spelled && x <= 12 ? WORD[x] : String(x));
  if (months < 12) return `${n(months)} month${months === 1 ? '' : 's'}`;
  const y = Math.floor(months / 12);
  return `${n(y)} year${y === 1 ? '' : 's'}`;
}

/** "Lithops karasmontana, from seed, windowsill, three years": the parts the report holds, in that order. */
export function cardTitle(r: Report): { name: string; rest: string } {
  const parts = [r.raised ? raisedWords(r.raised) : '', settingWords(r.setting), r.status.ageMonths != null ? ageWords(r.status.ageMonths, true) : ''].filter(Boolean);
  return { name: r.species.name, rest: parts.join(', ') };
}

/** Round 162: a live report's sharing title, its title put together by rule. */
export const shareTitle = (r: Report) => { const t = cardTitle(r); return t.rest ? `${t.name}, ${t.rest}` : t.name; };
/** Round 162: its sharing description, the grower's own words cut at a sentence's end near 160 characters, and their credit; the title's words where there are none. */
export function shareWords(r: Report, name: string): string {
  const w = r.words?.replace(/\s+/g, ' ').trim() ?? '';
  let cut = w;
  if (w.length > 170) {
    const ends = [...w.slice(0, 200).matchAll(/[.!?](?=\s|$)/g)].map((m) => m.index! + 1).filter((i) => i >= 60);
    const best = ends.filter((i) => i <= 170).pop() ?? ends[0];
    cut = best ? w.slice(0, best) : `${w.slice(0, 157).replace(/\s+\S*$/, '')}…`;
  }
  return `${cut || shareTitle(r) + '.'} © ${name}, CC BY 4.0.`;
}
/** The state chip: "Alive at 6 months", "Lost at 14 months", as of the day written, so a card never claims today. */
export const stateChip = (r: Report) => `${r.status.state === 'lost' ? 'Lost' : 'Alive'}${r.status.ageMonths != null ? ` at ${ageWords(r.status.ageMonths)}` : ''}`;
export const basisChip = (r: Report) => (r.basis === 'record' ? 'From their record' : 'From memory');
/**
 * Round 161 (the look hand-off's 55 e), round 173 (64.3): what the log holds, "log from Apr 2019 to Dec 2026 · 1,204
 * waterings · 3 repots · 9 photographs", or "no log yet" for a record with no dated line; or null. No years: the years a
 * grower has held a plant are their acquisition date as entered (the title says them), not years of record.
 */
export function evidenceLine(r: Report): string | null {
  if (r.basis !== 'record' || !r.evidence) return null;
  const n = (x: number, one: string, many: string) => `${x.toLocaleString('en-GB')} ${x === 1 ? one : many}`;
  const mon = (m: string) => `${MON[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`;
  const e = r.evidence;
  const span = e.lines === 0 ? 'no log yet' : e.first && e.last ? (e.first === e.last ? `log of ${mon(e.first)}` : `log from ${mon(e.first)} to ${mon(e.last)}`) : null;
  const parts = [span, e.waterings ? n(e.waterings, 'watering', 'waterings') : null, e.repots ? n(e.repots, 'repot', 'repots') : null, e.photos ? n(e.photos, 'photograph', 'photographs') : null].filter((x): x is string => !!x);
  return parts.length ? parts.join(' · ') : null;
}
export const kindTag = (r: Report) => (r.kind === 'loss' ? 'Loss report' : "Grower's report");

/** The line of the record's facts, in the document's order, each only where held. */
export function factsLine(r: Report, temp: (c: number) => string): string[] {
  const out: string[] = [];
  if (r.since) out.push(`${r.raised === 'seed' ? 'Sown' : 'Since'} ${MON[Number(r.since.slice(5, 7)) - 1]} ${r.since.slice(0, 4)}`);
  if (r.count?.alive != null) out.push(`${r.count.alive} plant${r.count.alive === 1 ? '' : 's'}`);
  if (r.count?.lost != null && r.count.of != null) out.push(`${r.count.lost} of ${r.count.of} lost`);
  if (r.light?.hours != null) out.push(`${r.light.hours} h of light`);
  if (r.light?.ppfd != null) out.push(`${r.light.ppfd} µmol/m²/s at the plant`);
  if (r.watered) out.push(`watered every ${r.watered.medianDays} days (middle of ${r.watered.gaps})`);
  if (r.watered?.dryMonths?.length) out.push(`dry ${r.watered.dryMonths.map((m) => MON[m - 1]).join(' ')}`);
  if (r.cold?.floorC != null) out.push(`the space no colder than ${temp(r.cold.floorC)}`);
  if (r.cold?.cameThrough) out.push(`came through ${temp(r.cold.cameThrough.lowC)}${r.cold.cameThrough.roots ? `, roots ${r.cold.cameThrough.roots}` : ''}${r.cold.cameThrough.outcome ? `, ${r.cold.cameThrough.outcome === 'diedback' ? 'died back' : r.cold.cameThrough.outcome}` : ''}`);
  if (r.flowered) out.push(r.flowered.ageMonths != null ? `first flowered at ${ageWords(r.flowered.ageMonths)}` : 'has flowered');
  return out;
}

export function mediumWords(r: Report): string | null {
  const m = r.medium;
  if (!m) return null;
  return [`${stepWords(m.step)}${m.pct != null ? ` (${m.pct}%)` : ''}`, [...(m.parts ?? []), ...(m.other ? [m.other] : [])].join(', '), m.pot ? `pot ${m.pot}` : ''].filter(Boolean).join(' · ');
}

export const causeWords = (r: Report): string | null => (r.cause ? (typeof r.cause === 'string' ? CAUSES.find((c) => c.k === r.cause)?.label ?? r.cause : r.cause.other) : null);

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
