/**
 * The e2e server's own editor's passphrase (round 140; GROWERS 35 d: "Tests use a secret of their own"). The server is
 * started with its SHA-256 as EDITOR_KEY_HASH (playwright.config.ts), so posting is open there and the desk opens with
 * this; the live Worker's is the owner's, set by him, never seen here.
 */
import { createHash } from 'node:crypto';
// Round 169: an editor's key in the generated form ("DESK-" and six groups of five), as only such a key opens the desk.
export const E2E_EDITOR = 'DESK-E2E22-TESTK-EYAAA-BBBBB-CCCCC-DDDDD';
export const E2E_EDITOR_HASH = createHash('sha256').update(E2E_EDITOR).digest('hex');
