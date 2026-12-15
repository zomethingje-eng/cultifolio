/**
 * Round 264 (docs/PLAN-264.md; UX-3 round 110, item A; the owner's answer of 14 December 2026: no reorder, one line above
 * the results). `mostGrownUnder` ($core/search) names the species most grown under the name typed, where one grown ten
 * times the first result or more, and 1,000 times or more, holds every word typed in an English name; the results keep
 * their order. The line's words ($core/grown-line) give the count the label the site gives it, never "growers' records".
 *
 * 1. "pothos": the species of Pothos stay first; the line is Epipremnum aureum ("Golden pothos", 25,705).
 * 2. The line states the counts: where the name typed is the first result's own and a much-grown species carries it too,
 *    the line names that species and the first stays first; where the counts are under ten times, or under 1,000, or the
 *    words are not whole words of a name, there is no line.
 * 3. The words, and /about/how says the rule with the code's figures.
 *
 * On cc1a540e: FAILED (no mostGrownUnder in src/lib/core/search.ts; no src/lib/core/grown-line.ts; no
 * #most-grown-line on /about/how).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { prepare, search, mostGrownUnder, GROWN_LINE_RATIO, GROWN_AMONG_NAMES, type Searchable } from '$core/search';
import { mostGrownText, readMostGrown, GROWN_COUNT_WORDS, MOST_GROWN_LEAD } from '$core/grown-line';

type E = Searchable & { slug: string };
const e = (name: string, grown: number, common?: string, commons: string[] = []): E => ({ name, slug: name.toLowerCase().replace(/[^a-z]+/g, '-'), grown, ...(common ? { common } : {}), commons, photos: 10 });
const INDEX: E[] = [
  e('Pothos chinensis', 20, 'Pothos'),
  e('Pothos scandens', 5),
  e('Pothos longipedunculatus', 2),
  e('Epipremnum aureum', 25705, "Devil's ivy", ['Golden pothos', 'Money plant']),
  e('Epipremnum pinnatum', 468, 'Centipede tongavine', ['Dragon-tail plant']),
  e('Ageratum conyzoides', 300, 'Billygoat weed', ['Tropical whiteweed']),
  e('Catharanthus roseus', 31000, 'Madagascar periwinkle', ['Billygoat weed']),
  e('Crassula ovata', 30000, 'Jade plant'),
  e('Crassula arborescens', 2000, 'Silver jade plant'),
  e('Acaciella glauca', 0, 'Redwood'),
  e('Taxodium mucronatum', 900, 'Mexican redwood')
];
const prepared = prepare(INDEX);
const ask = (q: string) => { const ranked = search(prepared, q); return { first: ranked[0]?.name, line: mostGrownUnder(ranked, q)?.name ?? null }; };

describe('r264d 1: the line names the much-grown species; the order is not changed', () => {
  it('"pothos": a Pothos first, the line Epipremnum aureum', () => {
    const r = ask('pothos');
    expect(r.first).toMatch(/^Pothos /);
    expect(r.line).toBe('Epipremnum aureum');
  });
});

describe('r264d 2: the line states the counts, and only where they say so', () => {
  it('the name typed is the first result\'s own ("billygoat weed", Ageratum conyzoides): the first stays first, the line names the much-grown holder', () => {
    expect(ask('billygoat weed')).toEqual({ first: 'Ageratum conyzoides', line: 'Catharanthus roseus' });
  });
  it('a holder under ten times the first: no line ("jade plant": Crassula arborescens is not ten times C. ovata)', () => {
    expect(ask('jade plant')).toEqual({ first: 'Crassula ovata', line: null });
  });
  it('a holder under 1,000: no line, though the first is grown none ("redwood": Taxodium mucronatum, 900)', () => {
    expect(ask('redwood')).toEqual({ first: 'Acaciella glauca', line: null });
  });
  it('words that are not whole words of a name: no line ("pot" is no word of "Golden pothos")', () => {
    expect(mostGrownUnder(search(prepared, 'pot'), 'pot')).toBe(null);
  });
  it('the figures are the code\'s: ten times, and 1,000 as the search\'s "grown 1,000 times or more"', () => {
    expect(GROWN_LINE_RATIO).toBe(10);
    expect(GROWN_AMONG_NAMES).toBe(1000);
  });
});

describe('r264d 3: the line\'s words, and /about/how', () => {
  it('the count carries the site\'s label for it, never "growers\' records"', () => {
    expect(mostGrownText({ slug: 'epipremnum-aureum', name: 'Epipremnum aureum', common: "Devil's ivy", grown: 25705 })).toBe("Most grown under this name: Epipremnum aureum (Devil's ivy), 25,705 observations in cultivation on iNaturalist");
    expect(GROWN_COUNT_WORDS).not.toMatch(/grower/i);
    expect(readFileSync('src/routes/about/how/+page.svelte', 'utf8')).toContain('observations in cultivation on iNaturalist');
  });
  it('an answer\'s `most` is read as it must be or not at all', () => {
    expect(readMostGrown({ slug: 'epipremnum-aureum', name: 'Epipremnum aureum', grown: 25705 })).toEqual({ slug: 'epipremnum-aureum', name: 'Epipremnum aureum', grown: 25705 });
    expect(readMostGrown({ slug: '../x', name: 'X', grown: 5 })).toBeUndefined();
    expect(readMostGrown({ slug: 'x', name: 'X', grown: 0 })).toBeUndefined();
    expect(readMostGrown(null)).toBeUndefined();
  });
  it('/about/how says the rule with the code\'s figures, and that the order is not changed', () => {
    const how = readFileSync('src/routes/about/how/+page.svelte', 'utf8');
    const li = /<li id="most-grown-line">([^<]+)<\/li>/.exec(how)?.[1] ?? '';
    expect(li).toContain(`grown ${GROWN_AMONG_NAMES.toLocaleString('en-GB')} times or more`);
    expect(li).toContain('ten times the first result or more');
    expect(li).toContain(GROWN_COUNT_WORDS);
    expect(li).toContain('The order of the results is not changed');
    expect(MOST_GROWN_LEAD).toBe('Most grown under this name: ');
  });
  // The search box's line and its Enter are held in a browser, by what a reader sees: tests/e2e/r264e-most-grown.spec.ts
  // (round 85's rule: a test reads behaviour, not the code's text).
});
