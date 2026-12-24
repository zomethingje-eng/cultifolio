/**
 * "Where you grow", set on the plant's page (round 272; UX-5 5.1 and amendment 8): the rules the sheet saves by, apart
 * from the sheet so they are tested alone.
 *
 * - Each kind asks the least the comparisons in `$climate/lens-spaces` need, and nothing has a guessed default: a field
 *   left empty is left out of the record and out of the comparison (the species page still does not borrow the space
 *   page's 12-hour assumption).
 * - No name is asked. The space is named for its kind, with a number if that name is taken.
 * - Under lights saves as a shelf with its hours on itself, so the lens reads it as a lamp (`viewOfPath`); with its hours
 *   cleared later it reads as a windowsill, by the existing rule. A greenhouse or a cold frame saves as that kind.
 * - Round 359: a windowsill with no thermometer at the plant takes the room's temperature at night, marked as the room's
 *   (`floorRoom`), so no line calls it the windowsill's. Its light is typed in lux, as a phone's meter reads it, or in
 *   µmol/m²/s; lux is turned to µmol/m²/s by the site's one factor, which is sunlight's, so a lamp's is typed in µmol/m²/s
 *   alone. A light reading is enough to save by itself: the comparison then says the day's figure lacks the hours.
 */
import type { Location, LocationKind } from '$lib/db/types';
import type { LensView } from '$climate/lens-spaces';
import { luxToPpfd } from '$climate/lens-spaces';
import { fToC, tempN, tempUnit, type Units } from '$core/units';

export type WhereKind = 'outdoors' | 'greenhouse' | 'windowsill' | 'lights';
export const WHERE_KINDS: ReadonlyArray<{ k: WhereKind; label: string; asks: string }> = [
  { k: 'outdoors', label: 'Outdoors', asks: 'Asks your location' },
  { k: 'greenhouse', label: 'A greenhouse or cold frame', asks: 'Asks the lowest temperature inside it' },
  { k: 'windowsill', label: 'A windowsill', asks: 'Asks its coldest temperature, or its light' },
  { k: 'lights', label: 'Under lights', asks: 'Asks the hours the lamp is on' }
];
export const isWhereKind = (v: unknown): v is WhereKind => WHERE_KINDS.some((x) => x.k === v);

/** What the reader typed, as typed: every figure a string, the greenhouse's two choices. */
export interface WhereForm {
  glass: 'greenhouse' | 'coldframe';
  /** The greenhouse's lowest, or the windowsill's coldest, in the reader's unit. */
  temp: string;
  held: 'unheated' | 'heater';
  /** The windowsill's figure is the room's at night, not the plant's. */
  room: boolean;
  /** The light as typed, in `unit`. */
  unit: 'lux' | 'umol';
  ppfd: string;
  hours: string;
}
export const emptyForm = (): WhereForm => ({ glass: 'greenhouse', temp: '', held: 'unheated', room: false, unit: 'lux', ppfd: '', hours: '' });

/** One figure read: null when the field is empty, a reason when it is not a figure in range. */
type Read = { v: number | null; bad: string | null };
const num = (s: string) => Number(s.trim().replace(/^[−–]/, '-').replace(',', '.'));
export function readTemp(s: string, units: Units): Read {
  if (!s.trim()) return { v: null, bad: null };
  const n = num(s);
  if (!Number.isFinite(n)) return { v: null, bad: `Type a figure such as ${units === 'us' ? '41' : '5'}.` };
  const c = units === 'us' ? +fToC(n).toFixed(2) : n;
  if (c < -50 || c > 50) return { v: null, bad: `${units === 'us' ? '−58 to 122 °F' : '−50 to 50 °C'} is the range a temperature here can be.` };
  return { v: c, bad: null };
}
export function readPpfd(s: string, unit: WhereForm['unit'] = 'umol'): Read {
  if (!s.trim()) return { v: null, bad: null };
  const n = num(s);
  if (unit === 'lux') return !Number.isFinite(n) || n > 160000 || luxToPpfd(n) < 1 ? { v: null, bad: 'Light in lux is a figure from 28 to 160,000.' } : { v: luxToPpfd(n), bad: null };
  if (!Number.isFinite(n) || n <= 0 || n > 3000) return { v: null, bad: 'Light at the plant is a figure from 1 to 3,000 µmol/m²/s.' };
  return { v: n, bad: null };
}
export function readHours(s: string): Read {
  if (!s.trim()) return { v: null, bad: null };
  const n = num(s);
  if (!Number.isFinite(n) || n <= 0 || n > 24) return { v: null, bad: 'Hours are a figure from 1 to 24.' };
  return { v: n, bad: null };
}

