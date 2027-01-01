/**
 * A grower's guide (round 139 made it, as a report; round 458 calls it a guide wherever a person reads it, and keeps
 * `Report` in the code, the addresses of the API and the stored files): one JSON document and, optionally, one photograph, built from an
 * allow-list. Nothing reaches it except the fields below, each checked by `checkReport`, which the device runs before
 * a preview and the server runs on every post (round 140): a document with any other field, or a field out of its shape
 * or its limits, is refused, naming the field.
 *
 * Never in a report: a town or coordinates, a plant's or batch's number, a source, a price, the grower's notes, any
 * other plant (`NEVER`). The grower's name is not in the document: it is the grower's, on the server.
 *
 * A chip the grower leaves out is absent, never present and empty. A missing field reads "not recorded" or "not said"
 * wherever it would show (rule 2). Temperatures in °C. Pure.
 */
import { ALLOWED, NEVER } from './report-lists';
import { CAUSES, CLIMATE_SETTINGS, RAISED, SETTINGS, SUNS, SUN_SETTINGS, WATERS, type Cause, type Raised, type Setting, type Sun, type Water } from './report-terms';
export * from './report-terms';

/**
 * The format's version. 2 since round 161 (the look hand-off's 55 e): a report from the record may carry three whole
 * numbers more, `evidence` (waterings, repots, photographs). A report of format 1, posted before, is still read and still
 * accepted; it has no evidence and its card shows no line for it.
 *
 * 3 since round 187 (the review hand-off's 65, decision 9): what growers ask each other. A batch's germination; the
 * waterings counted by month of the year across the whole record, in place of the middle of the last six gaps
 * (`watered`, read and accepted in formats 1 and 2 only); the dry months as their own field; the months it flowered and
 * in how many years; feeds in the last twelve months; a size then and now; the form, cultivar or field number, only if
 * the grower ticks it; the month of a loss; the water, a mount, the sun; the grower's zone or climate class in every
 * setting, as they state it.
 *
 * 4 since round 406: the form asks two questions in two boxes, so a report may hold two texts: `words`, what the grower
 * does that the habitat's figures would not suggest, and `wrong`, what went wrong or was lost. And `stoodMonths`, how long
 * the plant has stood in its setting, as the grower answers it. A report of formats 1 to 3 has its one text in `words`,
 * whatever it is about, and is read and accepted as before.
 *
 * 5 since round 411, before any report was posted. A setting that moves with the seasons (`seasons`). The water and the
 * light in the grower's own words (`waterWords`, `lightWords`). `asked`: 'how', where the species' page has no habitat
 * climate and the first box asked how they grow it, so the card sets the words under the question they answer. What
 * covered the plant on its coldest night (`cold.cameThrough.cover`). And `entry`, on a report from memory written from a
 * plant's or batch's own page whose log is too thin to be called a record (`logEarns`, ./from-record): its month and its
 * space are the entry's own, and are said so.
 *
 * 6 since round 458, still before any was posted: reports and guides are one thing, the guide. How it spends the winter
 * (`winterWords`) and tips for a beginner (`tips`), in the grower's words; how many plants it speaks of (`plants`); a plant
 * its grower no longer has (`status.state` 'gone'), which is neither alive nor lost; `genusOthers`, that they grow the other
 * species of the genus the same way; and a first flower counted from the month the plant was got (`flowered.gotMonths`),
 * its age (`ageMonths`) only where the day of sowing is known. Its `words` answer "How has it gone?" in
 * 300 characters, the card's first words, so it holds no `asked`.
 */
export const REPORT_FORMAT = 6;
export const FORMATS = [1, 2, 3, 4, 5, 6] as const;
export const LICENCE = 'CC-BY-4.0';

