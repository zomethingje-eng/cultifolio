/**
 * The device's side of growers' reports (round 140): the grower's key made once and kept in the collection's record, and
 * the requests to the server. Nothing leaves the device but what a request names: a post sends the report as previewed,
 * the name signed with and the grower's token; never the key.
 */
import { collection } from '$lib/db/open';
import { deriveGrowerKeys, newGrowerKey, type GrowerKeys } from './key';
import type { Report } from './report';
import { readSetting, writeSetting } from '$lib/ui/stored';
import { PAGE_IN_DEMO } from '$lib/db/demo';

/**
 * The example collection's plants are nobody's (round 169; the review hand-off's round 61, item 2; rule 7): a report
 * built from its invented record would be a made-up report signed as a grower's. The form walks to the preview there
 * and says this in place of "Post the report"; the offers are not shown; and the post call itself refuses, so no other
 * door reaches the server.
 */
export const EXAMPLE_NO_POST = "This is the example's plant. Leave the example and write from your own.";

/** The grower's key, made on the first post and kept in the collection (so it syncs and is in the backup). */
export async function growerKeys(make = false): Promise<GrowerKeys | null> {
  const g = collection.grower;
  if (g?.key) return deriveGrowerKeys(g.key);
  if (!make) return null;
  const key = newGrowerKey();
  await collection.setGrower({ key });
  return deriveGrowerKeys(key);
}

const post = async <T>(path: string, body: unknown, headers: Record<string, string> = {}): Promise<{ status: number; body: T }> => {
  const r = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });
  let b: T;
  try { b = (await r.json()) as T; } catch { b = { error: `the server answered ${r.status}` } as T; }
  return { status: r.status, body: b };
};

export async function postingOpen(): Promise<{ open: boolean; words?: string }> {
  try { const r = await fetch('/api/growers/open', { cache: 'no-store' }); return (await r.json()) as { open: boolean; words?: string }; } catch { return { open: false, words: 'Posting could not be checked: no connection.' }; }
}

export async function sendReport(report: Report, name: string | null, photo: string | null, keepPhoto = false) {
  if (PAGE_IN_DEMO) return { status: 0, body: { ok: false, error: EXAMPLE_NO_POST } as { ok?: boolean; rid?: string; state?: string; photo?: string | null; first?: boolean; error?: string; field?: string; held?: string | null } };
  const k = await growerKeys(true);
  return post<{ ok?: boolean; rid?: string; state?: string; photo?: string | null; first?: boolean; error?: string; field?: string; held?: string | null }>('/api/growers/post', { gid: k!.id, token: k!.token, ...(name ? { name } : {}), report, ...(photo ? { photo } : keepPhoto ? { keepPhoto: true } : {}) });
}

export async function myReports() {
  const k = await growerKeys();
  if (!k) return null;
  return post<{ ok?: boolean; grower?: { id: string; name: string; pending?: string | null; refused?: string | null }; reports?: Array<{ rid: string; key: string; draft?: string; state: string; photo: string | null; reason: string | null; posted: string; updated: string | null; report: Report | null }>; error?: string }>('/api/growers/mine', { gid: k.id, token: k.token });
}

export async function withdrawReport(rid: string) {
  const k = await growerKeys();
  if (!k) return null;
  return post<{ ok?: boolean; error?: string }>('/api/growers/withdraw', { gid: k.id, token: k.token, rid });
}

export async function renameGrower(name: string) {
  const k = await growerKeys();
  if (!k) return null;
  const r = await post<{ ok?: boolean; error?: string }>('/api/growers/rename', { gid: k.id, token: k.token, name });
  if (r.body.ok) await collection.setGrower({ name });
  return r;
}

/** "Report a problem" on a report; a grower's own id and token go with it where this device holds them. */
export async function flagReport(rid: string, reason: string, note = '') {
  const k = await growerKeys();
  return post<{ ok?: boolean; error?: string }>('/api/growers/flag', { rid, reason, note, ...(k ? { gid: k.id, token: k.token } : {}) });
}

/* ---- the editor's desk ---- */

export const DESK_KEY = 'cultifolio.desk';
/** The editor's passphrase, kept on the one device the editor opened the desk on, never synced and never in a backup. */
export const deskPassphrase = (): string | null => readSetting(DESK_KEY, 'device');
export const keepDeskPassphrase = (p: string | null) => writeSetting(DESK_KEY, 'device', p);
/**
 * The desk's request. Round 244 (the second review's private side, 6): no connection answers as a refusal the desk says
 * ("No connection: not done."), status 0, never a thrown error: an act pressed offline left every button disabled until
 * a reload, since the acts set the desk busy and only its list caught a failed fetch.
 */
export const desk = <T>(body: unknown, pass = deskPassphrase()) =>
  post<T>('/api/growers/desk', body, pass ? { 'x-editor-key': pass } : {}).catch(() => ({ status: 0, body: { ok: false, error: 'No connection: not done.' } as T }));
