/**
 * A grower's report built from the record (round 139; GROWERS rounds 33 a and 38). Each chip is read from the plant, its
 * lines and its space by a fixed rule, or left out; the grower may leave out any chip (`leaveOut`), and a chip left out is
 * absent from the document, never present and empty. What is never in a report is never read into it: the plant's town
 * or coordinates, its number, its source and price, its notes, and any other plant. Pure.
 */
import { inPots, type Accession, type Location, type PlantEvent, type Sowing } from '$lib/db/types';
import { cameThrough } from '$core/cold';
import { fromFlat, isSet, stepOf } from '$core/medium';
import { raisedWords, sinceWords } from './card';
import { CAUSES } from './report-terms';
import { LICENCE, REPORT_FORMAT, SIZE_METRICS, type Cause, type Raised, type Report, type Setting, type SizeMetric } from './report';

/** Round 187: `watered` is the waterings by month; `germination`, `fed`, `size` and `form` are new; `form` is left out unless the grower ticks it (`FORM_OPT_IN`). */
export type Chip = 'raised' | 'since' | 'count' | 'setting' | 'light' | 'watered' | 'dryMonths' | 'floor' | 'coldest' | 'flowered' | 'medium' | 'evidence' | 'germination' | 'fed' | 'size' | 'form';
/** The chips a report leaves out until the grower ticks them: the cultivar or field number names one plant more nearly. */
export const FORM_OPT_IN: ReadonlySet<Chip> = new Set(['form']);

const isDayed = (d: string | null | undefined): d is string => /^\d{4}-\d{2}-\d{2}$/.test(d ?? '');
/**
 * Round 424: a line the importer wrote from a sheet: the last watering and the last repotting a spreadsheet gives, and the
 * last watering given for the whole sheet. Known by the note it wrote (src/lib/import/commit.ts), which the grower may
 * change, and the line is then their own.
 */
export const fromSheet = (e: { note?: string | null }): boolean => /^(?:into .+, )?as given in the imported sheet$|^as given when the plant was imported$/.test(e.note?.trim() ?? '');
/** The log's dated lines up to a day, the acquisition's own line not one of them (round 411), nor a sheet's (round 424). */
const logLines = (events: readonly PlantEvent[], written: string) => events.filter((e) => !fromSheet(e) && !(e as { _deleted?: boolean })._deleted && e.t !== 'acquire' && isDayed(e.d) && e.d <= written);
/**
 * Round 411: "From their record" is earned. One line of a spreadsheet with an acquired date gave "From their record: log of
 * May 2015" where nothing had been logged. A log is lines on two different days or more, the acquisition not counted;
 * with less, the report is from memory, and what the entry gives (its month, its space) is said as the entry's own.
 * Round 424: nor does a sheet's line count: a list with a last watering and a last repotting made every plant on it a
 * "record" the moment it was imported. The counts that stand behind a report leave them out too.
 */
export const logEarns = (events: readonly PlantEvent[], written: string): boolean => new Set(logLines(events, written).map((e) => e.d)).size >= 2;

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
  /** The grower's site's zone or climate class as the grower stated it, kept with their name (round 187; 65.2): every setting. */
  climate?: { koppen?: string; usda?: string } | null;
  /** Round 187: the chips the grower ticked in, of those left out until ticked (`FORM_OPT_IN`). */
  optIn?: ReadonlySet<Chip>;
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

/**
 * Round 431 (an outside review): "plant" is the add form's own default, so a gift was titled "bought as a plant". A plant is said
 * to be bought only where its price is written, a figure over nothing; the price itself is in no report.
 */
const priced = (p: string | null | undefined): boolean => /[1-9]/.test(p ?? '') && !/\b(?:free|gift|given|swap(?:ped)?|traded?|exchanged?)\b/i.test(p!);
/** How it was raised, by the record's own words: the batch's method, the plant's source form and how it was taken. A bulbil is no cutting, and the report has no word for one: nothing is said (round 431). */
export function raisedOf(plant: Accession | undefined, batch: Sowing | undefined): Raised | null {
  const m = batch?.method;
  if (m) return m === 'seed' || m === 'spore' ? m : m === 'graft' ? 'graft' : m === 'division' ? 'division' : m === 'offset' ? 'offset' : m === 'bulbil' ? null : 'cutting';
  if (!plant) return null;
  if (plant.motherHow === 'offset' || plant.motherHow === 'division') return plant.motherHow;
  if (plant.motherHow) return plant.motherHow === 'bulbil' ? null : 'cutting';
  switch (plant.sourceForm) {
    case 'seed': case 'seedling': return 'seed';
    case 'sporeling': return 'spore'; // round 432
    case 'cutting': return 'cutting';
    case 'graft': return 'graft';
    case 'plant': return priced(plant.price) ? 'bought' : null;
    default: return null;
  }
}