export type ReportKind = 'growing' | 'loss';
export type Basis = 'record' | 'memory';
export type Subject = 'plant' | 'batch';
/** Round 187: what a size is measured as, as the record's Measured lines hold it ($lib/db/types MEASURES). */
export const SIZE_METRICS = ['diam', 'h', 'spread', 'caudex', 'heads', 'leaves'] as const;
export type SizeMetric = (typeof SIZE_METRICS)[number];

/** A draft as the server takes it (round 173): "d" and 10 to 20 symbols of the grower alphabet (`$lib/growers/key`), so never a record's id, which is longer and holds the device's id. */
export const DRAFT_SHAPE = /^d[abcdefghjkmnpqrstvwxyz23456789]{10,20}$/;
export const LIMITS = { words: 1500, caption: 80, cause: 40, draft: 40, name: 120, key: 40, /** Round 411: the water and the light, in the grower's words; round 458: and the winter. */ short: 200, /** Round 458: "How has it gone?", two or three sentences; format 6's `words`. */ gone: 300, tips: 500, plants: 10_000, cover: 60 } as const;

export interface Report {
  format: 1 | 2 | 3 | 4 | 5 | 6;
  draft: string;
  kind: ReportKind;
  basis: Basis;
  subject: Subject;
  species: { key: string; name: string };
  written: string;
  setting: Setting;
  /** Round 406: whole months it has stood in that setting, as the grower answers; never worked out from the record. */
  stoodMonths?: number;
  hemisphere: 'north' | 'south';
  climate?: { koppen?: string; usda?: string };
  raised?: Raised;
  since?: string;
  /** Round 411: from memory, and its month, pot and space are those of the plant's or batch's own entry in the app. */
  entry?: true;
  count?: { alive?: number; lost?: number; of?: number };
  /** Round 458: how many plants it speaks of, as its grower says; a batch's are its `count`. Of several plants some of which died, `count` says how many (the reviewer's reply 155). */
  plants?: number;
  /** Round 187: `lostMonth`, the month a loss happened, YYYY-MM. Round 458: 'gone', no longer theirs: neither alive nor lost. */
  status: { state: 'alive' | 'lost' | 'gone'; ageMonths?: number; lostMonth?: string };
  light?: { hours?: number; ppfd?: number };
  /** Formats 1 and 2 only: the middle of the last six gaps on the day written. Read, never made since round 187. */
  watered?: { medianDays: number; gaps: number; dryMonths?: number[] };
  /** Round 187 (65.8): waterings counted by month of the year over the whole record, January first, and the months of its first and last. */
  waterings?: { byMonth: number[]; from: string; to: string };
  /** Round 187: the months kept dry, the plant's own rest months, else its space's, else as the grower states them. */
  dryMonths?: number[];
  /** Round 187 (65.1): a batch's germination: sown, how many came up, the days to the first and the last, how treated, bottom heat, covered. */
  germination?: { sown?: number; up?: number; firstDay?: number; lastDay?: number; treatment?: string; bottomHeat?: boolean; covered?: boolean };
  /** Round 187 (65.10): feeds in the twelve months up to the day written. */
  fed?: { lastYear: number };
  /** Round 187: one measure, its first and its latest reading in the record, with their months. */
  size?: { metric: SizeMetric; first: number; firstOn: string; last: number; lastOn: string };
  /** Round 187: the cultivar or the collector's field number, only where the grower ticks it; never the plant's own number. */
  form?: { cultivar?: string; field?: string };
  /** Round 187: the water it is given, a mount or no medium, the sun (outdoors and under glass), each as the grower states it. */
  water?: Water;
  mounted?: true;
  sun?: { kind: Sun; pct?: number };
  /** Round 411: how often they water it, in summer and in winter, and where its light comes from, in their own words. */
  waterWords?: string;
  lightWords?: string;
  /** Round 458: how it spends the winter, how cold and how dry, in their words. */
  winterWords?: string;
  cold?: { cameThrough?: { lowC: number; roots?: string; outcome?: string; /** Round 411. */ cover?: string }; floorC?: number };
  /** Round 187: and the months it has flowered in, with how many years they span. */
  /** Round 458: `gotMonths`, its first flower counted from the month it was got; `ageMonths` from the day it was sown. */
  flowered?: { ageMonths?: number; gotMonths?: number; months?: number[]; years?: number };
  medium?: { step: string; pct?: number; parts?: string[]; other?: string; pot?: string; why?: string };
  cause?: Cause | { other: string };
  words?: string;
  /** Round 411: 'how' where the first box asked how they grow it, and what happened (round 424: on every plant); absent, it asked what the habitat's figures would not suggest. */
  asked?: 'how';
  /** Round 406: what went wrong, or what they lost, in its own box. */
  wrong?: string;
  /** Round 458: their tips for someone starting out. */
  tips?: string;
  /** Round 458: they grow the other species of its genus the same way: shown on the genus's page too, marked as written about this one. */
  genusOthers?: number;
  photo?: { month: string; caption?: string };
  /** Format 2 (round 161): counts from the plant's record on the day written, each only where it is one or more. */
  /** Round 173: and the log's dated lines, how many (`lines`) and the months of the first and the last. */
  evidence?: { lines?: number; first?: string; last?: string; waterings?: number; repots?: number; photos?: number };
  licence: typeof LICENCE;
}

