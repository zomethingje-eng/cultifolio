/**
 * A new editor's key for the desk (round 169; the review hand-off's round 61, item 4), for the owner to run himself:
 *
 *   npx tsx scripts/desk-key.ts
 *
 * It prints the key once, and its hash. Keep the key in a password manager: it is asked once on each device that opens
 * the desk. Set the hash as the Worker's secret (wrangler asks for the value; paste the hash, never the key):
 *
 *   npx wrangler secret put EDITOR_KEY_HASH
 *
 * Nothing is written to disk and nothing is sent anywhere. A passphrase set before round 169 no longer opens the desk.
 */
import { newDeskKey, deskKeyHash } from '../src/lib/growers/desk-key';

const key = newDeskKey();
const hash = await deskKeyHash(key);
console.log('The editor\'s key (keep it in your password manager; it is not shown again):\n');
console.log('  ' + key + '\n');
console.log('Its hash, for the Worker\'s secret EDITOR_KEY_HASH:\n');
console.log('  ' + hash + '\n');
console.log('Then: npx wrangler secret put EDITOR_KEY_HASH   (paste the hash when asked)');