/** Round 187: dated days counted by month of the year, January first. */
export function byMonth(days: readonly string[]): number[] {
  const m = new Array<number>(12).fill(0);
  for (const d of days) { const k = Number(d.slice(5, 7)); if (k >= 1 && k <= 12) m[k - 1] += 1; }
  return m;
}

/** Round 187: the measure read most often in the record (two readings or more, in different months), its first and latest. */
export function sizeOf(ev: readonly PlantEvent[], written: string): Report['size'] | null {
  const by = new Map<SizeMetric, Array<{ d: string; v: number }>>();
  for (const e of ev) {
    if (e.t !== 'measure' || !e.measures || !/^\d{4}-\d{2}-\d{2}$/.test(e.d ?? '') || e.d > written) continue;
    for (const [k, v] of Object.entries(e.measures)) if ((SIZE_METRICS as readonly string[]).includes(k) && Number.isFinite(v) && v >= 0) (by.get(k as SizeMetric) ?? by.set(k as SizeMetric, []).get(k as SizeMetric)!).push({ d: e.d, v });
  }
  const best = [...by].filter(([, xs]) => new Set(xs.map((x) => x.d.slice(0, 7))).size >= 2).sort((a, b) => b[1].length - a[1].length || SIZE_METRICS.indexOf(a[0]) - SIZE_METRICS.indexOf(b[0]))[0];
  if (!best) return null;
  const xs = best[1].sort((a, b) => (a.d < b.d ? -1 : 1));
  const f = xs[0], l = xs[xs.length - 1];
  return { metric: best[0], first: f.v, firstOn: f.d.slice(0, 7), last: l.v, lastOn: l.d.slice(0, 7) };
}

