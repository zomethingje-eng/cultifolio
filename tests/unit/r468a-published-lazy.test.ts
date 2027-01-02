/**
 * Round 468: the published guides are checked as a page draws them, not all at once when the site's program starts. At 892
 * cards the whole check took 90 ms of every start on the PC; the unit tests check every card before a release (r462a 1).
 * On 909d3f9a: 1 to 3 FAILED (every card was checked at the import, by its first page's time, and held as data and not as text).
 */
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import type { PublishedGuide } from '$lib/published/guide';

const asked: string[] = [];
vi.mock('$lib/published/guide', async (original) => {
  const real = await original<typeof import('$lib/published/guide')>();
  return { ...real, faults: (id: string, x: unknown) => { asked.push(id); return id === 'ficus-elastica-prosea' ? ['a fault, for this test'] : real.faults(id, x); } };
});

describe('r468a: the published guides, checked where they are drawn', () => {
  it('1: nothing is checked at the start, and a page checks its own guides, each once', async () => {
    const { publishedFor, publishedOfGenus } = await import('$lib/server/published');
    expect(asked).toEqual([]);
    const one = publishedFor('welwitschia-mirabilis', 'Welwitschia')!;
    expect(one.n).toBeGreaterThan(1);
    expect(asked.length).toBe(one.n);
    expect(publishedFor('welwitschia-mirabilis', 'Welwitschia')).toEqual(one);
    expect(asked.length).toBe(one.n);
    const camellia = publishedOfGenus('Camellia')!;
    expect(camellia.n).toBeGreaterThan(0);
    expect(asked.length).toBeLessThan(one.n + 20); // the genus's own, and the few other files its name stands in
  }, 120_000); // the import reads every card's file, over five seconds beside the whole suite
  it('2: a card that does not hold is still not served', async () => {
    const { publishedFor } = await import('$lib/server/published');
    const before = asked.length;
    const html = publishedFor('ficus-elastica', 'Ficus')?.html ?? '';
    expect(asked.slice(before)).toContain('ficus-elastica-prosea');
    expect(html).not.toContain('prosea.prota4u.org');
  });
  it('3: the build holds the files as text, and only a file with the name in it is read', async () => {
    const src = readFileSync('src/lib/server/published.ts', 'utf8');
    expect(src).toContain("query: '?raw'");
    const before = asked.length, { publishedFor } = await import('$lib/server/published');
    expect(publishedFor('no-such-plant', 'Nosuch')).toBeNull();
    expect(asked.length).toBe(before);
  });
  it('4: every card stands where the files say, by species and by genus', async () => {
    const { publishedFor, publishedOfGenus } = await import('$lib/server/published');
    const cards = readdirSync('published').map((f) => JSON.parse(readFileSync(`published/${f}`, 'utf8')) as PublishedGuide).filter((g) => g.id !== 'ficus-elastica-prosea');
    const on = new Map<string, number>(), of = new Map<string, number>();
    for (const g of cards) { for (const s of g.on) on.set(s, (on.get(s) ?? 0) + 1); if (g.rank === 'genus') of.set(g.about, (of.get(g.about) ?? 0) + 1); }
    for (const [s, n] of on) expect(publishedFor(s, 'X')?.n, s).toBe(n);
    for (const [s, n] of of) expect(publishedOfGenus(s)?.n, s).toBe(n);
  }, 120_000);
});
