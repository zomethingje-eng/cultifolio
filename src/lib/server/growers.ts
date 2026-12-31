/**
 * Growers' reports on the Worker (round 140; GROWERS rounds 34 and 35). The objects decide (`growers-do.ts`); this module
 * checks a request, keeps the documents in STORE and keeps the species' objects in step with the registry's answers.
 *
 * STORE's layout:
 *   growers/v1/report/<report id>.json   { report, revisions: [{ at, report }], gid }: the document as posted, and each
 *                                        earlier text a change replaced (a change keeps the report's address)
 *   growers/v1/photo/<report id>         the photograph as posted (a JPEG or WebP with no metadata block)
 *
 * Posting is open only once the editor has set the secret (`EDITOR_KEY_HASH`, the SHA-256 of the editor's passphrase,
 * which the owner sets on the Worker himself): with none set, a post is refused with words that say reports are not
 * being taken yet, so nothing piles up unread (GROWERS 35 d). The passphrase is never held here: the desk presents it,
 * and its hash is compared.
 *
 * The grower's words are kept as text: a page escapes them, and nothing a grower types is ever run or made into a link.
 */
import { genusOf } from '$core/names';
import { announceLater } from './indexnow';
import { json } from '@sveltejs/kit';
import { checkReport, type Report } from '$lib/growers/report';
import { BOXES, SAY_ONE, saysSomething } from '$lib/growers/says';
import { photoCheck } from '$lib/growers/photo';
import { utcDay } from '$lib/growers/card';
import type { Match } from '$lib/growers/match';
import { growerTokenHash, growerIdFor, nameProblem, cleanName } from '$lib/growers/key';
import { parseDeskKey } from '$lib/growers/desk-key';
import type { Platform, Fetch } from './dossiers';
import { speciesMatch, pagesOfKeys } from './growers-species';
import { GROWER_DOC_BYTES, GROWER_PHOTO_BYTES } from './caps';
import { clientIp, networkKey } from './sync';
import { toAnnounce, REVISIONS_KEPT, type RegistryOp, type SpeciesOp, type ViewChange, type Card, type ReportIndex, type Grower } from './growers-do';

export const NOT_YET = 'Growers\' guides are not being taken yet. Reading needs nothing; posting opens once the editor is ready to read them.';
const NO_STORE = { 'cache-control': 'no-store' };
export const refuse = (status: number, error: string, extra: Record<string, unknown> = {}) => json({ error, ...extra }, { status, headers: NO_STORE });

type Ns = { idFromName(n: string): unknown; get(id: unknown): { growers?(o: RegistryOp): Promise<unknown>; species?(o: SpeciesOp): Promise<unknown> } };
const ns = (platform: Platform) => platform?.env?.COUNTERS as unknown as Ns | undefined;
export const store = (platform: Platform) => platform?.env?.STORE as unknown as R2Bucket | undefined;

export async function registry<T>(platform: Platform, o: RegistryOp): Promise<T> {
  const n = ns(platform);
  if (!n) throw new Error('the counter objects are not bound');
  return (await n.get(n.idFromName('growers')).growers!(o)) as T;
}
export async function species<T>(platform: Platform, key: string, o: SpeciesOp): Promise<T> {
  const n = ns(platform);
  if (!n) throw new Error('the counter objects are not bound');
  return (await n.get(n.idFromName(`species:${key}`)).species!(o)) as T;
}

/**
 * New growers an address may add in a day: caps.ts's figure, or a larger one the Worker's settings give
 * (`GROWERS_PER_ADDRESS`), as the vault ceilings may be: the e2e server posts every test's growers from one address.
 */
const perAddressOf = (platform: Platform): number | undefined => { const n = Number((platform?.env as Record<string, unknown> | undefined)?.GROWERS_PER_ADDRESS); return Number.isInteger(n) && n > 0 ? n : undefined; };

export const postingOpen = (platform: Platform): boolean => /^[0-9a-f]{64}$/.test(String((platform?.env as Record<string, unknown> | undefined)?.EDITOR_KEY_HASH ?? ''));

const enc = new TextEncoder();
const hexOf = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
/**
 * The desk's key against the Worker's hash, compared in constant time. Since round 169 only a generated editor's key
 * (`$lib/growers/desk-key`, "DESK-" and 147 bits) is taken: a passphrase a person chose is refused before it is hashed.
 */