export function fromRecord(x: RecordInput): Report {
  const out = (c: Chip) => !x.leaveOut?.has(c) && (!FORM_OPT_IN.has(c) || !!x.optIn?.has(c));
  const subject = x.batch ? 'batch' : 'plant';
  const start = dayOf(x.batch?.sown ?? x.plant?.acquired);
  const ev = x.events.filter((e) => !(e as { _deleted?: boolean })._deleted);
  const earned = logEarns(ev, x.written);
  // Round 173 (64.4): a plant's age is said only where its log is one (round 411: `logEarns`). An acquisition
  // date typed into a record made a minute ago is the grower's word, kept as "Since"; it is not a record of eleven years.
  const aged = !!start && (!!x.batch || earned);
  // Round 173: the grower's choice, else the space's path; never a guess ('indoors' stood in where the record could not say).
  // Null when neither says: the form asks before a preview, and `checkReport` refuses a report without one.
  const setting = (x.setting ?? settingAlong(x.path ?? (x.space ? [x.space] : []))) as Setting;
  const r: Report = {
    format: REPORT_FORMAT,
    draft: x.draft,
    kind: x.kind,
    basis: earned ? 'record' : 'memory',
    ...(earned ? {} : { entry: true as const }),
    subject,
    species: { key: x.species.key, name: x.species.name },
    written: x.written,
    setting,
    hemisphere: x.hemisphere,
    status: { state: x.kind === 'loss' ? 'lost' : 'alive', ...(aged ? { ageMonths: months(start, x.kind === 'loss' ? (x.lostOn ?? x.written) : x.written) } : {}), ...(x.kind === 'loss' && dayOf(x.lostOn) ? { lostMonth: dayOf(x.lostOn)!.slice(0, 7) } : {}) },
    licence: LICENCE
  };
  if (x.climate) {
    const c = { ...(x.climate.koppen ? { koppen: x.climate.koppen } : {}), ...(x.climate.usda ? { usda: x.climate.usda } : {}) };
    if (Object.keys(c).length) r.climate = c;
  }
  const raised = raisedOf(x.plant, x.batch);
  if (raised && out('raised')) r.raised = raised;
  if (start && out('since')) r.since = start.slice(0, 7);
  if (x.batch && out('count')) {
    // Round 173 (64.2): alive is what came up less what was lost; with nothing recorded as up, no count at all.
    const c = x.kind === 'loss' ? { lost: x.batch.lost || undefined, of: (inPots(x.batch.method) ? x.batch.germinated : x.batch.count) || undefined } : { alive: batchAlive(x.batch.germinated, x.batch.lost) ?? undefined };
    const kept = Object.fromEntries(Object.entries(c).filter(([, v]) => typeof v === 'number'));
    if (Object.keys(kept).length) r.count = kept;
  }
  if (out('light') && x.space && (x.space.lightHours != null || x.space.ppfd != null)) r.light = { ...(x.space.lightHours != null ? { hours: x.space.lightHours } : {}), ...(x.space.ppfd != null ? { ppfd: x.space.ppfd } : {}) };
  // Round 187 (65.8): the waterings counted by month of the year over the whole record, with the months of the first and
  // the last, in place of the middle of the last six gaps on the day written, which was blind to the season. The dry
  // months are their own field, posted with or without waterings.
  const waterDays = ev.filter((e) => e.t === 'water' && !fromSheet(e) && /^\d{4}-\d{2}-\d{2}$/.test(e.d ?? '') && e.d <= x.written).map((e) => e.d).sort();
  if (earned && waterDays.length && out('watered')) r.waterings = { byMonth: byMonth(waterDays), from: waterDays[0].slice(0, 7), to: waterDays[waterDays.length - 1].slice(0, 7) };
  const dry = x.plant?.restMonths?.length ? x.plant.restMonths : x.space?.dryMonths?.length ? x.space.dryMonths : null;
  if (dry && out('dryMonths')) r.dryMonths = [...new Set(dry)].filter((m) => m >= 1 && m <= 12).sort((a, b) => a - b);
  if (x.batch && out('germination')) {
    // Round 187 (65.1): a batch's germination from its own record: sown, the highest count up, the days from sowing to
    // the first and to the last germination line, how treated, bottom heat and cover, each only where the record holds it.
    const g = ev.filter((e) => e.t === 'germinate' && /^\d{4}-\d{2}-\d{2}$/.test(e.d ?? '') && e.d <= x.written).sort((a, b) => (a.d < b.d ? -1 : 1));
    const sownOn = dayOf(x.batch.sown);
    const day = (d: string) => (sownOn ? Math.round((Date.parse(d) - Date.parse(sownOn)) / 86_400_000) : null);
    const first = g[0] ? day(g[0].d) : null, last = g.length ? day(g[g.length - 1].d) : null;
    const up = x.batch.germinated ?? g.reduce((m, e) => Math.max(m, e.n ?? 0), 0);
    const ge = {
      ...(x.batch.count > 0 && !inPots(x.batch.method) ? { sown: x.batch.count } : {}),
      ...(g.length || up ? { up: inPots(x.batch.method) ? up : Math.min(up, x.batch.count || up) } : {}),
      ...(first != null && first >= 0 ? { firstDay: first } : {}),
      ...(last != null && last >= 0 ? { lastDay: last } : {}),
      ...(x.batch.treatment?.trim() ? { treatment: x.batch.treatment.trim().slice(0, 60) } : {}),
      ...(x.batch.bottomHeatC != null ? { bottomHeat: x.batch.bottomHeatC > 0 } : {}),
      ...(x.batch.covered ? { covered: true } : {}) // round 442: an unticked box says nothing
    };
    if (Object.keys(ge).length) r.germination = ge;
  }
  const coldest = cameThrough(ev as never[]) as (PlantEvent & { lowC: number }) | null;
  const floor = x.space?.floorC;
  const cold = {
    ...(coldest && out('coldest') ? { cameThrough: { lowC: coldest.lowC, ...(coldest.roots ? { roots: coldest.roots } : {}), ...(coldest.outcome && coldest.outcome !== 'died' ? { outcome: coldest.outcome } : {}) } } : {}),
    ...(floor != null && out('floor') ? { floorC: floor } : {})
  };
  if (Object.keys(cold).length) r.cold = cold;
  const flowers = ev.filter((e) => e.t === 'flower' && /^\d{4}-\d{2}-\d{2}$/.test(e.d ?? '') && e.d <= x.written).sort((a, b) => (a.d < b.d ? -1 : 1));
  const flower = flowers[0];
  // Round 187 (65.10): and the months it has flowered in, with the years they were recorded in.
  if (flower && out('flowered')) r.flowered = { ...(start ? { ageMonths: months(start, flower.d) } : {}), months: [...new Set(flowers.map((e) => Number(e.d.slice(5, 7))))].sort((a, b) => a - b), ...(earned ? { years: new Set(flowers.map((e) => e.d.slice(0, 4))).size } : {}) };
  // Feeds in the twelve months up to the day written; a size, the measure most read, its first and latest readings.
  const yearAgo = `${Number(x.written.slice(0, 4)) - 1}${x.written.slice(4)}`;
  const feeds = ev.filter((e) => e.t === 'feed' && /^\d{4}-\d{2}-\d{2}$/.test(e.d ?? '') && e.d > yearAgo && e.d <= x.written).length;
  if (earned && feeds && out('fed')) r.fed = { lastYear: feeds };
  const size = sizeOf(ev, x.written);
  if (earned && size && out('size')) r.size = size;
  const cultivar = (x.plant?.cultivar ?? x.batch?.cultivar)?.trim(), field = (x.plant?.fieldNumber ?? x.batch?.fieldNumber)?.trim();
  if ((cultivar || field) && out('form')) r.form = { ...(cultivar ? { cultivar: cultivar.slice(0, 80) } : {}), ...(field ? { field: field.slice(0, 40) } : {}) };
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
  if (earned && out('evidence')) {
    const dated = logLines(ev, x.written).map((e) => e.d).sort();
    const waterings = ev.filter((e) => e.t === 'water' && !fromSheet(e) && e.d <= x.written).length;
    const repots = ev.filter((e) => e.t === 'repot' && !fromSheet(e) && e.d <= x.written).length;
    r.evidence = { lines: dated.length, ...(dated.length ? { first: dated[0].slice(0, 7), last: dated[dated.length - 1].slice(0, 7) } : {}), ...(waterings ? { waterings } : {}), ...(repots ? { repots } : {}), ...(x.photos ? { photos: x.photos } : {}) };
  }
  if (x.kind === 'loss' && x.cause) r.cause = x.cause;
  if (x.words?.trim()) r.words = x.words.trim().slice(0, 1500);
  if (x.photo) r.photo = { month: x.photo.month, ...(x.photo.caption?.trim() ? { caption: x.photo.caption.trim().slice(0, 80) } : {}) };
  return r;
}

