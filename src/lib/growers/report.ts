/**
 * A grower's report (round 139; GROWERS round 33 a): one JSON document and, optionally, one photograph, built from an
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
 */
export const REPORT_FORMAT = 3;
export const FORMATS = [1, 2, 3] as const;
export const LICENCE = 'CC-BY-4.0';

export type ReportKind = 'growing' | 'loss';
export type Basis = 'record' | 'memory';
export type Subject = 'plant' | 'batch';
export type Setting = 'outdoors' | 'greenhouse' | 'coldframe' | 'windowsill' | 'lights' | 'indoors';
export type Raised = 'seed' | 'cutting' | 'offset' | 'division' | 'graft' | 'bought';
export type Cause = 'rot' | 'pests' | 'cold' | 'heat' | 'dry' | 'rooted' | 'scorch' | 'unsure';
export type Water = 'rain' | 'ro' | 'tap' | 'well';
export type Sun = 'full' | 'part' | 'shade';
/** Round 187: what a size is measured as, as the record's Measured lines hold it ($lib/db/types MEASURES). */
export const SIZE_METRICS = ['diam', 'h', 'spread', 'caudex', 'heads', 'leaves'] as const;
export type SizeMetric = (typeof SIZE_METRICS)[number];

export const SETTINGS: ReadonlyArray<{ k: Setting; label: string; outside: boolean }> = [
  { k: 'outdoors', label: 'outdoors', outside: true },
  { k: 'greenhouse', label: 'in a greenhouse', outside: true },
  { k: 'coldframe', label: 'in a cold frame', outside: true },
  { k: 'windowsill', label: 'on a windowsill', outside: false },
  { k: 'lights', label: 'under lights', outside: false },
  { k: 'indoors', label: 'indoors', outside: false }
];
/**
 * The settings whose report may carry the sun (round 187): outdoors and under glass. Before round 187 these were also the
 * only settings that could carry the climate; the climate is now the grower's statement of their site's zone or class,
 * which tells a reader of a windowsill about winter light and heating too (65.2), so every setting may carry it.
 */
export const CLIMATE_SETTINGS: ReadonlySet<Setting> = new Set(SETTINGS.filter((s) => s.outside).map((s) => s.k));
export const SUN_SETTINGS = CLIMATE_SETTINGS;
export const WATERS: ReadonlyArray<{ k: Water; label: string }> = [
  { k: 'rain', label: 'rainwater' },
  { k: 'ro', label: 'RO or distilled' },
  { k: 'tap', label: 'tap water' },
  { k: 'well', label: 'well or borehole water' }
];
export const SUNS: ReadonlyArray<{ k: Sun; label: string }> = [
  { k: 'full', label: 'full sun' },
  { k: 'part', label: 'part shade' },
  { k: 'shade', label: 'under shade cloth' }
];
export const RAISED: ReadonlyArray<{ k: Raised; label: string }> = [
  { k: 'seed', label: 'from seed' },
  { k: 'cutting', label: 'from a cutting' },
  { k: 'offset', label: 'from an offset' },
  { k: 'division', label: 'from a division' },
  { k: 'graft', label: 'grafted' },
  { k: 'bought', label: 'bought as a plant' }
];
export const CAUSES: ReadonlyArray<{ k: Cause; label: string }> = [
  { k: 'rot', label: 'Rot' },
  { k: 'pests', label: 'Pests' },
  { k: 'cold', label: 'Cold' },
  { k: 'heat', label: 'Heat' },
  { k: 'dry', label: 'Too dry' },
  { k: 'rooted', label: 'Never rooted' },
  { k: 'scorch', label: 'Sun scorch' },
  { k: 'unsure', label: 'Not sure' }
];

/** A draft as the server takes it (round 173): "d" and 10 to 20 symbols of the grower alphabet (`$lib/growers/key`), so never a record's id, which is longer and holds the device's id. */
export const DRAFT_SHAPE = /^d[abcdefghjkmnpqrstvwxyz23456789]{10,20}$/;
export const LIMITS = { words: 1500, caption: 80, cause: 40, draft: 40, name: 120, key: 40 } as const;

export interface Report {
  format: 1 | 2 | 3;
  draft: string;
  kind: ReportKind;
  basis: Basis;
  subject: Subject;
  species: { key: string; name: string };
  written: string;
  setting: Setting;
  hemisphere: 'north' | 'south';
  climate?: { koppen?: string; usda?: string };
  raised?: Raised;
  since?: string;
  count?: { alive?: number; lost?: number; of?: number };
  /** Round 187: `lostMonth`, the month a loss happened, YYYY-MM. */
  status: { state: 'alive' | 'lost'; ageMonths?: number; lostMonth?: string };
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
  cold?: { cameThrough?: { lowC: number; roots?: string; outcome?: string }; floorC?: number };
  /** Round 187: and the months it has flowered in, with how many years they span. */
  flowered?: { ageMonths?: number; months?: number[]; years?: number };
  medium?: { step: string; pct?: number; parts?: string[]; other?: string; pot?: string; why?: string };
  cause?: Cause | { other: string };
  words?: string;
  photo?: { month: string; caption?: string };
  /** Format 2 (round 161): counts from the plant's record on the day written, each only where it is one or more. */
  /** Round 173: and the log's dated lines, how many (`lines`) and the months of the first and the last. */
  evidence?: { lines?: number; first?: string; last?: string; waterings?: number; repots?: number; photos?: number };
  licence: typeof LICENCE;
}

