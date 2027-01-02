/**
 * Round 469 (the reviewer's replies 165 and 166; Design's reply 46): where no guide on a page warns of poison and one to the genus, or to
 * another plant of it, does, the page says so, what is known first and that nothing here says either way last. On 1910b8dd: no such
 * line, and 1 to 4 FAILED.
 * 1. The list of plants whose own guide warns (warned.json) is the cards': every one of them, no other, in its genus.
 * 2. The words: one plant, several, the genus's own guide first.
 * 3. On a page with guides, over the first; on one with the way to the genus's guides, under it and under the line that they are for the whole genus, which is no doubt on the warning (replies 49 and 167); none where a guide there warns.
 * 4. A warning of pollen, dust, a use as medicine or a wound is told to no other page, and a guide to part of a genus is not one to the genus.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import warned from '$lib/published/warned.json';
import { faults, warns, type PublishedGuide } from '$lib/published/guide';
import { warnHtml } from '$lib/published/html';
import { genusPointer, publishedFor } from '$lib/server/published';

const cards = readdirSync('published').map((f) => JSON.parse(readFileSync(`published/${f}`, 'utf8')) as PublishedGuide);
const list = warned as Record<string, string[][]>;
const genusOf = (slug: string) => slug.split('-')[0];
const text = (h: string) => h.replace(/<[^>]+>/g, '');

describe('r469b: a genus that holds a poisonous plant', () => {
  it('1. the list is the cards\'', () => {
    const should = new Set(cards.filter((g) => g.rank === 'species' && warns(g)).flatMap((g) => g.on)), has = Object.values(list).flat().map((x) => x[0]);
    expect([...should].filter((s) => !has.includes(s)), 'run scripts/dev/published-warned.mjs').toEqual([]);
    expect(has.filter((s) => !should.has(s)), 'run scripts/dev/published-warned.mjs').toEqual([]);
    expect(new Set(has).size).toBe(has.length);
    for (const [genus, of] of Object.entries(list)) for (const [slug, name] of of) { expect(genusOf(slug), slug).toBe(genus.split('-')[0]); expect(name.toLowerCase()).toContain(genus.split('-').pop()); }
  });
  it('2. the words', () => {
    expect(text(warnHtml('Aloe', false, [['aloe-vera', 'Aloe vera']]))).toBe('A guide to another plant of this genus warns that it is poisonous: Aloe vera ›. No guide to this plant says either way.');
    const four = warnHtml('Aloe', false, [['aloe-vera', 'Aloe vera'], ['aloe-a', 'Aloe a'], ['aloe-b', 'Aloe b'], ['aloe-c', 'Aloe c']]);
    expect(text(four)).toBe('A guide to another plant of this genus warns that it is poisonous: Aloe vera › and 3 more. No guide to this plant says either way.');
    expect(four).toContain('href="/species/aloe-vera#s-published"');
    expect(four).toContain('<a class="hit" href="/genus/aloe">3 more</a>');
    expect(text(warnHtml('Aloe', true, [['aloe-vera', 'Aloe vera']]))).toBe('A guide to this genus warns that it is poisonous: Aloe ›. No guide to this plant says either way.');
    // No guide to the plant on the page (reply 167): none to say either way, and the way to the genus's guides is above it already.
    expect(text(warnHtml('Aloe', false, [['aloe-vera', 'Aloe vera']], false))).toBe('A guide to another plant of this genus warns that it is poisonous: Aloe vera ›.');
    expect(warnHtml('Aloe', true, [], false)).toBe('<p class="pwarn">A guide to this genus warns that it is poisonous.</p>');
    expect(warnHtml('Aloe', false, [])).toBe('');
  });
  it('3. where it stands', () => {
    const on = new Map<string, PublishedGuide[]>();
    for (const g of cards) for (const s of g.on) on.set(s, [...(on.get(s) ?? []), g]);
    const wholeWarns = new Set(cards.filter((g) => g.rank === 'genus' && !g.part && warns(g)).map((g) => g.about.toLowerCase()));
    const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
    const near = [...on].find(([s, g]) => !g.some((x) => x.rows.poison) && !wholeWarns.has(genusOf(s)) && list[genusOf(s)]?.length)!;
    const html = publishedFor(near[0], cap(genusOf(near[0])))!.html;
    expect(text(html), near[0]).toContain(`another plant of this genus warns that it is poisonous: ${list[genusOf(near[0])][0][1]} ›`);
    expect(html.indexOf('pwarn')).toBeLessThan(html.indexOf('plist'));
    const own = [...on].find(([s, g]) => g.some((x) => x.rows.poison) && list[genusOf(s)]?.some((x) => x[0] !== s))!;
    expect(publishedFor(own[0], cap(genusOf(own[0])))!.html, own[0]).not.toContain('pwarn');
    const genus = cards.find((g) => g.rank === 'genus' && !g.part && warns(g))!.about;
    const p = genusPointer(genus, 9, 'no-such-plant')!;
    expect(text(p.html)).toMatch(/to its genus, .+ ›Written for the whole genus, so not all of it may suit this plant\.A guide to this genus warns that it is poisonous\.$/);
    expect(p.html).not.toContain('either way');
  }, 60_000);
  it('4. what it does not count', () => {
    const other = cards.filter((g) => g.harm === 'other');
    expect(other.length).toBeGreaterThan(20);
    for (const g of other) expect(Object.values(list).flat().some((x) => g.on.includes(x[0]) && !cards.some((c) => c.rank === 'species' && warns(c) && c.on.includes(x[0]))), g.id).toBe(false);
    const g = other[0];
    expect(faults(g.id, g)).toEqual([]);
    expect(faults(g.id, { ...g, first: undefined, rows: { light: 'sun', water: 'weekly', mix: 'loam' } })).toEqual([`${g.id}: harm is of a "Poisonous" row it has`]);
  });
});