/**
 * Round 411: what a report from a plant's or batch's own page already holds, in a few words, for the one line over its
 * closed fold: "acquired May 2015", "12 cm pot", "78 waterings". Read from the report as it stands, so a chip left out is
 * not in it; all of it is listed again in the preview.
 */
export function heldItems(r: Report, temp: (c: number) => string): string[] {
  const n = (x: number, one: string, many: string) => `${x.toLocaleString('en-GB')} ${x === 1 ? one : many}`;
  const pot = r.medium?.pot?.trim();
  const g = r.germination;
  return [
    sinceWords(r),
    r.raised ? raisedWords(r.raised) : null,
    g ? (g.up != null && g.sown != null ? `${g.up} of ${g.sown} up` : 'its germination') : null,
    r.count?.alive != null ? `${r.count.alive} alive` : r.count?.lost != null ? `${r.count.lost} of ${r.count.of} lost` : null,
    pot ? (/pot/i.test(pot) ? pot : /^\d+(?:[.,]\d+)?\s*(?:cm|mm|in|inch|inches|"|l|litres?)$/i.test(pot) ? `${pot} pot` : `pot ${pot}`) : r.medium ? 'its medium' : null,
    r.waterings ? n(r.waterings.byMonth.reduce((a, b) => a + b, 0), 'watering', 'waterings') : null,
    r.evidence?.repots ? n(r.evidence.repots, 'repot', 'repots') : null,
    r.cold?.cameThrough ? `a night of ${temp(r.cold.cameThrough.lowC)}` : null,
    r.cold?.floorC != null ? 'how cold the space gets' : null,
    r.light ? 'its light' : null,
    r.dryMonths ? 'its dry months' : null,
    r.flowered ? 'its flowering' : null,
    r.fed ? n(r.fed.lastYear, 'feed in the last year', 'feeds in the last year') : null,
    r.size ? 'its size then and now' : null,
    r.cause && typeof r.cause === 'string' ? `cause: ${CAUSES.find((c) => c.k === r.cause)?.label.toLowerCase() ?? r.cause}` : null,
    r.evidence?.photos ? `a count of ${n(r.evidence.photos, 'photograph', 'photographs')}` : null
  ].filter((x): x is string => !!x);
}
/** The line itself: the first four, and how many more there are, so none is left unsaid; null where the entry holds none. */
export function heldLine(items: readonly string[]): string | null {
  if (!items.length) return null;
  const more = items.length - 4;
  return `From your record: ${items.slice(0, 4).join(', ')}${more > 0 ? `, and ${more} more` : ''}.`;
}