/** The allow-list: the fields a report may hold, and nothing else. /about/how prints it from here (round 141). */
export const ALLOWED: readonly (keyof Report)[] = ['format', 'draft', 'kind', 'basis', 'subject', 'species', 'written', 'setting', 'hemisphere', 'climate', 'raised', 'since', 'count', 'status', 'light', 'watered', 'waterings', 'dryMonths', 'germination', 'cold', 'flowered', 'fed', 'size', 'form', 'medium', 'mounted', 'water', 'sun', 'cause', 'words', 'photo', 'evidence', 'licence'];
/** Round 187: the fields new in format 3; a document of an older format holding one is refused. */
export const FORMAT_3: readonly (keyof Report)[] = ['waterings', 'dryMonths', 'germination', 'fed', 'size', 'form', 'mounted', 'water', 'sun'];
/** What is never in a report, said on the preview and on /about/how (rounds 38 and 41). */
export const NEVER = ['your town or coordinates', 'plant numbers', 'sources and prices', 'your notes', 'your other plants'] as const;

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
  for (const k of Object.keys(v)) if (!(k in keys)) return `${where}.${k} is not a field a report may hold`;
  for (const k of required) if (!(k in v)) return `${where}.${k} is missing`;
  for (const [k, ok] of Object.entries(keys)) if (k in v && !ok(v[k])) return `${where}.${k} is not as a report holds it`;
  return null;
}

/**
 * The document checked against the allow-list and the limits. `{ ok: true }`, or the first field that is wrong, named.
 * An empty object, array or string where a field would be is refused: a chip left out is absent.
 */
