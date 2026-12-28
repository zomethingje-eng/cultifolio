/**
 * Round 433 (docs/REVIEW-ROUND-433.md; an outside review), two pages' words, rendered on the server. Proves:
 *
 * 1. /changes lists the newest five rounds, a line and a day each with a link to the round, after what a reader may have to check and
 *    before the figures and the months; every month is closed, as before.
 * 2. The front page's plant says plainly that the rain is too little for a rainy season to be named; the 120 mm the rule goes by stands by
 *    the rain figure, in the reader's own units, and a plant whose season is named says neither.
 *
 * On b2741a37: 1 FAILED (no such list), 2 FAILED (": a rainy season is named from 120 mm" in the sentence).
 */
import { it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { render } from 'svelte/server';
import { ROUNDS } from '$lib/changes/rounds';
import { FRONT_PLANT, todayOf } from '$lib/server/todays-plant';
import { units } from '$lib/ui/units.svelte';

const text = (h: string) => h.replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ');

it('r433d 1: the newest five rounds on /changes', async () => {
  const body = render((await import('../../src/routes/changes/+page.svelte')).default, { props: {} as never }).body.replace(/<!--[\s\S]*?-->/g, '');
  const at = ['id="changes-check"', 'id="changes-newest"', 'id="changes-figures"', '<details'].map((x) => body.indexOf(x));
  expect(at.every((x) => x > 0)).toBe(true);
  expect(at).toEqual([...at].sort((a, b) => a - b));
  const list = body.slice(at[1], at[2]), rows = list.split('<li').slice(1);
  expect(rows).toHaveLength(5);
  expect([...ROUNDS].map((r) => r.date).sort().at(-1)).toBe(ROUNDS[0].date);
  rows.forEach((r, i) => {
    expect(r).toContain(`href="#round-${ROUNDS[i].n}"`);
    expect(text(r)).toContain(ROUNDS[i].reader.replace(/\s+/g, ' '));
  });
  expect(body).not.toMatch(/<details[^>]*\sopen/);
});

it('r433d 2: the front plant\'s dry year', async () => {
  const Exhibit = (await import('$lib/ui/front/Exhibit.svelte')).default;
  const d = JSON.parse(readFileSync('fixtures/dossiers/s/v3/k2735933.json', 'utf8'));
  const shown = (o: object) => text(render(Exhibit, { props: { today: { ...todayOf({ ...d, slug: FRONT_PLANT }, '2026-12-22')!, rainMm: 78, turn: null, ...o } as never, withClimate: 1 } }).body);
  const dry = 'No rainy season read; the cooler months are June to November';
  units.current = 'metric';
  expect(shown({ year: dry })).toContain("78 mm of rain in an average year, too little for the site to name a rainy season. The cooler months are June to November.");
  expect(shown({ year: dry })).toContain('A rainy season is named from 120 mm · ');
  units.current = 'us';
  expect(shown({ year: dry })).toMatch(/3\.1 in of rain in an average year, too little for the site to name a rainy season\..*A rainy season is named from 4\.7 in · /);
  units.current = 'metric';
  expect(shown({ year: 'A rainy season, May to August' })).not.toMatch(/too little|season needs/);
});