/** The figures read, the first reason a typed field is refused, and whether the kind's least is met. */
export function readForm(kind: Exclude<WhereKind, 'outdoors'>, f: WhereForm, units: Units): { temp: number | null; ppfd: number | null; hours: number | null; bad: string | null; ready: boolean } {
  const t = kind === 'lights' ? { v: null, bad: null } : readTemp(f.temp, units);
  const p = kind === 'greenhouse' ? { v: null, bad: null } : readPpfd(f.ppfd, kind === 'windowsill' ? f.unit : 'umol');
  const h = kind === 'greenhouse' ? { v: null, bad: null } : readHours(f.hours);
  const bad = t.bad ?? p.bad ?? h.bad;
  const least = kind === 'greenhouse' ? t.v != null : kind === 'lights' ? h.v != null : t.v != null || p.v != null;
  return { temp: t.v, ppfd: p.v, hours: h.v, bad, ready: !bad && least };
}

/** The space's name: its kind's word, with the first free number when that name is taken (case and spaces ignored). */
export function spaceName(kind: WhereKind, glass: WhereForm['glass'], taken: ReadonlyArray<string>): string {
  const base = kind === 'outdoors' ? 'Garden' : kind === 'greenhouse' ? (glass === 'coldframe' ? 'Cold frame' : 'Greenhouse') : kind === 'windowsill' ? 'Windowsill' : 'Lights';
  const used = new Set(taken.map((n) => n.trim().toLowerCase()));
  if (!used.has(base.toLowerCase())) return base;
  for (let i = 2; ; i++) if (!used.has(`${base} ${i}`.toLowerCase())) return `${base} ${i}`;
}

/** The record written: only what was entered, the kind the lens reads it as. */
export function spaceRecord(kind: Exclude<WhereKind, 'outdoors'>, f: WhereForm, r: ReturnType<typeof readForm>, name: string): Omit<Location, 'id'> {
  const type: LocationKind = kind === 'greenhouse' ? f.glass : kind === 'windowsill' ? 'windowsill' : 'shelf';
  const rec: Omit<Location, 'id'> = { name, type };
  if (r.temp != null) { rec.floorC = r.temp; if (kind === 'greenhouse') rec.floorHeld = f.held === 'heater'; if (kind === 'windowsill' && f.room) rec.floorRoom = true; }
  if (r.ppfd != null) rec.ppfd = r.ppfd;
  if (r.hours != null) rec.lightHours = r.hours;
  return rec;
}

/** Round 395: the reader's own coldest night outdoors, kept as a garden space, since a location holds no such figure. */
export const gardenRecord = (name: string, floorC: number): Omit<Location, 'id'> => ({ name, type: 'garden', floorC });
export const savedGardenWords = (name: string, floorC: number, units: Units): string => `Saved: ${name}, coldest ${tempN(floorC, units, 1)} ${tempUnit(units)}.`;

/** The comparison a kind is shown in on the year's charts. */
export const viewOfWhere = (k: WhereKind): LensView => k;

/** The toast's words: "Saved: {name}, {what was entered}." */
export function savedWords(name: string, kind: Exclude<WhereKind, 'outdoors'>, f: WhereForm, r: ReturnType<typeof readForm>, units: Units): string {
  const t = (c: number) => `${tempN(c, units, 1)} ${tempUnit(units)}`;
  const parts: string[] = [];
  if (kind === 'greenhouse' && r.temp != null) parts.push(f.held === 'heater' ? `held at ${t(r.temp)} by a heater` : `lowest ${t(r.temp)}, unheated`);
  if (kind === 'windowsill' && r.temp != null) parts.push(`${f.room ? 'room at night' : 'coldest'} ${t(r.temp)}`);
  if (kind === 'lights' && r.hours != null) parts.push(`lamp on ${r.hours} h`);
  if (r.ppfd != null) parts.push(kind === 'windowsill' && r.hours != null ? `light ${r.ppfd} µmol/m²/s for ${r.hours} h` : `light ${r.ppfd} µmol/m²/s`);
  return `Saved: ${name}, ${parts.join(', ')}.`;
}
export const savedPlaceWords = (place: string): string => `Saved: your location, ${place}.`;