export async function editorOk(platform: Platform, presented: string | null): Promise<boolean> {
  const want = String((platform?.env as Record<string, unknown> | undefined)?.EDITOR_KEY_HASH ?? '');
  const key = parseDeskKey(presented);
  if (!/^[0-9a-f]{64}$/.test(want) || !key) return false;
  const got = hexOf(await crypto.subtle.digest('SHA-256', enc.encode(key)));
  let d = 0;
  for (let i = 0; i < 64; i++) d |= got.charCodeAt(i) ^ want.charCodeAt(i);
  return d === 0;
}

/** Every text of a guide a post reads for an address or a number, each box a grower writes in among them (round 458: the winter and the tips too). */
export const heldBy = (r: Report): string | null => {
  for (const x of [...BOXES.map((k) => r[k]), r.cold?.cameThrough?.cover, r.species?.name, r.photo?.caption, r.medium?.why, r.medium?.pot, r.medium?.other, typeof r.cause === 'object' ? r.cause.other : undefined]) {
    const why = holdReason(x);
    if (why) return why;
  }
  return null;
};

/**
 * Why words are held, whoever wrote them: a web address, an email address or a phone number (GROWERS 35 b). The editor
 * reads each and may pass it, so a hold errs towards holding.
 *
 * Round 193 (the review hand-off's 65.25): a web address is any word of letters, digits or dashes, a dot and two or more
 * lower-case letters, then a slash or the word's end ("bit.ly/3xYz", "t.me/x", "cactus-seeds.ru"), not only eighteen
 * endings; "e.g.", "3.5 cm" and a sentence run on without its space ("winter.Then") are not one. An email address is
 * said as one. A phone number is nine digits or more in one run, spaces, dots, dashes and brackets between them allowed,
 * and only where it begins with + or holds a bracket, a run of five digits or the 3-3-4 shape; a year span and a plant
 * number (four digits, a dash, four digits: "2026-0012") are taken out first, so plant numbers and temperature steps
 * ("5 10 15 20 25 30 35 40 45") are not one.
 */