export { ALLOWED, NEVER };
/** Round 187: the fields new in format 3; a document of an older format holding one is refused. */
export const FORMAT_3: readonly (keyof Report)[] = ['waterings', 'dryMonths', 'germination', 'fed', 'size', 'form', 'mounted', 'water', 'sun'];
/** Round 406: the fields new in format 4. */
export const FORMAT_4: readonly (keyof Report)[] = ['wrong', 'stoodMonths'];
/** Round 411: the fields new in format 5. */
export const FORMAT_5: readonly (keyof Report)[] = ['waterWords', 'lightWords', 'asked', 'entry'];
/** Round 458: the fields new in format 6. */
export const FORMAT_6: readonly (keyof Report)[] = ['winterWords', 'tips', 'plants', 'genusOthers'];

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const isDay = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
const isMonth = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(v);
const isInt = (v: unknown, lo: number, hi: number): v is number => typeof v === 'number' && Number.isInteger(v) && v >= lo && v <= hi;
const isNum = (v: unknown, lo: number, hi: number): v is number => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
const isText = (v: unknown, max: number): v is string => typeof v === 'string' && v.trim().length > 0 && v.length <= max && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v);
const oneOf = <T extends string>(v: unknown, list: readonly T[]): v is T => typeof v === 'string' && (list as readonly string[]).includes(v);

const STEPS = ['all', 'most', 'half', 'some', 'none'] as const;
const PARTS = ['pumice', 'lava', 'grit', 'sand', 'perlite', 'akadama', 'kanuma', 'clay', 'zeolite', 'vermiculite', 'limestone', 'bark', 'coir', 'peat', 'loam', 'leafmould', 'compost', 'sphagnum'] as const;

/** Only the keys named, each checked; any other key refused by name. */
function shape(where: string, v: unknown, keys: Record<string, (x: unknown) => boolean>, required: readonly string[] = []): string | null {
  if (!isObj(v)) return `${where} is not an object`;
  for (const k of Object.keys(v)) if (!(k in keys)) return `${where}.${k} is not a field a guide may hold`;
  for (const k of required) if (!(k in v)) return `${where}.${k} is missing`;
  for (const [k, ok] of Object.entries(keys)) if (k in v && !ok(v[k])) return `${where}.${k} is not as a guide holds it`;
  return null;
}

/**
 * The document checked against the allow-list and the limits. `{ ok: true }`, or the first field that is wrong, named.
 * An empty object, array or string where a field would be is refused: a chip left out is absent.
 */
