/**
 * Round 308 (rule 5): the About pages say the two rules as the site applies them, drawn as a reader gets them.
 *
 * 1. /about/data: the names rule in two sentences, the words not printed, the list linked in the site's code, and the
 *    caution, and that one more word (the corrections page's) only keeps a name from leading (the reviewer's reply 58);
 *    GRIN's paragraph says the rule holds for its names, and says the owner's two lists only where they hold a
 *    name (both are empty since the rule took the five).
 * 2. /about/how: one item under the English names, linking the data page's paragraph.
 * 3. /about/formats: where the page file's common names are described, that the rule's names are not in the file.
 * 4. /about/corrections: the hand list's rule printed as a rule (what it does, the owner's reason, the day), with the
 *    pages on which it set a first name back on the day of the counts, and no entry for those pages. Round 308b (the
 *    reviewer's reply 61): where the name stays said as the page shows it (round 314's rule: fourth, behind "more", with
 *    three other names or more; not by the heading with fewer), not "among the page's other names".
 * 5. No sentence of the new words is over 60 words (house rule r84a), and none of them prints a word on the rule's list.
 * On 8171b33d every test FAILED: none of the four held the words.
 */
import { describe, it, expect, vi, afterAll } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import type { Route } from '@playwright/test';
import { _forgetIndex } from '$lib/server/dossiers';
import { mount, stopMounting } from './helpers/mount';
import { slurName } from '$core/names-rule';
import { HAND } from '$core/hand-list';
import { reasonShown } from '$lib/corrections';
import { COUNTS_ON } from '$lib/ui/about-counts';
import { GRIN_EXCLUDED, GRIN_WAITING } from '$dossier/grin-names';

afterAll(stopMounting, 60_000);
const SLOW = 240_000; // the first mount of a file pays for the browser and the transform

vi.mock('$lib/server/lists', async (original) => ({ ...(await original<typeof import('$lib/server/lists')>()), getLists: async () => [null] }));
const { load: dataLoad } = await import('../../src/routes/about/data/+page.server');

const fixtures = (async (u: string | URL) => {
  const p = new URL(String(u), 'http://x').pathname;
  const f = p === '/s/v3/index.json' ? 'fixtures/dossiers/index.json' : p.startsWith('/s/v3/') ? `fixtures/dossiers${p}` : '';
  return f && existsSync(f) ? new Response(readFileSync(f), { headers: { 'content-type': 'application/json' } }) : new Response('{}', { status: 404 });
}) as typeof fetch;
const nothing = (r: Route) => r.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
const flat = (s: string) => s.replace(/\s+/g, ' ').trim();

