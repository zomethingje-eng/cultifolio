/**
 * A grower's key (round 140; GROWERS round 34 a): made on the device the first time a grower posts, in the vault key's
 * shape and by the same derivation (`$lib/sync/crypto`), but under its own salt and from its own random symbols: it is not
 * the sync key and is not derived from it, so nothing the server stores joins a vault's id to a grower's id. From it a
 * token the server checks, and an id derived from the token; the server keeps the id and a hash of the token, never the
 * key.
 *
 * It lives in the collection's record (a setting, `GROWER_SETTING`), so it is in the backup and reaches the grower's other
 * devices through sync, sealed as everything else: one person on two synced devices is one grower. Lost with the
 * collection, the grower's reports stay, and only the editor can change or withdraw them.
 */
import { newVaultKey, parseVaultKey } from '$lib/sync/crypto';

export const GROWER_SETTING = 'grower';
export const NAME_MIN = 2;
export const NAME_MAX = 40;

const enc = new TextEncoder();
const hex = (b: Uint8Array) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
const B32L = 'abcdefghjkmnpqrstvwxyz23456789';

export const newGrowerKey = newVaultKey;

export interface GrowerKeys { key: string; id: string; token: string }

export async function deriveGrowerKeys(growerKey: string): Promise<GrowerKeys> {
  const key = parseVaultKey(growerKey);
  if (!key) throw new Error('That is not a grower key: expected six groups of five letters and digits.');
  const root = await crypto.subtle.importKey('raw', enc.encode(key.replace(/-/g, '')), 'HKDF', false, ['deriveBits']);
  const auth = new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: enc.encode('cultifolio-grower-v1'), info: enc.encode('auth') }, root, 256));
  const token = hex(auth);
  return { key, id: await growerIdFor(token), token };
}

/**
 * A report's draft id (round 173; the review hand-off's 64.3): "d" and 20 symbols of a keyed hash, under a key derived
 * from the grower's key, of the record's id and the report's kind. Two synced devices make the same one, so a change from
 * either replaces the report; nobody without the grower's key can tell from it the record, the device or the time the
 * record was made. A report from memory has a random draft, made once on the form.
 */
export async function draftFor(growerKey: string, recordId: string, kind: 'growing' | 'loss'): Promise<string> {
  const key = parseVaultKey(growerKey);
  if (!key) throw new Error('That is not a grower key: expected six groups of five letters and digits.');
  const root = await crypto.subtle.importKey('raw', enc.encode(key.replace(/-/g, '')), 'HKDF', false, ['deriveKey']);
  const mac = await crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: enc.encode('cultifolio-grower-v1'), info: enc.encode('draft') }, root, { name: 'HMAC', hash: 'SHA-256', length: 256 }, false, ['sign']);
  const d = new Uint8Array(await crypto.subtle.sign('HMAC', mac, enc.encode(`${recordId}:${kind}`)));
  return 'd' + [...d.subarray(0, 20)].map((b) => B32L[b % B32L.length]).join('');
}

/** A grower's id from their token: "g" and 26 symbols, so it never looks like a vault's. */
export async function growerIdFor(token: string): Promise<string> {
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode('grower-id:' + token)));
  // A name, not a secret: each of the first 26 bytes to a symbol of the unambiguous alphabet.
  return 'g' + [...d.subarray(0, 26)].map((b) => B32L[b % B32L.length]).join('');
}

/** What the server keeps of the token: it can check one presented against it, and cannot make one. */
export async function growerTokenHash(token: string): Promise<string> {
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode('grower-token:' + token))));
}

/** A name to sign with: 2 to 40 characters, no control characters, no address or link in it. Names are not unique. */
export function nameProblem(raw: string): string | null {
  const n = raw.trim().replace(/\s+/g, ' ');
  if (n.length < NAME_MIN) return `A name of ${NAME_MIN} characters at least.`;
  if (n.length > NAME_MAX) return `A name of ${NAME_MAX} characters at most.`;
  if (/[\u0000-\u001f<>]/.test(n)) return 'A name of letters, digits, spaces and punctuation.';
  // Round 169: format characters (a right-to-left override, a zero-width space or joiner) are invisible and make one name
  // look like another; refused, as the labels' safeName does.
  if (/[\p{Cf}\u007f-\u009f]/u.test(n)) return 'A name of letters, digits, spaces and punctuation, with no invisible characters.';
  if (/@|https?:|www\.|\.(com|net|org)\b/i.test(n)) return 'A name, not an address or a link.';
  return null;
}
export const cleanName = (raw: string) => raw.trim().replace(/\s+/g, ' ');
