/**
 * Round 342 (the reviewer's reply 52): /changes draws each round's reader sentence under its heading, before its lines,
 * from the same field the Atom entry's title reads (`reader` in src/lib/changes/rounds.ts). No version of the page had
 * drawn it; the round files said it did. On main (59f51fc7) both tests FAILED: no `.reader` under any heading.
 */
import { test, expect } from '@playwright/test';
import { ready } from './helpers/smoke';
import { NO_STATE } from './helpers/folds';
import { ROUNDS } from '../../src/lib/changes/rounds';

test('r342a 1: every round on /changes has its reader sentence under its heading, before its lines, as the feed titles it @phone', async ({ page, request }) => {
  await page.goto('/changes'); await ready(page);
  await expect(page.locator('article.changes section .reader')).toHaveText(ROUNDS.map((r) => r.reader));
  // Each sentence sits between its heading and its lines.
  const order = await page.locator('article.changes section').evaluateAll((ss) => ss.map((s) => [...s.children].map((c) => c.tagName.toLowerCase() + (c.classList.contains('reader') ? '.reader' : '')).slice(0, 3).join(' ')));
  expect(new Set(order)).toEqual(new Set(['h3 p.reader ul']));
  // The feed's titles (its newest 50 rounds, `atomOf`) are "Round N: " and the same sentence.
  const atom = await (await request.get('/changes.atom')).text();
  const unesc = (t: string) => t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  const titles = [...atom.matchAll(/<entry>\s*<id>[^<]*<\/id>\s*<title>([^<]*)<\/title>/g)].map((m) => unesc(m[1]));
  expect(titles).toEqual(ROUNDS.slice(0, 50).map((r) => `Round ${r.n}: ${r.reader}`));
});

test('r342a 2: with scripts off, the server\'s /changes already has the sentence under each heading', async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, storageState: NO_STATE, serviceWorkers: 'block', baseURL });
  try {
    const p = await ctx.newPage();
    await p.goto('/changes'); // the server's HTML, on purpose: what a reader with no script gets
    await expect(p.locator('#round-339 .reader')).toHaveText(ROUNDS.find((r) => r.n === 339)!.reader);
    await expect(p.locator('article.changes section .reader')).toHaveCount(ROUNDS.length);
  } finally {
    await ctx.close();
  }
});
