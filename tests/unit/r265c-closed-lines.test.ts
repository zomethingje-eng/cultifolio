/**
 * Round 265 (UX-3's round 109, item 4 and its rule check): the closed lines. Each section's line is made by a fixed rule
 * from what the section holds, with its own words where a value is missing, and never from what a tile's face or a chip
 * shows at a phone's width ("by construction": the fields each rule reads are listed, and none is one of those).
 * On 6acb6df7 (before round 265): src/lib/ui/ref/closed-lines.ts did not exist; this file FAILED.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { closedLines, nativeShort, READS, SOURCES, FACES, CHIPS, type LineInput } from '../../src/lib/ui/ref/closed-lines';

const base: LineInput = { quote: null, kew: null, family: 'Welwitschiaceae', native: ['Angola', 'Namibia'], asCultigen: '', record: { lowC: -3.2, year: 1987, frost: 'frost on about 2 nights a year' }, seasonLead: 'Rain falls in February and March', site: null, photos: 12, near: 4, genus: 'Welwitschia', siblings: 0, otherNames: 2, registers: 6, works: 30, firstDecade: 1860 };
const t = (c: number) => `${c.toFixed(1)} °C`;

describe('r265c closed lines', () => {
  it('each rule reads only its listed fields: changing any other field leaves its line as it was', () => {
    const keys = Object.keys(base) as (keyof LineInput)[];
    const alt: Record<keyof LineInput, unknown> = { quote: 'Welwitschia is a monotypic genus.', kew: { lifeform: 'subshrub', climate: 'desert or dry shrubland' }, family: 'Other', native: ['Chile'], asCultigen: ' (as a cultigen)', record: { lowC: 1, year: 2001, frost: null }, seasonLead: 'Dry all year', site: 'Leeds', photos: 1, near: 0, genus: 'Other', siblings: 3, otherNames: 0, registers: 1, works: 0, firstDecade: null };
    const before = closedLines(base, t);
    for (const [sec, reads] of Object.entries(READS) as [keyof typeof READS, readonly string[]][]) {
      for (const k of keys.filter((x) => !reads.includes(x))) {
        const after = closedLines({ ...base, [k]: alt[k] } as LineInput, t);
        expect(after[sec], `${sec} changed when ${k} changed`).toBe(before[sec]);
      }
    }
  });

  it('no field a line reads is what a tile face or a chip shows', () => {
    const shown = [...FACES, ...CHIPS].map((x) => x.replace(/^d\./, '').replace(/^mean of /, ''));
    for (const [k, src] of Object.entries(SOURCES)) {
      const path = src.replace(/^d\./, '').replace(/^climate\./, '');
      expect(shown, `${k} reads ${src}`).not.toContain(path);
    }
  });

  it("the species page builds each line's input from the expression SOURCES names", () => {
    const page = readFileSync('src/routes/species/[slug]/+page.svelte', 'utf8');
    // Round 270: the input is one block, `lineIn`, which the closed lines and the desktop index's facts both read.
    const block = page.slice(page.indexOf('const lineIn = $derived('), page.indexOf('const lines = $derived('));
    expect(block.length).toBeGreaterThan(100);
    for (const [k, src] of Object.entries(SOURCES)) {
      // The record's input runs over several lines: its field is read from the block from "record:" to "seasonLead:".
      const line = k === 'record' ? block.slice(block.indexOf('record:'), block.indexOf('seasonLead:')) : (block.split('\n').find((l) => new RegExp(`^\\s*${k}(?::|,\\s*$)`).test(l)) ?? '');
      expect(line, `the page's ${k}`).toContain(src);
    }
  });

  it('a missing value keeps its own words, never none (rule 2)', () => {
    const l = closedLines({ ...base, native: [], record: null, photos: 0, works: 0, otherNames: 0 }, t);
    expect(l.what).toBe('Welwitschiaceae · native range not recorded by Kew');
    expect(l.wild).toBe('Native range not recorded by Kew');
    expect(l.cold).toBeNull();
    expect(l.registers).toBe('no other name · 6 registers');
    expect(l.growing).toBe('No location set yet'); // round 269: UX-5 7.2's "your location" (was "No site set yet")
  });

  // Round 269 (UX-5 4.2): "What it is" shows the quotation's opening with "Wikipedia" after it, or Kew's description where
  // there is none. On da54ee79 this FAILED: the line was the family and the native range whatever the section held.
  it('What it is: the quotation, else Kew\'s description, else the family and range', () => {
    expect(closedLines({ ...base, quote: 'Welwitschia is a monotypic genus.' }, t).what).toBe('“Welwitschia is a monotypic genus.” Wikipedia');
    expect(closedLines({ ...base, kew: { lifeform: 'subshrub', climate: 'desert or dry shrubland' } }, t).what).toBe("“subshrub” · “desert or dry shrubland”, Kew's description");
    expect(closedLines({ ...base, kew: { lifeform: ' ', climate: null } }, t).what).toBe('Welwitschiaceae · native to Angola and Namibia');
  });

  it('the lines as written', () => {
    const l = closedLines(base, t);
    expect(l.what).toBe('Welwitschiaceae · native to Angola and Namibia');
    expect(l.cold).toBe('Record low -3.2 °C in 1987 · frost on about 2 nights a year');
    expect(l.photos).toBe('12 photographs, each with its credit');
    expect(l.related).toBe('4 species with a similar habitat climate');
    expect(l.literature).toBe('30 works since the 1860s');
    expect(nativeShort(['A', 'B', 'C', 'D'])).toBe('4 regions');
  });
});

import { firstSentence } from '../../src/lib/ui/ref/brief';
describe('r265c the brief\'s first sentence (item 3)', () => {
  it('ends at the first ". " of a plain run; a figure or a name never ends one; nothing is rewritten', () => {
    const runs = [{ t: 'In habitat, ' }, { t: 'Copiapoa cinerea', i: true }, { t: ' has a coldest night of ' }, { t: '4.5 °C', b: true }, { t: '. The record low is ' }, { t: '1.2 °C', b: true }, { t: '.' }];
    const { first, rest } = firstSentence(runs);
    expect(first.map((r) => r.t).join('')).toBe('In habitat, Copiapoa cinerea has a coldest night of 4.5 °C.');
    expect(rest.map((r) => r.t).join('')).toBe('The record low is 1.2 °C.');
    expect(first.map((r) => r.t).join('') + ' ' + rest.map((r) => r.t).join('')).toBe(runs.map((r) => r.t).join(''));
    expect(firstSentence([{ t: 'One sentence only.' }]).rest).toEqual([]);
    expect(firstSentence([{ t: 'subsp. ', i: true }, { t: 'x' }]).rest).toEqual([]);
  });
});

describe("r265c the year's closed phrase (item 4)", () => {
  it('every season branch has one, and none states a figure: no rain, temperature or range formatter in it', () => {
    const src = readFileSync('src/lib/core/sheet.ts', 'utf8');
    const closed = [...src.matchAll(/^\s*closed = (.+);$/gm)].map((m) => m[1]);
    const leads = [...src.matchAll(/^\s*lead = `/gm)];
    expect(closed.length).toBe(leads.length);
    for (const c of closed) expect(c, c).not.toMatch(/RAIN\(|T1\(|DT\(|ruleRain\(|ruleDeltaT\(|\d+\s*(mm|in|°)/);
  });
});
