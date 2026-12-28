/**
 * Round 438 (the owner, 28 December 2026): the second species list is taken in groups, what people grow first, and holds
 * no species of none of them. Proves:
 *
 * 1. A species goes to the first group that holds it: GRIN's garden and food plants, a genus half grown or more, native in
 *    Canada or the United States, a genus 30% to 50% grown; within a group the queue's own order stands; the rest are held back.
 * 2. The part of a genus that is grown is counted over the species Kew accepts, never its synonyms.
 * 3. Kew's native places: an introduced, extinct or doubtful presence is none, and neither is Greenland, Hawaii or Mexico.
 * 4. GRIN's classes: "ornamental" and "Human food", never a weed, a poison or a medicine.
 * 5. The file as written: its groups' counts come to its lines, each group is in order, and it holds no species of a hand's exception.
 * 6. /about/how names the four groups in their order.
 * 7. A species of the first group says in its record of sources that GRIN records it as a garden or food plant, and of what day (the reviewer's reply 139).
 *
 * On f1b833ca the list was most observed first throughout, 26,329 species, and none of these functions was there: every test FAILED.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import * as v from 'valibot';
import { render } from 'svelte/server';
import Provenance from '../../src/lib/ui/Provenance.svelte';
import { Dossier } from '../../src/lib/dossier/schema';
import { formatQueue, formatSecondQueue, formatSpeciesList, growList, secondRulePages, grownShares, groupSecond, grinGrown, nativeInUsCanada, parseQueue, SECOND_HELD_FILE, SECOND_GROUPS, SECOND_OUT, type Kew, type KewRow, type SecondQueued } from '../../scripts/select-species-lib';

const q = (id: string, name: string, open = 5): SecondQueued => ({ id, name, author: 'L.', family: 'F', open, taxa: [{ id: Number(id), name }], gbifKey: null });

it('r438a 1: the first group that holds it, in the queue\'s order, and the rest held back', () => {
  const all = [q('1', 'Low wild', 90), q('2', 'Third una', 80), q('3', 'Half una', 70), q('4', 'Low native', 60), q('5', 'Half native', 50), q('6', 'Low food', 40), q('7', 'Half edge', 30), q('8', 'Third edge', 20), q('2564094', 'Half out', 10)];
  const shares = new Map([['Half', 0.5], ['Third', 0.3], ['Low', 0.29]]);
  const { groups, held } = groupSecond(all, (id) => all.find((x) => x.id === id)!.name.split(' ')[0], shares, new Set(['6']), new Set(['4', '5', '6']));
  expect(groups.map((g) => g.map((x) => x.name))).toEqual([['Low food'], ['Half una', 'Half native', 'Half edge'], ['Low native'], ['Third una', 'Third edge']]);
  expect(held.map((x) => x.name)).toEqual(['Low wild']);
});

it('r438a 2: a genus is counted over its accepted species', () => {
  const row = (id: string, genus: string, status = 'Accepted', rank = 'Species') => [id, { id, genus, status, rank } as KewRow] as const;
  const kew = { rows: new Map([row('1', 'Aloe'), row('2', 'Aloe'), row('3', 'Aloe', 'Synonym'), row('4', 'Aloe', 'Accepted', 'Variety'), row('5', 'Ficus')]) } as unknown as Kew;
  expect([...grownShares(kew, new Map([['1', 1], ['3', 9]]), new Map([['1', 2], ['4', 5]]))]).toEqual([['Aloe', 0.5], ['Ficus', 0]]);
});

describe('r438a 3 and 4: the two sources', () => {
  const line = (l2: string, l3: string, i = 0, e = 0, d = 0) => `9|77|7|NORTHERN AMERICA|${l2}|Region|${l3}|Area|${i}|${e}|${d}`;
  it('native in Canada or the United States', () => {
    expect([line('76', 'CAL'), line('70', 'ASK'), line('71', 'BRC')].map(nativeInUsCanada)).toEqual(['77', '77', '77']);
    expect([line('76', 'CAL', 1), line('76', 'CAL', 0, 1), line('76', 'CAL', 0, 0, 1), line('70', 'GNL'), line('79', 'MXN'), line('63', 'HAW')].map(nativeInUsCanada)).toEqual([null, null, null, null, null, null]);
  });
  it('garden and food plants', () => {
    expect([['Economic Use - Environmental', 'ornamental'], ['Economic Use - Human food', 'fruit']].map(([p, v]) => grinGrown(p, v))).toEqual([true, true]);
    expect([['Economic Use - Weed', 'potential seed contaminant'], ['Economic Use - Medicines', 'folklore'], ['Economic Use - Vertebrate poisons', 'mammals'], ['Economic Use - Animal food', 'forage']].map(([p, v]) => grinGrown(p, v))).toEqual([false, false, false, false]);
  });
});

it('r438a 5: the file holds what its header says, group by group', () => {
  const text = readFileSync('scripts/species-queue-second.txt', 'utf8'), rows = parseQueue(text, true);
  const said = SECOND_GROUPS.map((g, i) => Number(new RegExp(`[:;] ${i + 1}, ${g}, ([\\d,]+)`).exec(text)![1].replace(/,/g, '')));
  expect(said.every((x) => x > 0)).toBe(true);
  expect(said.reduce((a, b) => a + b)).toBe(rows.length);
  let at = 0;
  for (const c of said) { const open = rows.slice(at, at + c).map((r) => Number(/^open (\d+)/.exec(r.reason)![1])); expect(open.every((x, i) => !i || open[i - 1] >= x)).toBe(true); at += c; }
  // The species held back: in their own file, none of them queued, so nothing the rule found is lost.
  const heldText = readFileSync('scripts/species-second-held.txt', 'utf8'), held = parseQueue(heldText, true), queued = new Set(rows.map((r) => r.kewId));
  expect(heldText).toContain(`# Held: ${held.length.toLocaleString('en-GB')} species`);
  expect(text).toContain(`${held.length.toLocaleString('en-GB')} species in none of the groups are not queued: ${SECOND_HELD_FILE}`);
  expect(held.some((r) => queued.has(r.kewId))).toBe(false);
  for (const id of SECOND_OUT.keys()) expect([...rows, ...held].some((r) => r.kewId === id)).toBe(false);
});

it('r438a 6: the page says the groups in order', () => {
  const how = readFileSync('src/routes/about/how/+page.svelte', 'utf8'), li = /<li id="second">.*?<\/li>/s.exec(how)![0];
  const at = ['garden and food plants in GRIN Taxonomy', 'at least half the species', 'native in Canada or the United States', '30% to 50% do', 'This second list ends there; other species are not queued.'].map((w) => li.indexOf(w));
  expect(at.every((x, i) => x > 0 && (!i || x > at[i - 1]))).toBe(true);
  expect(li).toContain('have a cultivated record');
  expect(li).not.toContain('100,000');
});

it('r438a 7: a species GRIN brought names GRIN in its record, from the queue to its page, and no other does', () => {
  const day = '2026-12-13', name = (id: string) => ({ ...q(id, id === '1' ? 'Low food' : 'Half una') });
  const text = formatSecondQueue(['t'], [{ ...name('1'), grin: day }, name('3')], { open: '2026-09-27', counts: '2026-11-22' });
  const added = growList(formatSpeciesList(['t'], []), null, formatQueue(['t'], []), () => false, 5, '2026-12-30', text).addedText;
  const pages = secondRulePages(added);
  expect(pages.get('k1')!.listed).toEqual({ n: 5, open: '2026-09-27', counts: '2026-11-22', grin: day });
  expect(pages.get('k3')!.listed).toEqual({ n: 5, open: '2026-09-27', counts: '2026-11-22' });
  expect(v.parse(Dossier.entries.listed, pages.get('k1')!.listed)).toHaveProperty('grin', day);
  const words = (id: string) => render(Provenance, { props: { dossier: { built: '2026-12-30T00:00:00Z', upstream: {}, listed: pages.get(id)!.listed } as never, datasets: 0 } }).body.replace(/<!--.*?-->/g, '').replace(/\s+/g, ' ');
  expect(words('k1')).toContain('The list counted no cultivated record of it on 2026-11-22; GRIN Taxonomy (2026-12-13) records it as a garden or food plant. Genebank records are not counted.');
  expect(words('k3')).toContain('The list counted no cultivated record of it on 2026-11-22; genebank records are not counted.');
  // The file: the first group's lines, and no other's.
  const rows = parseQueue(readFileSync('scripts/species-queue-second.txt', 'utf8'), true), named = rows.map((r) => /; GRIN \d{4}-\d{2}-\d{2}$/.test(r.reason));
  const first = named.indexOf(false);
  expect(first).toBeGreaterThan(0);
  expect(named.lastIndexOf(true)).toBe(first - 1);
});
