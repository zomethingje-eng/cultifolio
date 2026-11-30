/**
 * The e2e server's own editor's passphrase (round 140; GROWERS 35 d: "Tests use a secret of their own"). The server is
 * started with its SHA-256 as EDITOR_KEY_HASH (playwright.config.ts), so posting is open there and the desk opens with
 * this; the live Worker's is the owner's, set by him, never seen here.
 */
import { createHash } from 'node:crypto';
export const E2E_EDITOR = 'e2e editor passphrase, never a real one';
export const E2E_EDITOR_HASH = createHash('sha256').update(E2E_EDITOR).digest('hex');