export function checkReport(doc: unknown): { ok: true; report: Report } | { ok: false; field: string; why: string } {
  const bad = (field: string, why: string) => ({ ok: false as const, field, why });
  if (!isObj(doc)) return bad('', 'a guide is one JSON object');
  for (const k of Object.keys(doc)) if (!(ALLOWED as readonly string[]).includes(k)) return bad(k, `${k} is not a field a guide may hold`);
  const d = doc as Record<string, unknown>;
  if (!(FORMATS as readonly unknown[]).includes(d.format)) return bad('format', `the format is ${FORMATS.join(' or ')}`);
  // Round 173 (the review hand-off's 64.3): a draft is a keyed hash or a random id, never a record's id, which holds the
  // device's id and the millisecond the record was made.
  if (!isText(d.draft, LIMITS.draft) || !DRAFT_SHAPE.test(d.draft as string)) return bad('draft', 'the draft id is "d" and 10 to 20 letters and digits of the grower alphabet, never the id of a record');
  if (!oneOf(d.kind, ['growing', 'loss'])) return bad('kind', 'growing or loss');
  if (!oneOf(d.basis, ['record', 'memory'])) return bad('basis', 'record or memory');
  if (!oneOf(d.subject, ['plant', 'batch'])) return bad('subject', 'plant or batch');
  const sp = shape('species', d.species, { key: (x) => isText(x, LIMITS.key) && /^[a-z]\d+$/.test(x as string), name: (x) => isText(x, LIMITS.name) }, ['key', 'name']);
  if (sp) return bad('species', sp);
  if (!isDay(d.written)) return bad('written', 'a day, YYYY-MM-DD');
  if (!oneOf(d.setting, SETTINGS.map((s) => s.k))) return bad('setting', 'one of the settings');
  if (d.setting === 'seasons' && (d.format as number) < 5) return bad('setting', "a setting that moves with the seasons is format 5's");
  if (!oneOf(d.hemisphere, ['north', 'south'])) return bad('hemisphere', 'north or south');
  if ('climate' in d) {
    // Round 187 (65.2): every setting from format 3; formats 1 and 2 as they were.
    if ((d.format as number) < 3 && !CLIMATE_SETTINGS.has(d.setting as Setting)) return bad('climate', 'only outdoors, in a greenhouse or a cold frame');
    const c = shape('climate', d.climate, { koppen: (x) => typeof x === 'string' && /^[A-E][A-Za-z]{0,2}$/.test(x), usda: (x) => typeof x === 'string' && /^(?:[1-9]|1[0-3])[ab]?$/.test(x) });
    if (c) return bad('climate', c);
    if (!Object.keys(d.climate as object).length) return bad('climate', 'an empty climate is left out, not sent');
  }
  if ('raised' in d && !oneOf(d.raised, RAISED.map((r) => r.k))) return bad('raised', 'one of the ways of raising');
  if ('since' in d && !isMonth(d.since)) return bad('since', 'a month, YYYY-MM');
  if ('count' in d) {
    const c = shape('count', d.count, { alive: (x) => isInt(x, 0, 10_000), lost: (x) => isInt(x, 1, 10_000), of: (x) => isInt(x, 1, 10_000) });
    if (c) return bad('count', c);
    const n = d.count as { alive?: number; lost?: number; of?: number };
    if (!Object.keys(n).length) return bad('count', 'an empty count is left out, not sent');
    if (n.lost != null && (n.of == null || n.lost > n.of)) return bad('count', 'lost is of a number at least as large');
  }
  const st = shape('status', d.status, { state: (x) => oneOf(x, ['alive', 'lost', 'gone']), ageMonths: (x) => isInt(x, 0, 1200), lostMonth: isMonth }, ['state']);
  if (st) return bad('status', st);
  if ((d.status as { state: string }).state === 'gone' && (d.format as number) < 6) return bad('status', "a plant its grower no longer has is format 6's");
  if ((d.status as { lostMonth?: string }).lostMonth != null && ((d.format as number) < 3 || d.kind !== 'loss')) return bad('status', "the month lost is a lost plant's, format 3");
  for (const k of FORMAT_3) if (k in d && (d.format as number) < 3) return bad(k, `${k} is format 3's`);
  for (const k of FORMAT_4) if (k in d && (d.format as number) < 4) return bad(k, `${k} is format 4's`);
  for (const k of FORMAT_5) if (k in d && (d.format as number) < 5) return bad(k, `${k} is format 5's`);
  for (const k of FORMAT_6) if (k in d && (d.format as number) < 6) return bad(k, `${k} is format 6's`);
  if ('plants' in d && !isInt(d.plants, 1, LIMITS.plants)) return bad('plants', 'how many plants is a whole number from 1');
  // The reviewer's reply 155: of several plants, how many are alive; where all died it is a loss, and nothing is counted.
  if ('count' in d && 'plants' in d) {
    const n = d.count as { alive?: number; lost?: number; of?: number };
    if ((d.status as { state: string }).state !== 'alive' || !n.alive || n.of !== d.plants || n.alive + (n.lost ?? 0) !== n.of) return bad('count', 'of several plants still growing, how many are alive and how many died, adding up to how many there are');
  }
  if ('genusOthers' in d && d.kind === 'loss') return bad('genusOthers', 'a plant that died is no way to grow the rest of its genus');
  if ('genusOthers' in d && !isInt(d.genusOthers, 1, 2000)) return bad('genusOthers', 'how many other species is a whole number from 1, or left out');
  if ('entry' in d && (d.entry !== true || d.basis !== 'memory')) return bad('entry', 'true, on a guide from memory, or left out');
  if ('asked' in d && (d.asked !== 'how' || !('words' in d))) return bad('asked', "'how', with the words it asked for, or left out");
  if ('stoodMonths' in d && !isInt(d.stoodMonths, 1, 1200)) return bad('stoodMonths', 'how long it has stood there is one month to a hundred years');
  if ((d.kind === 'loss') !== ((d.status as { state: string }).state === 'lost')) return bad('status', 'a plant that died is said as lost, and no other is');
  if ('light' in d) { const l = shape('light', d.light, { hours: (x) => isNum(x, 0, 24), ppfd: (x) => isNum(x, 0, 3000) }); if (l || !Object.keys(d.light as object).length) return bad('light', l ?? 'an empty light is left out'); }
  if ('watered' in d && (d.format as number) >= 3) return bad('watered', 'format 3 counts waterings by month (waterings)');
  if ('watered' in d) { const w = shape('watered', d.watered, { medianDays: (x) => isNum(x, 0.5, 365), gaps: (x) => isInt(x, 3, 10_000), dryMonths: (x) => Array.isArray(x) && x.length > 0 && x.length <= 12 && x.every((m) => isInt(m, 1, 12)) }, ['medianDays', 'gaps']); if (w) return bad('watered', w); }
  if ('cold' in d) {
    const c = shape('cold', d.cold, { cameThrough: (x) => !shape('cameThrough', x, { lowC: (y) => isNum(y, -60, 50), roots: (y) => oneOf(y, ['dry', 'damp', 'wet']), outcome: (y) => oneOf(y, ['unharmed', 'marked', 'diedback']), cover: (y) => isText(y, LIMITS.cover) }, ['lowC']), floorC: (x) => isNum(x, -50, 50) });
    if (c || !Object.keys(d.cold as object).length) return bad('cold', c ?? 'an empty cold is left out');
    if ((d.cold as { cameThrough?: { cover?: unknown } }).cameThrough?.cover != null && (d.format as number) < 5) return bad('cold', "what covered it is format 5's");
  }
  const monthList = (x: unknown) => Array.isArray(x) && x.length > 0 && x.length <= 12 && x.every((m) => isInt(m, 1, 12)) && new Set(x).size === x.length;
  if ('flowered' in d) {
    const f = shape('flowered', d.flowered, { ageMonths: (x) => isInt(x, 0, 1200), gotMonths: (x) => isInt(x, 0, 1200), months: monthList, years: (x) => isInt(x, 1, 200) });
    if (f) return bad('flowered', f);
    const fl = d.flowered as { ageMonths?: unknown; gotMonths?: unknown; months?: unknown; years?: unknown };
    if (fl.gotMonths != null && (d.format as number) < 6) return bad('flowered', "a first flower counted from when it was got is format 6's");
    if (fl.gotMonths != null && fl.ageMonths != null) return bad('flowered', 'counted from the day it was sown or from the day it was got, not both');
    if ((fl.months != null || fl.years != null) && (d.format as number) < 3) return bad('flowered', "its months are format 3's");
    // From the record the months go with the years they span; from memory (round 189, 65.4) the months alone, as said.
    if (d.basis === 'record' && (fl.years != null) !== (fl.months != null)) return bad('flowered', 'the months and the years they span go together');
    if (d.basis === 'memory' && fl.years != null) return bad('flowered', 'the years are counted from a log');
  }
  if ('waterings' in d) {
    if (d.basis !== 'record') return bad('waterings', "counts by month are a guide from the log's");
    const w = shape('waterings', d.waterings, { byMonth: (x) => Array.isArray(x) && x.length === 12 && x.every((n) => isInt(n, 0, 100_000)) && x.some((n) => n > 0), from: isMonth, to: isMonth }, ['byMonth', 'from', 'to']);
    if (w) return bad('waterings', w);
    if ((d.waterings as { from: string; to: string }).from > (d.waterings as { to: string }).to) return bad('waterings', 'from is not after to');
  }
  if ('dryMonths' in d && !monthList(d.dryMonths)) return bad('dryMonths', 'months 1 to 12, each once');
  if ('germination' in d) {
    if (d.subject !== 'batch') return bad('germination', "germination is a batch's");
    const g = shape('germination', d.germination, { sown: (x) => isInt(x, 1, 100_000), up: (x) => isInt(x, 0, 100_000), firstDay: (x) => isInt(x, 0, 3650), lastDay: (x) => isInt(x, 0, 3650), treatment: (x) => isText(x, 60), bottomHeat: (x) => typeof x === 'boolean', covered: (x) => typeof x === 'boolean' });
    if (g || !Object.keys(d.germination as object).length) return bad('germination', g ?? 'an empty germination is left out');
    const ge = d.germination as { sown?: number; up?: number; firstDay?: number; lastDay?: number };
    if (ge.up != null && ge.sown != null && ge.up > ge.sown) return bad('germination', 'no more up than sown');
    if (ge.firstDay != null && ge.lastDay != null && ge.firstDay > ge.lastDay) return bad('germination', 'the first day is not after the last');
  }
  if ('fed' in d) { if (d.basis !== 'record') return bad('fed', "feeds counted are a guide from the log's"); const f = shape('fed', d.fed, { lastYear: (x) => isInt(x, 1, 1000) }, ['lastYear']); if (f) return bad('fed', f); }
  if ('size' in d) {
    if (d.basis !== 'record') return bad('size', "a size then and now is a guide from the log's");
    const z = shape('size', d.size, { metric: (x) => oneOf(x, SIZE_METRICS), first: (x) => isNum(x, 0, 100_000), firstOn: isMonth, last: (x) => isNum(x, 0, 100_000), lastOn: isMonth }, ['metric', 'first', 'firstOn', 'last', 'lastOn']);
    if (z) return bad('size', z);
    if ((d.size as { firstOn: string }).firstOn > (d.size as { lastOn: string }).lastOn) return bad('size', 'then is not after now');
  }
  if ('form' in d) { const f = shape('form', d.form, { cultivar: (x) => isText(x, 80), field: (x) => isText(x, 40) }); if (f || !Object.keys(d.form as object).length) return bad('form', f ?? 'an empty form is left out'); }
  if ('water' in d && !oneOf(d.water, WATERS.map((w) => w.k))) return bad('water', 'rain, RO, tap or well');
  if ('mounted' in d && d.mounted !== true) return bad('mounted', 'true, or left out');
  if ('mounted' in d && 'medium' in d) return bad('mounted', 'mounted or no medium, or a medium: not both');
  if ('sun' in d) {
    if (!SUN_SETTINGS.has(d.setting as Setting)) return bad('sun', 'only outdoors, in a greenhouse, a cold frame or outside in summer');
    const s = shape('sun', d.sun, { kind: (x) => oneOf(x, SUNS.map((y) => y.k)), pct: (x) => isInt(x, 1, 99) }, ['kind']);
    if (s) return bad('sun', s);
    if ((d.sun as { pct?: number; kind: string }).pct != null && (d.sun as { kind: string }).kind !== 'shade') return bad('sun', "a percentage is shade cloth's");
  }
  if ('medium' in d) {
    const m = shape('medium', d.medium, { step: (x) => oneOf(x, STEPS), pct: (x) => isInt(x, 0, 100), parts: (x) => Array.isArray(x) && x.length > 0 && x.length <= PARTS.length && x.every((p) => oneOf(p, PARTS)), other: (x) => isText(x, 40), pot: (x) => isText(x, 60), why: (x) => isText(x, 140) }, ['step']);
    if (m) return bad('medium', m);
  }
  if ('cause' in d) {
    if (d.kind !== 'loss') return bad('cause', 'a cause is a lost plant\'s');
    const c = d.cause;
    if (!(oneOf(c, CAUSES.map((x) => x.k)) || !shape('cause', c, { other: (x) => isText(x, LIMITS.cause) }, ['other']))) return bad('cause', 'one of the causes, or a short word of the grower\'s own');
  }
  for (const k of ['words', 'wrong'] as const) { const most = k === 'words' && (d.format as number) >= 6 ? LIMITS.gone : LIMITS.words; if (k in d && !isText(d[k], most)) return bad(k, `plain text, ${most} characters at most`); }
  if ('tips' in d && !isText(d.tips, LIMITS.tips)) return bad('tips', `plain text, ${LIMITS.tips} characters at most`);
  for (const k of ['waterWords', 'lightWords', 'winterWords'] as const) if (k in d && !isText(d[k], LIMITS.short)) return bad(k, `plain text, ${LIMITS.short} characters at most`);
  if ('photo' in d) { const p = shape('photo', d.photo, { month: isMonth, caption: (x) => isText(x, LIMITS.caption) }, ['month']); if (p) return bad('photo', p); }
  if ('evidence' in d) {
    if ((d.format as number) < 2) return bad('evidence', 'the counts are format 2\'s');
    if (d.basis !== 'record') return bad('evidence', 'the counts are a guide from the log\'s');
    const month = (x: unknown) => typeof x === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(x);
    const e = shape('evidence', d.evidence, { lines: (x) => isInt(x, 0, 1_000_000), first: month, last: month, waterings: (x) => isInt(x, 1, 100_000), repots: (x) => isInt(x, 1, 10_000), photos: (x) => isInt(x, 1, 100_000) });
    if (e || !Object.keys(d.evidence as object).length) return bad('evidence', e ?? 'empty counts are left out, not sent');
    // Round 173: the log's span is its first and last line's months, both or neither, and only with lines to span.
    const ev = d.evidence as { lines?: number; first?: string; last?: string };
    if ((ev.first == null) !== (ev.last == null) || (ev.first != null && (!ev.lines || ev.first > ev.last!))) return bad('evidence', 'the log\'s first and last months go together, first not after last, with its lines');
    // Round 411: a record is a log of two days or more; one line, or none, is written from memory.
    if ((d.format as number) >= 5 && ev.lines != null && ev.lines < 2) return bad('evidence', 'a guide from the log has lines on two days or more in it');
  }
  if (d.licence !== LICENCE) return bad('licence', `the licence is ${LICENCE}`);
  return { ok: true, report: d as unknown as Report };
}