export function holdReason(text: string | undefined): string | null {
  if (!text) return null;
  if (/[^\s@]+@[^\s@]+\.[a-z]{2,}/i.test(text)) return 'an email address';
  if (/\bhttps?:\/\/|\bwww\./i.test(text) || /(?<![A-Za-z0-9.@-])[A-Za-z0-9][A-Za-z0-9-]*\.[a-z]{2,}(?=\/|[^A-Za-z0-9-]|$)/.test(text)) return 'a web address';
  const bare = text.replace(/\b(1[89]|20)\d{2}\s*[–-]\s*(1[89]|20)?\d{2}\b/g, ' ').replace(/\b\d{4}-\d{4}\b/g, ' ');
  for (const m of bare.matchAll(/(?:\+?\(?\d[\s().-]{0,2}){9,}/g)) {
    const run = m[0];
    if (run.startsWith('+') || run.includes('(') || /\d{5,}/.test(run) || /\d{3}[-.]\d{3}[-.]\d{4}/.test(run)) return 'a phone number';
  }
  return null;
}

/** The network a new grower is counted in (round 193; 65.6): an IPv6 address's /48, as vaults are, and an IPv4 one's /24,
 *  which `networkKey` leaves out (limits.ts said a /24 counted, and it did not). */
export function growersNet(ip: string): string | null {
  const v6 = networkKey(ip);
  if (v6) return v6;
  const v4 = /^(\d{1,3}\.\d{1,3}\.\d{1,3})\.\d{1,3}$/.exec(ip);
  return v4 ? `${v4[1]}.0/24` : null;
}

export interface PostBody { gid: string; token: string; name?: string; report: unknown; photo?: string; keepPhoto?: boolean }

/** The token and the id it derives, checked before anything else is read: a wrong pair is refused at once. */
export async function tokenOf(body: { gid?: unknown; token?: unknown }): Promise<{ gid: string; hash: string } | null> {
  if (typeof body.token !== 'string' || !/^[0-9a-f]{64}$/.test(body.token) || typeof body.gid !== 'string') return null;
  if ((await growerIdFor(body.token)) !== body.gid) return null;
  return { gid: body.gid, hash: await growerTokenHash(body.token) };
}

const b64 = (s: string): Uint8Array | null => {
  try { const bin = atob(s); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; } catch { return null; }
};
const newRid = () => 'r' + [...crypto.getRandomValues(new Uint8Array(12))].map((b) => 'abcdefghjkmnpqrstvwxyz23456789'[b % 30]).join('');
export const ridOk = (rid: string) => /^r[a-z0-9]{12}$/.test(rid);
export const gidOk = (gid: string) => /^g[a-z0-9]{26}$/.test(gid);

/**
 * A post: the token, the document against the allow-list and the limits, the species against the index, the photograph
 * by its first bytes and with no metadata block; then the registry decides its state, the documents are kept, and the
 * species' object shows it where it is live. A post whose draft the grower already has replaces that report, its earlier
 * text kept as a revision.
 */
export async function handlePost(platform: Platform, fetch: Fetch, getClientAddress: () => string, raw: Uint8Array, forgetPage?: (path: string) => Promise<void>): Promise<Response> {
  if (!postingOpen(platform)) return refuse(503, NOT_YET, { notYet: true });
  if (raw.length > GROWER_DOC_BYTES + Math.ceil(GROWER_PHOTO_BYTES * 4 / 3) + 4096) return refuse(413, 'the guide is larger than a guide can be');
  let body: PostBody;
  try { body = JSON.parse(new TextDecoder().decode(raw)); } catch { return refuse(400, 'the body is not JSON'); }
  const who = await tokenOf(body);
  if (!who) return refuse(403, 'the grower\'s key does not match');
  const docText = JSON.stringify(body.report ?? null);
  if (docText.length > GROWER_DOC_BYTES) return refuse(413, 'the guide is larger than a guide can be');
  const checked = checkReport(body.report);
  if (!checked.ok) return refuse(400, `refused: ${checked.why}`, { field: checked.field });
  const report = checked.report;
  if (!saysSomething(report)) return refuse(400, SAY_ONE, { field: 'words' }); // round 431
  // Round 173 (64.7): a change may keep the photograph already posted (`keepPhoto`), sending none.
  const keepPhoto = body.keepPhoto === true && !body.photo;
  if (report.photo && !body.photo && !keepPhoto) return refuse(400, 'refused: the guide names a photograph and none was sent', { field: 'photo' });
  if (keepPhoto && !report.photo) return refuse(400, 'refused: a photograph to keep and the guide names none', { field: 'photo' });
  if (!report.photo && body.photo) return refuse(400, 'refused: a photograph was sent and the guide names none', { field: 'photo' });
  let photo: { bytes: Uint8Array; type: string } | null = null;
  if (body.photo) {
    const bytes = typeof body.photo === 'string' ? b64(body.photo) : null;
    if (!bytes) return refuse(400, 'refused: the photograph is not readable', { field: 'photo' });
    const p = photoCheck(bytes);
    if (!p.ok) return refuse(400, `refused: ${p.why}`, { field: 'photo' });
    photo = { bytes, type: p.type };
  }
  let name: string | null = null;
  if (body.name != null) {
    const bad = nameProblem(String(body.name));
    if (bad) return refuse(400, `refused: ${bad}`, { field: 'name' });
    name = cleanName(String(body.name));
  }
  // The species by rule: the key, else the exact accepted name or an older name one page alone holds, through the
  // lookups (round 172: the whole index, which the live corpus does not serve, refused every post).
  let m: Match;
  try { m = await speciesMatch(platform, fetch, report.species); } catch (e) {
    console.error('growers: the reference could not be read for a post', e);
    return refuse(503, 'The reference could not be read just now; nothing was posted.');
  }
  if (!m.page) return refuse(400, 'refused: the species is not a page of the reference, by its key, its name or a synonym', { field: 'species' });
  const ip = clientIp(getClientAddress);
  const now = new Date().toISOString();
  // Round 169: the species' name as the grower wrote it is shown ("Written as") and is read for the hold too.
  const hold = heldBy(report);
  const a = await registry<{ ok: boolean; why?: string; until?: string; rid?: string; state?: string; photo?: string | null; photoGone?: boolean; replaced?: boolean; first?: boolean; grower?: Grower; views?: ViewChange[] }>(platform, { op: 'post', gid: who.gid, hash: who.hash, name, rid: newRid(), key: m.page.key, genus: genusOf(m.page.name) || null, draft: report.draft, hold, photo: !!photo, keepPhoto, day: utcDay(now), ip, net: growersNet(ip), now, perAddress: perAddressOf(platform) });
  if (!a.ok) return refusal(a.why!, a.until);
  const r2 = store(platform);
  if (!r2) return refuse(503, 'the store is not bound');
  const docKey = `growers/v1/report/${a.rid}.json`;
  const prev = a.replaced ? ((await (await r2.get(docKey))?.json().catch(() => null)) as { report: Report; revisions: unknown[] } | null) : null;
  // The earlier texts a change replaced, the newest REVISIONS_KEPT (round 173; 64.8).
  await r2.put(docKey, JSON.stringify({ report, revisions: prev ? [...(prev.revisions ?? []), { at: now, report: prev.report }].slice(-REVISIONS_KEPT) : [], gid: who.gid, writtenAs: m.writtenAs }), { httpMetadata: { contentType: 'application/json' } });
  if (photo) await r2.put(`growers/v1/photo/${a.rid}`, photo.bytes, { httpMetadata: { contentType: photo.type } });
  else if (a.photoGone) await r2.delete(`growers/v1/photo/${a.rid}`);
  await purgeDue(platform, now);
  await exportDue(platform, now);
  // Round 244 (the second review's private side, 7): the report is posted once the registry and its document are written;
  // a species card that could not be redrawn is logged and never answers the grower "not posted" (a 500 said so of a
  // report already in the registry, perhaps live). The card is drawn again by the report's next change or desk act.
  try { await applyViews(platform, a.views ?? [], fetch, forgetPage); } catch (e) { console.error('growers: a species card not redrawn after a post', a.rid, e); }
  return json({ ok: true, rid: a.rid, state: a.state, photo: a.photo, replaced: a.replaced, first: a.first, writtenAs: m.writtenAs, page: m.page.slug, key: m.page.key, held: hold }, { headers: NO_STORE });
}

export function refusal(why: string, until?: string): Response {
  switch (why) {
    case 'token': return refuse(403, 'the grower\'s key does not match');
    case 'blocked': return refuse(403, 'this grower\'s posts are not taken');
    case 'name': return refuse(400, 'refused: a first post chooses the name it is signed with', { field: 'name' });
    case 'address': return refuse(429, `too many from this address today; the limit lifts at ${until ?? 'midnight UTC'}`, { limit: 'address' });
    case 'network': return refuse(429, `too many from this network today; the limit lifts at ${until ?? 'midnight UTC'}`, { limit: 'network' });
    case 'grower-day': return refuse(429, `ten guides posted or changed today, the most a grower may; the limit lifts at ${until ?? 'midnight UTC'}`, { limit: 'grower-day' });
    case 'total': return refuse(503, 'the guides are at their ceiling for now; nothing was posted', { limit: 'total' });
    case 'not-yours': return refuse(403, 'that guide is not this grower\'s to change');
    case 'no-photo': return refuse(400, 'refused: there is no photograph posted with this guide to keep', { field: 'photo' });
    case 'first-wait': return refuse(429, "three of your guides already wait for the editor, who reads a grower's first guides before they appear; post this one once one of them is read", { limit: 'first-wait' });
    case 'queue': return refuse(503, 'more guides wait for the editor than can be read just now; nothing was posted, so try again in a few days', { limit: 'queue' });
    default: return refuse(400, why);
  }
}

/**
 * The species' objects put in step with the registry: a live report's card shown, with its grower's name, how many they
 * have posted and Recognised, and its photograph where live; any other taken off. Each change names its species.
 */
export async function applyViews(platform: Platform, views: readonly ViewChange[], fetch?: Fetch, forgetPage?: (path: string) => Promise<void>): Promise<void> {
  const r2 = store(platform);
  // Round 153: each report this changes, told to search engines once its object is written (live, changed or gone).
  // Round 173 (64.9): only a report shown, or shown before this change; one the editor has not seen is told nothing.
  announceLater(platform, toAnnounce(views).map((rid) => `/guides/${rid}`));
  try {
    const counts = new Map<string, number>();
    for (const v of views) {
      if (!v.show) { await species(platform, v.key, { op: 'hide', rid: v.rid }); continue; }
      const idx = await registry<ReportIndex | null>(platform, { op: 'report', rid: v.rid });
      if (!idx) continue;
      const g = await registry<{ grower: { id: string; name: string; recognised: string | null }; reports: Array<{ rid: string }> } | null>(platform, { op: 'grower', gid: idx.gid });
      if (!g) continue;
      counts.set(idx.gid, g.reports.length);
      const doc = r2 ? ((await (await r2.get(`growers/v1/report/${v.rid}.json`))?.json().catch(() => null)) as { report: Report; writtenAs?: string | null } | null) : null;
      if (!doc) continue;
      const card: Omit<Card, 'helpful'> = { rid: v.rid, report: { ...doc.report, ...(doc.writtenAs ? { writtenAs: doc.writtenAs } : {}) }, grower: { id: idx.gid, name: g.grower.name, reports: counts.get(idx.gid)!, recognised: g.grower.recognised }, photo: idx.photo === 'live' ? `/api/growers/photo/${v.rid}` : null, posted: idx.posted, updated: idx.updated };
      await species(platform, v.key, { op: 'show', card });
    }
  } finally {
    // Round 141: the species pages these change are drawn with their reports; their copies in this location's page cache go.
    // Round 213: after the objects are written (or a write failed), not before. A reader who loaded the page between the
    // two put the old page back in the cache for the copy's life (the posting specs once each, 5 December: an accepted
    // report's page three behind its object for 20 s and more).
    if (fetch && forgetPage && views.length) {
      // Through the lookups (round 172). A page not read keeps its copy until the copy's own hour ends; logged, and the
      // post itself is not undone for it.
      const pages = await pagesOfKeys(platform, fetch, views.map((v) => v.key)).catch((e) => { console.error('growers: species pages to redraw not read', e); return []; });
      await Promise.all(pages.map((p) => forgetPage(`/species/${p.slug}`)));
    }
  }
}

/**
 * The withdrawn reports whose hold has ended (round 173; the review hand-off's 64.8): their text deleted by the first post,
 * withdrawal or desk visit of a UTC day. The registry keeps the index, so the address still says "withdrawn". A delete
 * that fails is logged; the registry has marked the report done, so it is not asked again (the text is no longer served
 * either way: a withdrawn report's address answers only that it was withdrawn).
 */
export async function purgeDue(platform: Platform, now: string): Promise<void> {
  const r2 = store(platform);
  if (!r2) return;
  try {
    const a = await registry<{ rids: string[] }>(platform, { op: 'purge-due', day: utcDay(now) });
    for (const rid of a?.rids ?? []) await r2.delete([`growers/v1/report/${rid}.json`, `growers/v1/photo/${rid}`]);
  } catch (e) { console.error('growers: withdrawn texts not purged', e); }
}

/**
 * The registry copied out of its one object (round 197; the review hand-off's 79.7): once a UTC day, by the first post,
 * withdrawal or desk visit, every row as one JSON file, `growers/v1/registry/<day>.json`. A copy that fails is logged and
 * never fails the request it rides on. docs/DEPLOY.md says how to read one back.
 */
export async function exportDue(platform: Platform, now: string): Promise<void> {
  const r2 = store(platform);
  if (!r2) return;
  try {
    const day = utcDay(now);
    const a = await registry<{ rows: Record<string, unknown> | null }>(platform, { op: 'export-due', day });
    if (a?.rows) await r2.put(`growers/v1/registry/${day}.json`, JSON.stringify({ day, at: now, rows: a.rows }), { httpMetadata: { contentType: 'application/json' } });
  } catch (e) { console.error('growers: the registry was not copied out', e); }
}

/** Each act of the editor's log copied to R2 as it is made, one object a line (`growers/v1/log/<its key>.json`), rule 6 (79.7). */
export async function copyLog(platform: Platform, n = 5): Promise<void> {
  const r2 = store(platform);
  if (!r2) return;
  try {
    const a = await registry<{ entries: Array<{ key: string; entry: unknown }> }>(platform, { op: 'log-newest', n });
    for (const { key, entry } of a?.entries ?? []) await r2.put(`growers/v1/log/${key.slice(4)}.json`, JSON.stringify(entry), { httpMetadata: { contentType: 'application/json' } });
  } catch (e) { console.error('growers: the log was not copied out', e); }
}

// Round 213 (the deploy of 941092c, 4 December): an object still on the previous build answers an op it does not know
// with undefined. Each reply of an op added since (purge-due's before it too) is read with `?.`, so such an answer reads
// as nothing to do, never as a TypeError (purge-due, export-due and log-newest above; genus-live in growers-read.ts).
export const editorKeyOf = (request: Request) => request.headers.get('x-editor-key');

/** A fault the owner should hear of, counted by kind in the counter object "vaults" (round 169: a wrong key at the desk). */
export async function growersFault(platform: Platform, kind: 'desk'): Promise<void> {
  const n = platform?.env?.COUNTERS as unknown as { idFromName(n: string): unknown; get(id: unknown): { fault?(k: string, now?: number): Promise<void> } } | undefined;
  if (!n) return;
  try { await n.get(n.idFromName('vaults')).fault?.(kind); } catch { /* best-effort, as every fault count is */ }
}
export { clientIp };