/** The text of each element named, as the page draws it. */
async function drawn(file: string, ids: string[], data?: unknown): Promise<Record<string, string>> {
  const m = await mount(file, data === undefined ? {} : { data }, { answer: nothing });
  try {
    const out: Record<string, string> = {};
    for (const id of ids) {
      const el = m.page.locator(`#target #${id}`);
      await el.first().waitFor({ state: 'attached' });
      out[id] = flat((await el.first().textContent()) ?? '');
      out[`${id}@html`] = await el.first().innerHTML();
    }
    return out;
  } finally {
    await m.close();
  }
}
const sentences = (s: string) => s.split(/(?<=[.!?])\s+(?=[A-Z(])/);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
function fair(text: string) {
  expect(slurName(text), text).toBe(false);
  for (const s of sentences(text)) expect(words(s), s).toBeLessThanOrEqual(60);
}

describe('r308c: the About pages say the rules', () => {
  it('/about/data: the names rule, its list in the code, the caution; GRIN\'s paragraph points to it', async () => {
    _forgetIndex();
    const data = JSON.parse(JSON.stringify(await dataLoad({ platform: undefined, fetch: fixtures, setHeaders: () => {}, getClientAddress: () => '192.0.2.1' } as never)));
    const p = await drawn('src/routes/about/data/+page.svelte', ['names-rule', 'grin-names'], data);
    expect(p['names-rule']).toBe('A common name that holds one of a short list of slur words is neither shown nor searched, whatever source gives it, in any language; the list is in the site\'s code. The rule finds the names that hold these words, and is not a claim that no other name could offend. One more word, on the corrections page, only keeps a name from leading a page.');
    expect(p['names-rule@html']).toMatch(/href="https:\/\/github\.com\/[^"]+\/blob\/main\/src\/lib\/core\/names-rule\.ts"/);
    expect(p['grin-names']).toContain('The names rule above holds for them as for every source.');
    expect(p['grin-names@html']).toContain('href="#names-rule"');
    // The owner's two lists are said only where they hold a name: today neither does.
    expect(GRIN_EXCLUDED.length + GRIN_WAITING.length).toBe(0);
    expect(p['grin-names']).not.toContain('Neither list');
    fair(p['names-rule']);
    fair(p['grin-names']);
  }, SLOW);
  it('/about/how: one item under the English names, to the data page', async () => {
    const p = await drawn('src/routes/about/how/+page.svelte', ['names-slurs']);
    expect(p['names-slurs']).toBe('A name that holds one of a short list of slur words is left out before these rules pick the name a page leads with, from every source and in every language, so it is neither shown nor searched (the data page).');
    expect(p['names-slurs@html']).toContain('href="/about/data#names-rule"');
    fair(p['names-slurs']);
  }, SLOW);
  it('/about/formats: the page file\'s common names leave out the rule\'s', async () => {
    const p = await drawn('src/routes/about/formats/+page.svelte', ['dossier-names-rule']);
    expect(p['dossier-names-rule']).toBe('A common name that holds one of the words of the site\'s names rule (the data page) is not in the file, in any language; the record of the source that gave it says how many were left out.');
    fair(p['dossier-names-rule']);
  }, SLOW);
  it('/about/corrections: the hand list\'s rule as a rule, with the pages it set back on the day of the counts', async () => {
    const p = await drawn('src/routes/about/corrections/+page.svelte', ['hand-rules', 'hand-rules-what', 'hand-rules-list .day', 'hand-rules-list .what', 'hand-rules-list .whose', 'hand-rules-list li:nth-child(2) .day', 'hand-rules-list li:nth-child(2) .what', 'hand-rules-list li:nth-child(2) .whose']);
    // Round 308b: "Wandering Jew" beside "Hottentot" (the reviewer's reply 62), each with its own count.
    expect(p['hand-rules']).toBe('Words that set a name back (2)');
    expect(p['hand-rules-what']).toBe('A name holding one of these words never leads a page, and is not among the first three names shown. This holds on every page, now and later, so no page needs an entry of its own. The name stays in the page\'s data and in the search; under the page\'s heading it is shown fourth, behind "more", where the page has three other names or more, and not at all where it has fewer.');
    fair(p['hand-rules-what']);
    const r = HAND.rules![0];
    const first = COUNTS_ON.ruleFirst![r.word];
    expect(first.n).toBeTypeOf('number');
    expect(p['hand-rules-list .day']).toBe(r.day);
    expect(p['hand-rules-list .what']).toBe(`Every English name holding "${r.word}"; on ${first.on} it set the first name back on ${first.n} page${first.n === 1 ? '' : 's'}`);
    expect(p['hand-rules-list .whose']).toBe(reasonShown(r.why)); // round 426: without the bracket that names the list's own papers
    fair(p['hand-rules-list .what']);
    fair(p['hand-rules-list .whose']);
    // The reviewer's line for "Wandering Jew" (reply 62): its count and day are the last index step's, each rule's own.
    const wj = COUNTS_ON.ruleFirst!['Wandering Jew'];
    expect(wj.n).toBeGreaterThan(0);
    expect(p['hand-rules-list li:nth-child(2) .day']).toBe('2026-12-20');
    expect(p['hand-rules-list li:nth-child(2) .what']).toBe(`Every English name holding "Wandering Jew"; on ${wj.on} it set the first name back on ${wj.n} page${wj.n === 1 ? '' : 's'}`);
    expect(p['hand-rules-list li:nth-child(2) .whose']).toBe('an antisemitic name: a name holding it never leads a page, on every page, now and later');
  }, SLOW);
});
