/**
 * A grower's report built from the record (round 139; GROWERS rounds 33 a and 38). Each chip is read from the plant, its
 * lines and its space by a fixed rule, or left out; the grower may leave out any chip (`leaveOut`), and a chip left out is
 * absent from the document, never present and empty. What is never in a report is never read into it: the plant's town
 * or coordinates, its number, its source and price, its notes, and any other plant. Pure.
 */
import type { Accession, Location, PlantEvent, Sowing } from '$lib/db/types';
import { wateringGap } from '$core/watering';
import { cameThrough } from '$core/cold';
import { fromFlat, isSet, stepOf } from '$core/medium';
import { LICENCE, REPORT_FORMAT, type Cause, type Raised, type Report, type Setting } from './report';

export type Chip = 'raised' | 'since' | 'count' | 'setting' | 'light' | 'watered' | 'dryMonths' | 'floor' | 'coldest' | 'flowered' | 'medium' | 'evidence';

export interface RecordInput {
  kind: 'growing' | 'loss';
  draft: string;
  written: string;
  species: { key: string; name: string };
  /** The plant, or the batch with `sown` and `count`. */
  plant?: Accession;
  batch?: Sowing & { alive?: number; lost?: number };
  events: readonly PlantEvent[];
  /** The space the plant is in, with what it inherits (`collection.conditions`), or none. */
  space?: Pick<Location, 'type' | 'indoor' | 'lightHours' | 'ppfd' | 'floorC' | 'dryMonths'> | null;
  hemisphere: 'north' | 'south';
  /** The grower's site's climate, read from the site's own tiles; only kept for outdoors, a greenhouse and a cold frame. */
  climate?: { koppen?: string; usda?: string } | null;
  /** The day a loss happened, for the age at loss; else the day written. */
  lostOn?: string;
  cause?: Cause | { other: string } | null;
  words?: string;
  photo?: { month: string; caption?: string } | null;
  /** Round 161: the photographs the grower holds of this plant or batch, on the device; a count only. */
  photos?: number;
  leaveOut?: ReadonlySet<Chip>;
}

const months = (from: string, to: string): number => {
  const [fy, fm, fd] = from.split('-').map(Number), [ty, tm, td] = to.split('-').map(Number);
  return Math.max(0, (ty - fy) * 12 + (tm - fm) - ((td ?? 1) < (fd ?? 1) ? 1 : 0));
};
const dayOf = (s: string | null | undefined): string | null => (s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : s && /^\d{4}-\d{2}$/.test(s) ? `${s}-01` : s && /^\d{4}$/.test(s) ? `${s}-01-01` : null);

/** The setting, by the space's kind and whether it is indoors: a rule, never a guess. Null where the record cannot say. */
export function settingOf(space: RecordInput['space']): Setting | null {
  if (!space?.type) return space?.indoor === true ? 'indoors' : space?.indoor === false ? 'outdoors' : null;
  switch (space.type) {
    case 'windowsill': return 'windowsill';
    case 'greenhouse': return 'greenhouse';
    case 'coldframe': return 'coldframe';
    case 'garden': case 'outdoor': return 'outdoors';
    // A shelf or a tray lit for hours a day is under lights; a room, a bench or another indoor space is indoors.
    case 'shelf': case 'tray': return space.lightHours != null && space.indoor !== false ? 'lights' : space.indoor === false ? 'outdoors' : 'indoors';
    default: return space.indoor === false ? 'outdoors' : space.indoor === true || space.type === 'room' ? 'indoors' : null;
  }
}

/** How it was raised, by the record's own words: the batch's method, the plant's source form and how it was taken. */
export function raisedOf(plant: Accession | undefined, batch: Sowing | undefined): Raised | null {
  const m = batch?.method;
  if (m) return m === 'seed' ? 'seed' : m === 'graft' ? 'graft' : m === 'division' ? 'division' : m === 'offset' ? 'offset' : 'cutting';
  if (!plant) return null;
  if (plant.motherHow === 'offset' || plant.motherHow === 'division') return plant.motherHow;
  if (plant.motherHow) return 'cutting';
  switch (plant.sourceForm) {
    case 'seed': case 'seedling': return 'seed';
    case 'cutting': return 'cutting';
    case 'graft': return 'graft';
    case 'plant': return 'bought';
    default: return null;
  }
}

