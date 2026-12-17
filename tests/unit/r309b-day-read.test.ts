/**
 * Round 309 (the reviewer's reply 15; rule 1: every figure from where and of what day; the owner's D52). Proves:
 *
 * 1. `sourceLineOf` and `sourceLineText`: one line for a species, its sources by name and the day read once where they
 *    agree ("… · read 30 November 2026", the hero card's line), each source with its own day where they differ; several
 *    species (the pair, Compare) one line where theirs are the same text, else one a species, named.
 * 2. `READ_DAY` reads a single day, the six panels' ISO day, and round 311's span ("read between 19 October and
 *    17 December 2026"); `readWords` writes the span with the year once where both days share it.
 * 3. The list of every page that shows a habitat figure (`HABITAT_PAGES`): Compare, the pair, the hero, a plant's record,
 *    the payoff and the species page 'held'; the list pages 'not yet', each for round 311 (round 311 turned them 'held'); the share card 'no figure';
 *    every page the reviewer and the owner named is in it. A page is never dropped: the list's keys are held here.
 * 4. The five rows: the front page's pair and Compare draw them from one list (`PAIR_ROWS`), so Compare holds every label
 *    the pair shows, in the same words; the pair's foot no longer claims a source it does not name.
 * 5. A species' sheet (what a plant's record and its payoff read) carries the sources and the days read, from the record
 *    of sources (`upstream`), so the record's line is the species page's; a sheet built before has none and the record
 *    sends the reader to the species page for the day.
 *
 * On 3073e80f: 1, 2, 3 and 5 FAILED at their imports (no source-line.ts, no habitat-pages.ts, no `src` in a sheet); 4
 * FAILED: the pair's rows were written out in the front page alone and its foot read "Each figure from its species page,
 * with its source." beside five figures with no source named, and Compare's cold row was the cold floor (3.7 °C for
 * Astrophytum asterias where the pair said 1.3 °C, the reviewer's reply 15).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { sourceLineOf, sourceLineText, sourceLinesOf, readWords, READ_DAY } from '$lib/ui/ref/source-line';
import { HABITAT_PAGES } from '$lib/ui/ref/habitat-pages';
import { PAIR_ROWS, pairSide } from '$lib/ui/front-pair';
import { sixPropsOf } from '$lib/ui/ref/six-props';
import { sheetOf } from '$dossier/sheet';
import { parseDossier } from '$dossier/schema';

const SRC = {
  extremes: 'NASA POWER (MERRA-2) daily 1981–2024, cell 0.5°',
  normals: 'CHELSA V2.1 1981–2010 climatology, 0.05° cells (each the mean of ~36 1 km pixels)',
  elevation: 'ETOPO 2022, 60 arc-second',
  climateDay: '2026-11-30T10:00:00Z',
  extremesDay: '2026-11-30T10:05:00Z'
};

describe('r309b 1: one source line, from the fields the six read', () => {
  it('the hero card\'s line, its sources to their first comma and the day once', () => {
    expect(sourceLineText(sourceLineOf(SRC)!)).toBe('NASA POWER (MERRA-2) daily 1981–2024 · CHELSA V2.1 1981–2010 climatology · ETOPO 2022 · read 30 November 2026');
  });
  it('each source its own day where they were read on different days', () => {
    expect(sourceLineText(sourceLineOf({ ...SRC, extremesDay: '2026-10-19' })!)).toBe('NASA POWER (MERRA-2) daily 1981–2024, read 19 October 2026 · CHELSA V2.1 1981–2010 climatology, read 30 November 2026 · ETOPO 2022, read 30 November 2026');
  });
  it('no NASA POWER where no extremes are shown; none at all without a climate', () => {
    expect(sourceLineText(sourceLineOf({ ...SRC, extremes: null })!)).toBe('CHELSA V2.1 1981–2010 climatology · ETOPO 2022 · read 30 November 2026');
    expect(sourceLineOf(null)).toBeNull();
  });
  it('several species: one line where theirs agree, else one each, named', () => {
    expect(sourceLinesOf([{ name: 'A a', src: SRC }, { name: 'B b', src: SRC }])).toEqual([{ name: null, text: sourceLineText(sourceLineOf(SRC)!) }]);
    const two = sourceLinesOf([{ name: 'A a', src: SRC }, { name: 'B b', src: { ...SRC, climateDay: '2026-12-17', extremesDay: '2026-12-17' } }]);
    expect(two.map((l) => l.name)).toEqual(['A a', 'B b']);
    expect(two[1].text).toMatch(/read 17 December 2026$/);
  });
});

describe('r309b 2: the reader of a day read', () => {
  it('a day, the panels\' ISO day and a span', () => {
    for (const t of ['read 30 November 2026', 'read 2026-11-30', 'read between 19 October and 17 December 2026', 'read between 30 December 2025 and 2 January 2026']) expect(t).toMatch(READ_DAY);
    for (const t of ['no rainy season to read', 'built 2026-11-30', 'read November']) expect(t).not.toMatch(READ_DAY);
  });
  it('the browser spec (r309c) reads the same pattern', () => {
    const spec = readFileSync('tests/e2e/r309c-day-read.spec.ts', 'utf8');
    expect(spec).toContain(`const READ_DAY = ${READ_DAY.toString()};`);
  });
  it('readWords: a day, and a span with the year once where both share it', () => {
    expect(readWords('2026-11-30')).toBe('read 30 November 2026');
    expect(readWords('2026-10-19', '2026-12-17')).toBe('read between 19 October and 17 December 2026');
    expect(readWords('2025-12-30', '2026-01-02')).toBe('read between 30 December 2025 and 2 January 2026');
    expect(readWords(null)).toBeNull();
  });
});

describe('r309b 3: every page that shows a habitat figure, in one list', () => {
  const p = HABITAT_PAGES;
  it('held in round 309: the species page, Compare, the hero, the pair, a plant\'s record and its payoff', () => {
    for (const k of ['species', 'compare', 'hero', 'pair', 'record', 'payoff']) expect(p[k]?.state, k).toBe('held');
  });
  // Round 311 turned the list pages to 'held' (r311a holds each line); here, that each is still listed, with its round.
  it('the list pages, each held by round 311; the share card shows no figure', () => {
    for (const k of ['today', 'frost', 'search', 'labels', 'browse', 'sheet', 'similar', 'growers']) expect([p[k]?.state, p[k]?.round], k).toEqual(['held', 311]);
    expect(p.share.state).toBe('no figure');
  });
  it('no page dropped: the keys are these, at least', () => {
    expect(Object.keys(p).sort()).toEqual(expect.arrayContaining(['browse', 'compare', 'frost', 'growers', 'hero', 'labels', 'pair', 'payoff', 'record', 'search', 'share', 'sheet', 'similar', 'species', 'today']));
    for (const v of Object.values(p)) expect(['held', 'not yet', 'no figure']).toContain(v.state);
  });
});

describe('r309b 4: the five rows, one list for the pair and Compare', () => {
  const front = readFileSync('src/routes/+page.svelte', 'utf8');
  const compare = readFileSync('src/routes/compare/+page.svelte', 'utf8');
  it('the pair\'s words', () => {
    expect(PAIR_ROWS.map((r) => r.label)).toEqual(['Coldest night of a typical year', 'Coldest on record', 'Warmest month, daily high', 'Rain in a year', 'Light, low to high month']);
  });
  it('both pages draw the rows from PAIR_ROWS, and neither writes a row\'s label itself', () => {
    for (const src of [front, compare]) {
      expect(src).toMatch(/\{#each PAIR_ROWS as r \(r\.key\)\}/);
      for (const r of PAIR_ROWS) expect(src.includes(`>${r.label}<`), r.label).toBe(false);
    }
  });
  it('the pair\'s foot says no more than it shows; its sources are drawn under the rows', () => {
    expect(front).toContain('<span>Each figure from its species page.</span>');
    expect(front).not.toContain('Each figure from its species page, with its source.');
  });
  it('a side carries the six\'s sources, so the pair\'s line is the species page\'s', () => {
    const d = parseDossier(JSON.parse(readFileSync('fixtures/dossiers/s/v3/k2735933.json', 'utf8')));
    const side = pairSide(d.slug, d.name.scientific, sixPropsOf(d))!;
    expect(side.src).toEqual(sixPropsOf(d)!.src);
  });
});

describe('r309b 5: a species\' sheet carries its sources and days read', () => {
  const d = parseDossier(JSON.parse(readFileSync('fixtures/dossiers/s/v3/k2735933.json', 'utf8')));
  it('the day of the record of sources, the sources to their first comma', () => {
    const s = sheetOf(d);
    expect(s.src?.climateDay).toBe(d.upstream['climate']!.at!.slice(0, 10));
    expect(s.src?.normals).toBe(d.climate.status === 'ok' ? d.climate.src.normals.split(',')[0].trim() : undefined);
    expect(sourceLineText(sourceLineOf(s.src)!)).toMatch(READ_DAY);
  });
  it('no sources on a sheet with no climate', () => {
    expect(sheetOf({ ...d, climate: { status: 'none' } } as typeof d).src).toBeUndefined();
  });
  it('the record draws the line from the sheet, and without it sends the reader to the species page', () => {
    const rec = readFileSync('src/routes/plants/[acc]/+page.svelte', 'utf8');
    expect(rec).toContain('its species page</a> says the day each was read.');
  });
});
