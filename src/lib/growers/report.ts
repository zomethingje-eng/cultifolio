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
 */
export const REPORT_FORMAT = 2;
export const FORMATS = [1, 2] as const;
export const LICENCE = 'CC-BY-4.0';

export type ReportKind = 'growing' | 'loss';
export type Basis = 'record' | 'memory';
export type Subject = 'plant' | 'batch';
export type Setting = 'outdoors' | 'greenhouse' | 'coldframe' | 'windowsill' | 'lights' | 'indoors';
export type Raised = 'seed' | 'cutting' | 'offset' | 'division' | 'graft' | 'bought';
export type Cause = 'rot' | 'pests' | 'cold' | 'heat' | 'dry' | 'unsure';

export const SETTINGS: ReadonlyArray<{ k: Setting; label: string; outside: boolean }> = [
  { k: 'outdoors', label: 'outdoors', outside: true },
  { k: 'greenhouse', label: 'in a greenhouse', outside: true },
  { k: 'coldframe', label: 'in a cold frame', outside: true },
  { k: 'windowsill', label: 'on a windowsill', outside: false },
  { k: 'lights', label: 'under lights', outside: false },
  { k: 'indoors', label: 'indoors', outside: false }
];
/** The settings whose report may carry the site's climate: the grower's site's air reaches the plant. */
export const CLIMATE_SETTINGS: ReadonlySet<Setting> = new Set(SETTINGS.filter((s) => s.outside).map((s) => s.k));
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
  { k: 'unsure', label: 'Not sure' }
];

/** A draft as the server takes it (round 173): "d" and 10 to 20 symbols of the grower alphabet (`$lib/growers/key`), so never a record's id, which is longer and holds the device's id. */
export const DRAFT_SHAPE = /^d[abcdefghjkmnpqrstvwxyz23456789]{10,20}$/;
export const LIMITS = { words: 1500, caption: 80, cause: 40, draft: 40, name: 120, key: 40 } as const;

export interface Report {
  format: 1 | 2;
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
  status: { state: 'alive' | 'lost'; ageMonths?: number };
  light?: { hours?: number; ppfd?: number };
  watered?: { medianDays: number; gaps: number; dryMonths?: number[] };
  cold?: { cameThrough?: { lowC: number; roots?: string; outcome?: string }; floorC?: number };
  flowered?: { ageMonths?: number };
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
export const ALLOWED: readonly (keyof Report)[] = ['format', 'draft', 'kind', 'basis', 'subject', 'species', 'written', 'setting', 'hemisphere', 'climate', 'raised', 'since', 'count', 'status', 'light', 'watered', 'cold', 'flowered', 'medium', 'cause', 'words', 'photo', 'evidence', 'licence'];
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
    if (!CLIMATE_SETTINGS.has(d.setting as Setting)) return bad('climate', 'only outdoors, in a greenhouse or a cold frame');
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
  const st = shape('status', d.status, { state: (x) => oneOf(x, ['alive', 'lost']), ageMonths: (x) => isInt(x, 0, 1200) }, ['state']);
  if (st) return bad('status', st);
  if ((d.kind === 'loss') !== ((d.status as { state: string }).state === 'lost')) return bad('status', 'a loss report is of a plant lost, a growing report of one alive');
  if ('light' in d) { const l = shape('light', d.light, { hours: (x) => isNum(x, 0, 24), ppfd: (x) => isNum(x, 0, 3000) }); if (l || !Object.keys(d.light as object).length) return bad('light', l ?? 'an empty light is left out'); }
  if ('watered' in d) { const w = shape('watered', d.watered, { medianDays: (x) => isNum(x, 0.5, 365), gaps: (x) => isInt(x, 3, 10_000), dryMonths: (x) => Array.isArray(x) && x.length > 0 && x.length <= 12 && x.every((m) => isInt(m, 1, 12)) }, ['medianDays', 'gaps']); if (w) return bad('watered', w); }
  if ('cold' in d) {
    const c = shape('cold', d.cold, { cameThrough: (x) => !shape('cameThrough', x, { lowC: (y) => isNum(y, -60, 50), roots: (y) => oneOf(y, ['dry', 'damp', 'wet']), outcome: (y) => oneOf(y, ['unharmed', 'marked', 'diedback']) }, ['lowC']), floorC: (x) => isNum(x, -50, 50) });
    if (c || !Object.keys(d.cold as object).length) return bad('cold', c ?? 'an empty cold is left out');
  }
  if ('flowered' in d) { const f = shape('flowered', d.flowered, { ageMonths: (x) => isInt(x, 0, 1200) }); if (f) return bad('flowered', f); }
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
    if (d.format !== 2) return bad('evidence', 'the counts are format 2\'s');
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
