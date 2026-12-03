/**
 * The editor's key (round 169; the review hand-off's round 61, item 4). The desk was opened with a passphrase the owner
 * chose, held on the Worker as its bare SHA-256: a guess could be tried online, or against the hash if it ever leaked,
 * and a phrase a person chooses can be guessed. The key is now made, as a vault key is: "DESK-" and six groups of five
 * from the unambiguous alphabet, about 147 bits, drawn without bias. At 147 bits a SHA-256 of it is as safe to hold as
 * any stretched hash, so the Worker's secret (`EDITOR_KEY_HASH`) keeps its form, and posting stays open while it is set.
 *
 * Only a key of this form opens the desk: a passphrase set before this round no longer does, whatever its hash. The
 * owner makes a key with `npx tsx scripts/desk-key.ts`, keeps it in his password manager, and sets its hash as the
 * Worker's secret himself. Pure; no import beyond the alphabet.
 */
import { B32 } from '../sync/crypto';

const GROUPS = 6;
const PREFIX = 'DESK';

/** A new editor's key. `random` is for tests. */
export function newDeskKey(random: (n: number) => Uint8Array = (n) => crypto.getRandomValues(new Uint8Array(n))): string {
  let s = '';
  while (s.length < GROUPS * 5) {
    for (const b of random(16)) {
      if (b >= 240) continue; // 240 = 8 × 30: the tail rejected so every symbol is equally likely
      s += B32[b % B32.length];
      if (s.length === GROUPS * 5) break;
    }
  }
  return [PREFIX, ...s.match(/.{5}/g)!].join('-');
}

/** What was typed or pasted, read as an editor's key: case, spaces and dashes forgiven; null unless it is one. */
export function parseDeskKey(raw: string | null | undefined): string | null {
  if (!raw || raw.length > 200) return null;
  const s = raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!s.startsWith(PREFIX)) return null;
  const body = s.slice(PREFIX.length);
  if (body.length !== GROUPS * 5) return null;
  for (const c of body) if (!B32.includes(c)) return null;
  return [PREFIX, ...body.match(/.{5}/g)!].join('-');
}

/** The hash the Worker holds of a key (its normal form), as lowercase hex. */
export async function deskKeyHash(key: string): Promise<string> {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key));
  return [...new Uint8Array(d)].map((x) => x.toString(16).padStart(2, '0')).join('');
}
