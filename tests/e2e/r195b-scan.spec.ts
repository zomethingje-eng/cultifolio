/**
 * r195b: Scan the code, drawn (round 195; the owner's "Yes, add jsQR", 4 December 2026). The camera is a canvas showing
 * the code of a fresh key's pairing link (getUserMedia answered with its stream), so the scan reads a real frame. Playwright's
 * WebKit has no canvas.captureStream, so both run in Chromium and Firefox; the reader is the same code in Safari.
 *
 * 1. Where the browser has a BarcodeDetector that reads QR codes, it is used: the key read is joined, and jsQR is never
 *    fetched, on /sync or on the pages before it.
 * 2. Where it has none, Scan the code is offered all the same; jsQR is fetched once the scan starts, reads the frame, and
 *    the key it read is joined (a key no vault holds, so the server's "No vault answers" shows it arrived).
 *
 * On 8ad255b: 1 FAILED (no #scan-way; the detector was used, jsQR did not exist); 2 FAILED (no Scan the code without
 * BarcodeDetector).
 */
import { test, expect, type Page } from '@playwright/test';
import QRCode from 'qrcode';
import { ready } from './helpers/smoke';
import { newVaultKey, parseVaultKey, pairingUrl } from '../../src/lib/sync/crypto';

test.use({ serviceWorkers: 'block' });

/** The code's modules, a row of 0 and 1 each, for the page to draw. */
function modules(text: string): string[] {
  const q = QRCode.create(text, { errorCorrectionLevel: 'M' });
  const n = q.modules.size;
  return Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => (q.modules.get(y, x) ? '1' : '0')).join(''));
}

/** The camera: a 480 x 480 canvas drawing the code, redrawn ten times a second, its stream handed to getUserMedia. */
async function camera(page: Page, rows: string[], detector: 'none' | 'qr', text: string) {
  await page.addInitScript(({ rows, detector, text }) => {
    const w = window as unknown as { BarcodeDetector?: unknown };
    if (detector === 'none') delete w.BarcodeDetector;
    else w.BarcodeDetector = class { static async getSupportedFormats() { return ['qr_code']; } async detect() { return (window as unknown as { scanRead?: boolean }).scanRead ? [{ rawValue: text }] : []; } }; // reads once the test says
    const draw = (c: HTMLCanvasElement) => {
      const g = c.getContext('2d')!;
      const n = rows.length, s = Math.floor(400 / n), o = Math.floor((480 - n * s) / 2);
      g.fillStyle = '#fff'; g.fillRect(0, 0, 480, 480); g.fillStyle = '#000';
      rows.forEach((r, y) => { for (let x = 0; x < n; x++) if (r[x] === '1') g.fillRect(o + x * s, o + y * s, s, s); });
    };
    const md = navigator.mediaDevices ?? ((navigator as unknown as { mediaDevices: object }).mediaDevices = {} as MediaDevices);
    (md as MediaDevices).getUserMedia = async () => {
      const c = document.createElement('canvas'); c.width = 480; c.height = 480;
      draw(c); setInterval(() => draw(c), 100);
      return (c as HTMLCanvasElement & { captureStream(f: number): MediaStream }).captureStream(10);
    };
  }, { rows, detector, text });
}

/** The scripts that hold jsQR, by a word of its own code ("invertFirst", which scan.ts never writes): the build names chunks by hash. */
function jsqrFetched(page: Page): { urls: string[]; settled: () => Promise<string[]> } {
  const urls: string[] = [];
  const reads: Promise<void>[] = [];
  page.on('response', (r) => {
    if (!/\.js(\?|$)/.test(r.url())) return;
    reads.push(r.text().then((t) => { if (t.includes('invertFirst')) urls.push(r.url()); }, () => undefined));
  });
  return { urls, settled: async () => { await Promise.all(reads); return urls; } };
}
const NO_CAMERA = "Playwright's WebKit has no canvas.captureStream, so there is no camera to stand in; the reader is the same code in every engine";

async function scanFrom(page: Page) {
  await page.goto('/sync'); await ready(page);
  await page.locator('#sync-have-key').click();
  await page.getByRole('button', { name: 'Scan the code' }).click();
}

test('r195b 1: a browser that reads QR codes itself is used, and jsQR is never fetched', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', NO_CAMERA);
  const key = newVaultKey();
  await camera(page, modules(pairingUrl(key)), 'qr', pairingUrl(key));
  const jsqr = jsqrFetched(page);
  await page.goto('/plants'); await ready(page);
  await scanFrom(page);
  await expect(page.locator('#scan-way')).toHaveAttribute('data-way', 'detector');
  await page.evaluate(() => { (window as unknown as { scanRead?: boolean }).scanRead = true; });
  await expect(page.locator('#sync-key')).toHaveValue(parseVaultKey(key)!, { timeout: 15_000 });
  await expect(page.locator('#scan-way')).toHaveCount(0); // the scan ended on the key
  await expect(page.locator('.bad')).toContainText(/No vault answers/, { timeout: 20_000 });
  expect(await jsqr.settled()).toEqual([]);
});

test('r195b 2: with no BarcodeDetector, Scan the code is offered, and jsQR, fetched once the scan starts, reads the frame', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', NO_CAMERA);
  const key = newVaultKey();
  await camera(page, modules(pairingUrl(key)), 'none', '');
  const jsqr = jsqrFetched(page);
  await page.goto('/sync'); await ready(page);
  await page.locator('#sync-have-key').click();
  const scan = page.getByRole('button', { name: 'Scan the code' });
  await expect(scan).toBeVisible();
  expect(await jsqr.settled(), 'nothing fetched before the scan').toEqual([]);
  await scan.click();
  await expect(page.locator('#sync-key')).toHaveValue(parseVaultKey(key)!, { timeout: 20_000 });
  expect((await jsqr.settled()).length).toBe(1);
  await expect(page.locator('.bad')).toContainText(/No vault answers/, { timeout: 20_000 });
});
