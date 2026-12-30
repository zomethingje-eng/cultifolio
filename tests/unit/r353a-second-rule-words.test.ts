/**
 * Round 353 (the plan for 100,000 species; the reviewer's reply 69, Design's hand-off): the words of the list's second
 * rule. Proves:
 *
 * 1. A species the additions hold by the second rule gives its page that line's figures and days; no other does, and the
 *    dossier's schema keeps them.
 * 2. The line is in the record of sources ("Where this page came from") and nowhere else, says the observations are "not
 *    marked cultivated", never "wild", and never that nobody grows the plant.
 * 3. /about/how says the second rule only once it has brought a species, from the day the additions give (`SECOND_SINCE`).
 * 4. The site's line is one constant, and the front page, the footer's sentence, the share card and the manifest say it.
 *
 * On round 352 the line, the field and the constant did not exist: every test FAILED.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import * as v from 'valibot';
import { ADDED_FILE, LIST_MAGIC, parseSpeciesList, secondRuleOf, secondRulePages } from '../../scripts/select-species-lib';
import { Dossier } from '../../src/lib/dossier/schema';
import { SITE_REACH, SITE_SHORT } from '../../src/lib/ui/site-words';
import { OG_ALT } from '../../src/lib/ui/ref/head';
import { SECOND_SINCE, dayInWords } from '../../src/lib/ui/second-since';

const read = (f: string) => readFileSync(f, 'utf8');
const files = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(`${d}/${e.name}`) : [`${d}/${e.name}`]));

describe('r353a 1: which pages carry it', () => {
  it('the second rule\'s species by page id, with their count and both days, and by the id a new page is built under', () => {
    const text = `${LIST_MAGIC}\n12\tAloe alpha\tL.\tAizoaceae\topen 40 of 2026-09-27, counts of 2026-11-22, as 712 Aloe alpha; queued, added 2027-01-02\t9012\n13\tAloe beta\tL.\tAizoaceae\tinat 2 + gbif 0; queued, added 2027-01-02\t9013\n`;
    expect([...secondRulePages(text)]).toEqual(['k12', 'g9012'].map((id) => [id, { listed: { n: 40, open: '2026-09-27', counts: '2026-11-22' }, inat: { id: 712, name: 'Aloe alpha', day: '2026-09-27' } }]));
  });
  it('the schema holds the field, and refuses one without its days', () => {
    const f = Dossier.entries.listed;
    expect(v.parse(f, { n: 40, open: '2026-09-27', counts: '2026-11-22' })).toEqual({ n: 40, open: '2026-09-27', counts: '2026-11-22' });
    expect(v.safeParse(f, { n: 40 }).success).toBe(false);
    expect(v.parse(f, undefined)).toBeUndefined();
  });
});

it('r353a 2: the line is in the record of sources alone, and claims no more than the counts', () => {
  const src = read('src/lib/ui/Provenance.svelte');
  const line = /\{#if dossier\.listed\}.*?<\/p>\{\/if\}/s.exec(src)?.[0] ?? '';
  expect(line).toContain('open-licence, research-grade observations of it{#if l.as?.length}, as {asNames(l.as)},{/if} not marked cultivated. The list counted no cultivated record of it on {l.counts}; {#if l.grin}GRIN Taxonomy ({l.grin}) records {#if grinUnder}{grinUnder}, as a food{:else}it as a garden or food plant{/if}. Genebank{:else}genebank{/if} records are not counted.');
  expect(line).not.toMatch(/\bwild\b|nobody|not grown|uncultivated/i);
  const others = files('src').filter((f) => /\.(svelte|ts)$/.test(f) && /\.listed\.n\b|Here by .{0,40}second rule/.test(read(f)) && !f.endsWith('Provenance.svelte'));
  expect(others).toEqual([]);
});

it('r353a 3: /about/how\'s day is the additions\' first of the second rule, and none while there is none', () => {
  const days = existsSync(ADDED_FILE) ? parseSpeciesList(read(ADDED_FILE)).filter((e) => secondRuleOf(e.reason)).map((e) => e.reason.slice(-10)).sort() : [];
  expect(SECOND_SINCE).toBe(days[0] ?? null);
  expect(dayInWords('2027-01-02')).toBe('2 January 2027');
  const how = read('src/routes/about/how/+page.svelte');
  expect(how).toContain('{#if SECOND_SINCE}<li id="second">');
  expect(how).toContain('of the same genus as a plant people grow, and nothing more');
  expect(how).toContain('does not mean that nobody grows it');
});

it('r353a 4: one line for the site, wherever it is said', () => {
  expect(SITE_REACH).toBe('A reference for the plants people grow and their wild relatives');
  expect(SITE_SHORT).toBe(`${SITE_REACH}, with a private plant record.`);
  expect(OG_ALT).toContain(`${SITE_REACH}. More than `);
  expect(read('scripts/dev/og.html')).toContain(`<p class="line">${SITE_REACH}</p>`);
  expect(JSON.parse(read('static/app/manifest.webmanifest')).description).toBe(SITE_SHORT);
  // No page still says the old line whole.
  for (const f of files('src').filter((x) => /\.(svelte|ts|html)$/.test(x))) expect(read(f), f).not.toMatch(/A reference for the plants people grow(?! and their wild relatives)/);
});