export function fromRecord(x: RecordInput): Report {
  const out = (c: Chip) => !x.leaveOut?.has(c);
  const subject = x.batch ? 'batch' : 'plant';
  const start = dayOf(x.batch?.sown ?? x.plant?.acquired);
  const ev = x.events.filter((e) => !(e as { _deleted?: boolean })._deleted);
  const setting = settingOf(x.space) ?? 'indoors';
  const r: Report = {
    format: REPORT_FORMAT,
    draft: x.draft,
    kind: x.kind,
    basis: 'record',
    subject,
    species: { key: x.species.key, name: x.species.name },
    written: x.written,
    setting,
    hemisphere: x.hemisphere,
    status: { state: x.kind === 'loss' ? 'lost' : 'alive', ...(start ? { ageMonths: months(start, x.kind === 'loss' ? (x.lostOn ?? x.written) : x.written) } : {}) },
    licence: LICENCE
  };
  if (x.climate && (setting === 'outdoors' || setting === 'greenhouse' || setting === 'coldframe')) {
    const c = { ...(x.climate.koppen ? { koppen: x.climate.koppen } : {}), ...(x.climate.usda ? { usda: x.climate.usda } : {}) };
    if (Object.keys(c).length) r.climate = c;
  }
  const raised = raisedOf(x.plant, x.batch);
  if (raised && out('raised')) r.raised = raised;
  if (start && out('since')) r.since = start.slice(0, 7);
  if (x.batch && out('count')) {
    const c = x.kind === 'loss' ? { lost: x.batch.lost, of: x.batch.count } : { alive: x.batch.alive };
    const kept = Object.fromEntries(Object.entries(c).filter(([, v]) => typeof v === 'number'));
    if (Object.keys(kept).length) r.count = kept;
  }
  if (out('light') && x.space && (x.space.lightHours != null || x.space.ppfd != null)) r.light = { ...(x.space.lightHours != null ? { hours: x.space.lightHours } : {}), ...(x.space.ppfd != null ? { ppfd: x.space.ppfd } : {}) };
  const waterDays = ev.filter((e) => e.t === 'water' && e.d <= x.written).map((e) => e.d);
  const gap = wateringGap(waterDays);
  if (gap != null && out('watered')) {
    const dry = x.plant?.restMonths?.length ? x.plant.restMonths : x.space?.dryMonths?.length ? x.space.dryMonths : null;
    r.watered = { medianDays: gap, gaps: Math.min(6, new Set(waterDays).size - 1), ...(dry && out('dryMonths') ? { dryMonths: [...dry].sort((a, b) => a - b) } : {}) };
  }
  const coldest = cameThrough(ev as never[]) as (PlantEvent & { lowC: number }) | null;
  const floor = x.space?.floorC;
  const cold = {
    ...(coldest && out('coldest') ? { cameThrough: { lowC: coldest.lowC, ...(coldest.roots ? { roots: coldest.roots } : {}), ...(coldest.outcome && coldest.outcome !== 'died' ? { outcome: coldest.outcome } : {}) } } : {}),
    ...(floor != null && out('floor') ? { floorC: floor } : {})
  };
  if (Object.keys(cold).length) r.cold = cold;
  const flower = ev.filter((e) => e.t === 'flower').sort((a, b) => (a.d < b.d ? -1 : 1))[0];
  if (flower && out('flowered')) r.flowered = start ? { ageMonths: months(start, flower.d) } : {};
  const med = fromFlat(x.batch ?? x.plant);
  if (isSet(med) && (med.step || med.pct != null) && out('medium')) {
    const step = med.pct != null ? stepOf(med.pct) : med.step!;
    const pot = med.pot || (x.batch?.container ?? '');
    r.medium = { step, ...(med.pct != null ? { pct: med.pct } : {}), ...(med.parts.length ? { parts: med.parts } : {}), ...(med.other ? { other: med.other.slice(0, 40) } : {}), ...(pot ? { pot: pot.slice(0, 60) } : {}), ...(med.why ? { why: med.why.slice(0, 140) } : {}) };
  }
  // Round 161 (the look hand-off's 55 e): what stands behind a report from the record, counts only, each where it is one
  // or more; no day, no interval, nothing else from the log.
  if (out('evidence')) {
    const waterings = ev.filter((e) => e.t === 'water' && e.d <= x.written).length;
    const repots = ev.filter((e) => e.t === 'repot' && e.d <= x.written).length;
    const e = { ...(waterings ? { waterings } : {}), ...(repots ? { repots } : {}), ...(x.photos ? { photos: x.photos } : {}) };
    if (Object.keys(e).length) r.evidence = e;
  }
  if (x.kind === 'loss' && x.cause) r.cause = x.cause;
  if (x.words?.trim()) r.words = x.words.trim().slice(0, 1500);
  if (x.photo) r.photo = { month: x.photo.month, ...(x.photo.caption?.trim() ? { caption: x.photo.caption.trim().slice(0, 80) } : {}) };
  return r;
}
