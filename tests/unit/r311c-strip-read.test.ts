/**
 * r311c, round 311 (the coordinator's D76): a species page's strip says the day its tiles' figures were read, over the
 * tiles that print figures alone (`RelRead`, `figuredRows`), mounted in a browser. The fixture index holds no figures
 * for any tile (r311b 2 holds that served half: no figure, no line) until round 319 brings it up to what a build writes.
 *
 * 1. Tiles that print figures: the line, with their day.
 * 2. Tiles with a habitat climate and no figure in the index (the genus strip's catalogue rows): no line.
 * 3. A strip of both: the line spans the tiles that print figures alone (a tile with no figure, read on another day,
 *    does not widen it). Before the rule (rounds 309 and 311's first form, every card with a climate counted), this
 *    case would give a span of two days, and case 2 "the day read is not held for these rows".
 * 4. A page with no habitat climate: no line.
 */
import { describe, it, expect, afterAll } from 'vitest';
import { mount, stopMounting } from './helpers/mount';

const LINE = 'Habitat figures: CHELSA · NASA POWER · read 20 September 2026 · each species page says its own day.';
const figured = { climate: 'ok', low: 4, rain: 72, yr: 'fog', rd: 262 };
const bare = { climate: 'ok', rd: 300 };

async function lineOf(props: Record<string, unknown>): Promise<string | null> {
  const m = await mount('src/lib/ui/ref/RelRead.svelte', { id: 'near-read', climate: true, ...props });
  try {
    const p = m.page.locator('#near-read');
    return (await p.count()) ? (await p.textContent())!.replace(/\s+/g, ' ').trim() : null;
  } finally {
    await m.close();
  }
}

describe('r311c: a strip\'s line spans the tiles that print figures', () => {
  afterAll(() => stopMounting(), 60_000); // round 329: its teardown ran past 10 s under the whole suite's load (the push hook, 18 December)
  it('1. tiles that print figures have the line, with their day', async () => {
    expect(await lineOf({ cards: [figured, { ...figured, low: 2 }] })).toBe(LINE);
  });
  it('2. tiles that print no figure have none', async () => {
    expect(await lineOf({ cards: [{ climate: 'ok', rd: 262 }, bare] })).toBeNull();
  });
  it('3. a strip of both: the line spans the tiles that print figures alone', async () => {
    expect(await lineOf({ cards: [figured, bare] })).toBe(LINE);
  });
  it('4. a page with no habitat climate has none', async () => {
    expect(await lineOf({ cards: [figured], climate: false })).toBeNull();
  });
});
