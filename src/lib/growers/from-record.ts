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
  /**
   * The plant, or the batch with `sown` and `count`, and (round 173) how many came up (`germinated`, the batch's highest
   * count recorded) and how many were lost.
   */
  plant?: Accession;
  batch?: Sowing & { germinated?: number; lost?: number };
  events: readonly PlantEvent[];
  /** The space the plant is in, with what it inherits (`collection.conditions`), or none. */
  space?: Pick<Location, 'type' | 'indoor' | 'lightHours' | 'ppfd' | 'floorC' | 'dryMonths'> | null;
  /** Round 173: the space's path, the space first, then each above it (`settingAlong`). */
  path?: ReadonlyArray<SpaceOnPath>;
  /** Round 173: the setting the grower chose on the form, over the one the record gives. */
  setting?: Setting | null;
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

export type SpaceOnPath = Pick<Location, 'type' | 'indoor' | 'lightHours'>;

/**
 * A plant's setting from its space's path, the space first, then each above it (round 173; the review hand-off's 64.1 and
 * 64.4): the nearest greenhouse, cold frame, windowsill, garden bed or outdoor space decides; a room, shelf, bench, tray
 * or other space with its own lamp (its own hours of light) on the way up is under lights. A bench in a greenhouse is in
 * the greenhouse; a tray on a windowsill is on the windowsill. With no space of those kinds: a room is indoors; else the
 * nearest space that says whether it is indoors. Else null: the record cannot say, and the form asks (rule 3). One rule
 * for the report and From growers.
 */
export function settingAlong(path: ReadonlyArray<SpaceOnPath>): Setting | null {
  for (const l of path) {
    switch (l.type) {
      case 'windowsill': return 'windowsill';
      case 'greenhouse': return 'greenhouse';
      case 'coldframe': return 'coldframe';
      case 'garden': case 'outdoor': return 'outdoors';
    }
    if (l.lightHours != null && l.lightHours > 0) return 'lights';
  }
  if (path.some((l) => l.type === 'room')) return 'indoors';
  const said = path.find((l) => l.indoor != null);
  return said ? (said.indoor ? 'indoors' : 'outdoors') : null;
}

/** How many of a batch are alive (round 173; 64.2): those that came up less those lost, potted up or not; null when none is recorded as up. */
export const batchAlive = (germinated: number | undefined, lost: number | undefined): number | null => (germinated && germinated > 0 ? Math.max(0, germinated - (lost ?? 0)) : null);

/**
 * The setting, by one space's kind and whether it is indoors. Kept for a report read before round 173; a report is now
 * made with `settingAlong`, which walks up the space's path.
 */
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
  // Round 173 (64.4): a plant's age is said only where its log holds a dated line up to the day written. An acquisition
  // date typed into a record made a minute ago is the grower's word, kept as "Since"; it is not a record of eleven years.
  const logged = ev.some((e) => /^\d{4}-\d{2}-\d{2}$/.test(e.d ?? '') && e.d <= x.written);
  const aged = !!start && (!!x.batch || logged);
  // Round 173: the grower's choice, else the space's path; never a guess ('indoors' stood in where the record could not say).
  // Null when neither says: the form asks before a preview, and `checkReport` refuses a report without one.
  const setting = (x.setting ?? settingAlong(x.path ?? (x.space ? [x.space] : []))) as Setting;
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
    status: { state: x.kind === 'loss' ? 'lost' : 'alive', ...(aged ? { ageMonths: months(start, x.kind === 'loss' ? (x.lostOn ?? x.written) : x.written) } : {}) },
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
    // Round 173 (64.2): alive is what came up less what was lost; with nothing recorded as up, no count at all.
    const c = x.kind === 'loss' ? { lost: x.batch.lost || undefined, of: x.batch.count } : { alive: batchAlive(x.batch.germinated, x.batch.lost) ?? undefined };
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
  // Round 173 (64.3): and what the log holds, its first and last dated lines and how many there are, so a record made
  // a minute ago with an old acquisition date says "no log yet", and an imported history keeps its span.
  if (out('evidence')) {
    const dated = ev.filter((e) => /^\d{4}-\d{2}-\d{2}$/.test(e.d ?? '') && e.d <= x.written).map((e) => e.d).sort();
    const waterings = ev.filter((e) => e.t === 'water' && e.d <= x.written).length;
    const repots = ev.filter((e) => e.t === 'repot' && e.d <= x.written).length;
    r.evidence = { lines: dated.length, ...(dated.length ? { first: dated[0].slice(0, 7), last: dated[dated.length - 1].slice(0, 7) } : {}), ...(waterings ? { waterings } : {}), ...(repots ? { repots } : {}), ...(x.photos ? { photos: x.photos } : {}) };
  }
  if (x.kind === 'loss' && x.cause) r.cause = x.cause;
  if (x.words?.trim()) r.words = x.words.trim().slice(0, 1500);
  if (x.photo) r.photo = { month: x.photo.month, ...(x.photo.caption?.trim() ? { caption: x.photo.caption.trim().slice(0, 80) } : {}) };
  return r;
}
