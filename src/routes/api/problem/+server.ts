import { json } from '@sveltejs/kit';
import { utcDay } from '$lib/growers/card';
import type { RequestHandler } from './$types';
import { limited, readBody } from '$lib/server/sync';
import { registry, refuse, refusal, postingOpen, clientIp } from '$lib/server/growers';
import { PROBLEM_PARTS } from '$lib/server/growers-do';
import { readProblemPhoto } from '$lib/growers/problem-photo';

/**
 * "Report a problem with this page" (round 145; GROWERS 44 b): which part of a species page, what is wrong (500
 * characters) and where the reader read otherwise (200, kept and shown as text, never as a link). No key and no name. It
 * goes to the editor's desk, counted per address a day as a flag is, and is a lead, never data: nothing a reader sends
 * changes a figure. Taken only while the editor's desk is open, so nothing is sent that nobody reads. With "A
 * photograph", the one the reader picked from the page's list, its source and id as the hand list keys it (round 185),
 * refused where it does not hold, and kept with no other part.
 */
const clean = (v: unknown, max: number) => String(v ?? '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim().slice(0, max);
const newId = () => 'p' + [...crypto.getRandomValues(new Uint8Array(12))].map((b) => 'abcdefghjkmnpqrstvwxyz23456789'[b % 30]).join('');

export const POST: RequestHandler = async ({ request, platform, getClientAddress }) => {
  const stop = await limited(platform, getClientAddress, 'growers');
  if (stop) return stop;
  if (!postingOpen(platform)) return refuse(503, 'problems are not being taken yet: the editor who reads them has not opened the desk');
  let body: Record<string, unknown> = {};
  // Round 185: 6 KB, room for a Commons file name beside 500 characters and 200 in any script.
  try { body = JSON.parse(new TextDecoder().decode(await readBody(request, 6144, 'a problem'))); } catch { return refuse(400, 'the body is not JSON'); }
  const slug = String(body.slug ?? '');
  if (!/^[a-z0-9][a-z0-9-]{1,120}$/.test(slug)) return refuse(400, 'which page?', { field: 'slug' });
  const part = String(body.part ?? '');
  if (!(PROBLEM_PARTS as readonly string[]).includes(part)) return refuse(400, 'a part of the page from the list', { field: 'part' });
  const what = clean(body.what, 500);
  if (!what) return refuse(400, 'say what is wrong', { field: 'what' });
  if (String(body.what ?? '').trim().length > 500) return refuse(400, 'what is wrong, in 500 characters at most', { field: 'what' });
  const where = clean(body.where, 200);
  const photo = part === 'photograph' ? readProblemPhoto(body.photo) : null;
  if (typeof photo === 'string') return refuse(400, `which photograph: ${photo}`, { field: 'photo' });
  const now = new Date().toISOString();
  const a = await registry<{ ok: boolean; why?: string; until?: string; id?: string }>(platform, { op: 'problem', id: newId(), slug, part, what, where, ip: clientIp(getClientAddress), day: utcDay(now), now, ...(photo ? { photo } : {}) });
  if (!a.ok) return a.why === 'total' ? refuse(503, 'too many problems are waiting for the editor just now; nothing was sent', { limit: 'total' }) : refusal(a.why!, a.until);
  return json({ ok: true, id: a.id }, { headers: { 'cache-control': 'no-store' } });
};
