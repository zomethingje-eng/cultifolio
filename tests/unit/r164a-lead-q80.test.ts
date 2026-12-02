/**
 * Round 164 (the look hand-off's 58; the owner's decision of 2 December 2026): the lead photograph's large sizes at quality 80.
 *
 * Proves: a lead's `q80/` path is its copy's path under `q80/`, for a JPEG only; the sizes made are the lead's large size
 * and each srcset address wider than 500 px, the same list for the page and the copy step; the pass reads each from the
 * site's copy, keeps the made-again bytes only where they save a tenth or more and the copy's own bytes otherwise, says a
 * copy not up as "no copy yet" and leaves it for the next run, lists what is up and asks it no more; and a page asks
 * `q80/` only once `LEAD_Q80` is on.
 *
 * On 1065f02: no `leadKey`, `leadBig` or scripts/img-lead.ts. FAILED.
 */
import { describe, it, expect } from 'vitest';
import { mkdtempSync, readFileSync, existsSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { leadKey, leadImgUrl, imgUrl, imgSrcset, LEAD_Q80, IMG_ORIGIN } from '../../src/lib/core/img';
import { leadBig } from '../../src/lib/dossier/img-wanted';
import { photoOf } from '../../src/lib/dossier/photo-size';
import { makeLeads } from '../../scripts/img-lead';

const INAT = 'https://inaturalist-open-data.s3.amazonaws.com/photos/123/medium.jpg';
const INAT_PNG = 'https://inaturalist-open-data.s3.amazonaws.com/photos/124/large.png';

describe('r164a: which sizes, and their paths', () => {
  it('a JPEG copy has a q80 path beside it; a PNG keeps its copy', () => {
    expect(leadKey('https://inaturalist-open-data.s3.amazonaws.com/photos/123/large.jpg')).toBe('q80/inat/123/large.jpg');
    expect(leadKey(INAT_PNG)).toBeNull();
    expect(leadKey('https://example.org/a.jpg')).toBeNull();
  });
  it('the lead sizes a desktop can take: the large size, and no address of 500 px or less', () => {
    const hero = { url: INAT };
    const big = leadBig(hero);
    expect(big).toContain(photoOf(hero, 'large'));
    expect(big.some((u) => /\/medium\./.test(u))).toBe(false);
  });
  it('the page asks q80 only once LEAD_Q80 is on; the srcset changes only the lead sizes it is given', () => {
    const large = photoOf({ url: INAT }, 'large');
    if (LEAD_Q80) expect(leadImgUrl(large)).toBe(`${IMG_ORIGIN}/q80/inat/123/large.jpg`);
    else expect(leadImgUrl(large)).toBe(imgUrl(large));
    const s = imgSrcset(`${INAT} 500w, ${large} 1024w`, new Set([large]))!;
    expect(s.split(', ')[0]).toBe(`${imgUrl(INAT)} 500w`);
    expect(s.split(', ')[1]).toBe(`${leadImgUrl(large)} 1024w`);
  });
});

describe('r164a: the pass', () => {
  const run = async (root: string, answers: Record<string, { status: number; bytes?: Uint8Array } | null>, encode: (b: Uint8Array) => Promise<Uint8Array>) => {
    const ups: string[][] = [];
    const leads = new Map(Object.keys(answers).map((k) => [`q80/${k}`, k] as [string, string]));
    const r = await makeLeads({ root, leads, log: () => {}, fetchCopy: async (k) => answers[k], encode, exec: async (_c, args, _o) => { ups.push(readdirSync(args[1], { recursive: true }).map(String)); return 0; } });
    return { r, ups };
  };
  it('keeps the smaller bytes where they save a tenth, the copy\'s own otherwise; a copy not up is left for the next run', async () => {
    const root = mkdtempSync(join(tmpdir(), 'r164a-'));
    const big = new Uint8Array(1000).fill(1), small = new Uint8Array(300).fill(2);
    const { r } = await run(root, { 'inat/1/large.jpg': { status: 200, bytes: big }, 'inat/2/large.jpg': { status: 200, bytes: small }, 'inat/3/large.jpg': { status: 404 }, 'inat/4/large.jpg': null }, async (b) => (b.length === 1000 ? new Uint8Array(360) : new Uint8Array(290)));
    expect(r.code).toBe(0);
    expect(r.made).toBe(1);
    expect(r.kept).toBe(1);
    expect(r.left).toBe(2);
    expect(r.line).toContain('1 with no copy yet, 1 not answered');
    const done = readFileSync(join(root, 'bulk/img/q80-done.txt'), 'utf8').split('\n').filter(Boolean).sort();
    expect(done).toEqual(['q80/inat/1/large.jpg', 'q80/inat/2/large.jpg']);
    // The next run asks only what is left.
    const asked: string[] = [];
    await makeLeads({ root, leads: new Map([['q80/inat/1/large.jpg', 'inat/1/large.jpg'], ['q80/inat/3/large.jpg', 'inat/3/large.jpg']]), log: () => {}, fetchCopy: async (k) => { asked.push(k); return { status: 404 }; }, exec: async () => 0 });
    expect(asked).toEqual(['inat/3/large.jpg']);
    expect(existsSync(join(root, 'bulk/img/q80-batch-0'))).toBe(false);
  });
  it('an encoding that fails keeps the copy\'s own bytes, so the path is there all the same', async () => {
    const root = mkdtempSync(join(tmpdir(), 'r164a-'));
    const { r } = await run(root, { 'gbif/1024/1/a.jpg': { status: 200, bytes: new Uint8Array(50) } }, async () => { throw new Error('not an image'); });
    expect(r.kept).toBe(1);
    expect(readFileSync(join(root, 'bulk/img/q80-done.txt'), 'utf8')).toBe('q80/gbif/1024/1/a.jpg\n');
  });
  it('a real JPEG made again at quality 80 is a JPEG', async () => {
    const { encodeQ80 } = await import('../../scripts/img-lead');
    const sharp = (await import('sharp')).default;
    const src = await sharp({ create: { width: 64, height: 48, channels: 3, background: { r: 200, g: 120, b: 40 } } }).jpeg({ quality: 100 }).toBuffer();
    const out = await encodeQ80(new Uint8Array(src));
    expect([out[0], out[1]]).toEqual([0xff, 0xd8]);
    expect((await sharp(out).metadata()).width).toBe(64);
  });
});