export function checkReport(doc: unknown): { ok: true; report: Report } | { ok: false; field: string; why: string } {
  const bad = (field: string, why: string) => ({ ok: false as const, field, why });
  if (!isObj(doc)) return bad('', 'a report is one JSON object');
  for (const k of Object.keys(doc)) if (!(ALLOWED as readonly string[]).includes(k)) return bad(k, `${k} is not a field a report may hold`);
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
  if (!oneOf(d.setting, SETTINGS.map((s) => s.k))) return bad('setting', 'one of the six settings');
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
  const st = shape('status', d.status, { state: (x) => oneOf(x, ['alive', 'lost']), ageMonths: (x) => isInt(x, 0, 1200), lostMonth: isMonth }, ['state']);
  if (st) return bad('status', st);
  if ((d.status as { lostMonth?: string }).lostMonth != null && ((d.format as number) < 3 || d.kind !== 'loss')) return bad('status', "the month lost is a loss report's, format 3");
  for (const k of FORMAT_3) if (k in d && (d.format as number) < 3) return bad(k, `${k} is format 3's`);
  if ((d.kind === 'loss') !== ((d.status as { state: string }).state === 'lost')) return bad('status', 'a loss report is of a plant lost, a growing report of one alive');
  if ('light' in d) { const l = shape('light', d.light, { hours: (x) => isNum(x, 0, 24), ppfd: (x) => isNum(x, 0, 3000) }); if (l || !Object.keys(d.light as object).length) return bad('light', l ?? 'an empty light is left out'); }
  if ('watered' in d && (d.format as number) >= 3) return bad('watered', 'format 3 counts waterings by month (waterings)');
  if ('watered' in d) { const w = shape('watered', d.watered, { medianDays: (x) => isNum(x, 0.5, 365), gaps: (x) => isInt(x, 3, 10_000), dryMonths: (x) => Array.isArray(x) && x.length > 0 && x.length <= 12 && x.every((m) => isInt(m, 1, 12)) }, ['medianDays', 'gaps']); if (w) return bad('watered', w); }
  if ('cold' in d) {
    const c = shape('cold', d.cold, { cameThrough: (x) => !shape('cameThrough', x, { lowC: (y) => isNum(y, -60, 50), roots: (y) => oneOf(y, ['dry', 'damp', 'wet']), outcome: (y) => oneOf(y, ['unharmed', 'marked', 'diedback']) }, ['lowC']), floorC: (x) => isNum(x, -50, 50) });
    if (c || !Object.keys(d.cold as object).length) return bad('cold', c ?? 'an empty cold is left out');
  }
  const monthList = (x: unknown) => Array.isArray(x) && x.length > 0 && x.length <= 12 && x.every((m) => isInt(m, 1, 12)) && new Set(x).size === x.length;
  if ('flowered' in d) {
    const f = shape('flowered', d.flowered, { ageMonths: (x) => isInt(x, 0, 1200), months: monthList, years: (x) => isInt(x, 1, 200) });
    if (f) return bad('flowered', f);
    const fl = d.flowered as { months?: unknown; years?: unknown };
    if ((fl.months != null || fl.years != null) && (d.format as number) < 3) return bad('flowered', "its months are format 3's");
    // From the record the months go with the years they span; from memory (round 189, 65.4) the months alone, as said.
    if (d.basis === 'record' && (fl.years != null) !== (fl.months != null)) return bad('flowered', 'the months and the years they span go together');
    if (d.basis === 'memory' && fl.years != null) return bad('flowered', 'the years are counted from a record');
  }
  if ('waterings' in d) {
    if (d.basis !== 'record') return bad('waterings', "counts by month are a report from the record's");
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
  if ('fed' in d) { if (d.basis !== 'record') return bad('fed', "feeds counted are a report from the record's"); const f = shape('fed', d.fed, { lastYear: (x) => isInt(x, 1, 1000) }, ['lastYear']); if (f) return bad('fed', f); }
  if ('size' in d) {
    if (d.basis !== 'record') return bad('size', "a size then and now is a report from the record's");
    const z = shape('size', d.size, { metric: (x) => oneOf(x, SIZE_METRICS), first: (x) => isNum(x, 0, 100_000), firstOn: isMonth, last: (x) => isNum(x, 0, 100_000), lastOn: isMonth }, ['metric', 'first', 'firstOn', 'last', 'lastOn']);
    if (z) return bad('size', z);
    if ((d.size as { firstOn: string }).firstOn > (d.size as { lastOn: string }).lastOn) return bad('size', 'then is not after now');
  }
  if ('form' in d) { const f = shape('form', d.form, { cultivar: (x) => isText(x, 80), field: (x) => isText(x, 40) }); if (f || !Object.keys(d.form as object).length) return bad('form', f ?? 'an empty form is left out'); }
  if ('water' in d && !oneOf(d.water, WATERS.map((w) => w.k))) return bad('water', 'rain, RO, tap or well');
  if ('mounted' in d && d.mounted !== true) return bad('mounted', 'true, or left out');
  if ('mounted' in d && 'medium' in d) return bad('mounted', 'mounted or no medium, or a medium: not both');
  if ('sun' in d) {
    if (!SUN_SETTINGS.has(d.setting as Setting)) return bad('sun', 'only outdoors, in a greenhouse or a cold frame');
    const s = shape('sun', d.sun, { kind: (x) => oneOf(x, SUNS.map((y) => y.k)), pct: (x) => isInt(x, 1, 99) }, ['kind']);
    if (s) return bad('sun', s);
    if ((d.sun as { pct?: number; kind: string }).pct != null && (d.sun as { kind: string }).kind !== 'shade') return bad('sun', "a percentage is shade cloth's");
  }
  if ('medium' in d) {
    const m = shape('medium', d.medium, { step: (x) => oneOf(x, STEPS), pct: (x) => isInt(x, 0, 100), parts: (x) => Array.isArray(x) && x.length > 0 && x.length <= PARTS.length && x.every((p) => oneOf(p, PARTS)), other: (x) => isText(x, 40), pot: (x) => isText(x, 60), why: (x) => isText(x, 140) }, ['step']);
    if (m) return bad('medium', m);
  }
  if ('cause' in d) {
    if (d.kind !== 'loss') return bad('cause', 'a cause is a loss report\'s');
    const c = d.cause;
    if (!(oneOf(c, CAUSES.map((x) => x.k)) || !shape('cause', c, { other: (x) => isText(x, LIMITS.cause) }, ['other']))) return bad('cause', 'one of the causes, or a short word of the grower\'s own');
  }
  if ('words' in d && !isText(d.words, LIMITS.words)) return bad('words', `plain text, ${LIMITS.words} characters at most`);
  if ('photo' in d) { const p = shape('photo', d.photo, { month: isMonth, caption: (x) => isText(x, LIMITS.caption) }, ['month']); if (p) return bad('photo', p); }
  if ('evidence' in d) {
    if ((d.format as number) < 2) return bad('evidence', 'the counts are format 2\'s');
    if (d.basis !== 'record') return bad('evidence', 'the counts are a report from the record\'s');
    const month = (x: unknown) => typeof x === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(x);
    const e = shape('evidence', d.evidence, { lines: (x) => isInt(x, 0, 1_000_000), first: month, last: month, waterings: (x) => isInt(x, 1, 100_000), repots: (x) => isInt(x, 1, 10_000), photos: (x) => isInt(x, 1, 100_000) });
    if (e || !Object.keys(d.evidence as object).length) return bad('evidence', e ?? 'empty counts are left out, not sent');
    // Round 173: the log's span is its first and last line's months, both or neither, and only with lines to span.
    const ev = d.evidence as { lines?: number; first?: string; last?: string };
    if ((ev.first == null) !== (ev.last == null) || (ev.first != null && (!ev.lines || ev.first > ev.last!))) return bad('evidence', 'the log\'s first and last months go together, first not after last, with its lines');
  }
  if (d.licence !== LICENCE) return bad('licence', `the licence is ${LICENCE}`);
  return { ok: true, report: d as unknown as Report };
}
