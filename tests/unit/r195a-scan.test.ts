/**
 * r195a: Scan the code where the browser has no reader of its own (round 195; the owner's "Yes, add jsQR", 4 December 2026).
 *
 * 1. jsQR, through src/lib/sync/scan.ts, reads the code the sync page draws (the pairing link of a fresh key), and the
 *    key parsed from it is the key.
 * 2. The browser's own BarcodeDetector is used when it says it reads `qr_code`, and not when it reads other codes only or
 *    is missing.
 * 3. No file of the app imports jsQR statically (r195b proves nothing fetches it before a scan starts, and that Scan the
 *    code is offered without BarcodeDetector).
 * 4. Rule 4: jsQR is credited with its licence, Apache-2.0, on /about/data and in NOTICE.
 *
 * On 8ad255b: 1 FAILED (no scan.ts, no jsQR); 2 FAILED (no scan.ts); 3 passed (nothing imported jsQR); 4 FAILED (jsQR named nowhere).
 */
import { describe, it, expect, afterEach } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import QRCode from 'qrcode';
import { decodePixels, browserDetector } from '$lib/sync/scan';
import { newVaultKey, parseVaultKey, pairingUrl } from '$lib/sync/crypto';

/** The code as the sync page draws it (level M, margin 1), as RGBA pixels at 4 px a module with a white margin. */
function drawn(text: string) {
  const q = QRCode.create(text, { errorCorrectionLevel: 'M' });
  const n = q.modules.size, scale = 4, quiet = 4;
  const side = (n + 2 * quiet) * scale;
  const px = new Uint8ClampedArray(side * side * 4).fill(255);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (!q.modules.get(y, x)) continue;
    for (let dy = 0; dy < scale; dy++) for (let dx = 0; dx < scale; dx++) {
      const i = (((y + quiet) * scale + dy) * side + (x + quiet) * scale + dx) * 4;
      px[i] = px[i + 1] = px[i + 2] = 0;
    }
  }
  return { px, side };
}

describe('r195a 1: jsQR reads the sync page\'s code', () => {
  it('a fresh key\'s pairing link, decoded, is the key', async () => {
    const key = newVaultKey();
    const { px, side } = drawn(pairingUrl(key));
    const text = await decodePixels(px, side, side);
    expect(text).toBe(pairingUrl(key));
    expect(parseVaultKey(text!)).toBe(parseVaultKey(key));
  });
  it('a frame with no code reads nothing, never a guess', async () => {
    const px = new Uint8ClampedArray(64 * 64 * 4).fill(200);
    expect(await decodePixels(px, 64, 64)).toBeNull();
  });
});

describe('r195a 2: the browser\'s own detector, where it reads QR codes', () => {
  const g = globalThis as unknown as { BarcodeDetector?: unknown };
  afterEach(() => { delete g.BarcodeDetector; });
  const fake = (formats: string[]) => class {
    static getSupportedFormats = async () => formats;
    constructor(public o: { formats: string[] }) {}
    async detect() { return [{ rawValue: 'from the detector' }]; }
  };
  it('used when it lists qr_code', async () => {
    g.BarcodeDetector = fake(['ean_13', 'qr_code']);
    const read = await browserDetector();
    expect(read).not.toBeNull();
    expect(await read!({} as HTMLVideoElement)).toEqual(['from the detector']);
  });
  it('not used when it reads other codes only, or is missing', async () => {
    g.BarcodeDetector = fake(['ean_13']);
    expect(await browserDetector()).toBeNull();
    delete g.BarcodeDetector;
    expect(await browserDetector()).toBeNull();
  });
});

describe('r195a 3: jsQR by a dynamic import only', () => {
  const files = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? files(p) : /\.(ts|svelte|js)$/.test(f) ? [p] : []; });
  it('no static import of jsqr anywhere in the app (r195b proves nothing is fetched before a scan)', () => {
    for (const f of files('src')) expect(readFileSync(f, 'utf8'), f).not.toMatch(/^\s*import\s[^;]*from\s+['"]jsqr['"]/m);
  });
});

describe('r195a 4: credited as its licence asks (rule 4)', () => {
  it('/about/data and NOTICE name jsQR and Apache-2.0', () => {
    const data = readFileSync('src/routes/about/data/+page.svelte', 'utf8');
    expect(data).toMatch(/jsQR<\/a> \(Apache-2\.0\)/);
    const notice = readFileSync('NOTICE', 'utf8');
    expect(notice).toMatch(/jsQR/);
    expect(notice).toMatch(/Apache License 2\.0/);
  });
});
