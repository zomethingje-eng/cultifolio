/**
 * Round 427 (the reviewer's reply 131, 2, 4 and 7): no habitat climate on a plant IUCN gives as Extinct in the Wild, with a
 * reason in the file that names no list; a line over the climate of a plant GRIN records as a food; and the day's new pages
 * matched to the Red List by the daily plan.
 *
 * On ba8b8312 none of the three was so: every test here FAILED (the two modules and the step did not exist).
 */
import { describe, it, expect } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { applyWildExtinct, extinctInWild, wildExtinctWhy, NOT_READ_AS_WILD, WILD_EXTINCT_WHY, type WildExtinctPage } from '../../src/lib/dossier/wild-extinct-fill';
import { foodNote, FOOD_NOTE } from '../../src/lib/dossier/food-note';
import type { ListShown } from '../../src/lib/dossier/lists';
import { parsePlan, run, EXIT } from '../../scripts/corpus-step.mjs';

const EW = { c: 'EW', w: 'Extinct in the Wild', y: 2014, u: 'https://www.iucnredlist.org/species/999005/999006' };
const page = (): WildExtinctPage => ({ key: 'k1', climate: { status: 'ok' }, hardiness: { usda: '10a' }, koppen: { status: 'ok' }, upstream: { climate: { status: 'ok', at: 'a' }, 'climate.extremes': { status: 'ok', at: 'a' }, 'gbif.species': { status: 'ok', at: 'a' } } });

describe('1. extinct in the wild', () => {
  it('the climate and what is worked out from it go; the rest stays; a second run changes nothing', () => {
    const d = page();
    expect(applyWildExtinct(d, 'b')).toBe(true);
    expect(d).toEqual({ key: 'k1', climate: { status: 'none', detail: NOT_READ_AS_WILD }, upstream: { climate: { status: 'none', at: 'b', detail: NOT_READ_AS_WILD }, 'gbif.species': { status: 'ok', at: 'a' } } });
    expect(applyWildExtinct(d, 'c')).toBe(false);
  });
  it('a dry run changes nothing; a page with no climate keeps its own reason', () => {
    const d = page();
    expect(applyWildExtinct(d, 'b', true)).toBe(true);
    expect(d).toEqual(page());
    const none = { ...page(), climate: { status: 'none', detail: 'no records' } };
    expect(applyWildExtinct(none, 'b')).toBe(false);
    expect(none.climate.detail).toBe('no records');
  });
  it("the file's reason names no list; the page's does, beside the category, and only while the list says so", () => {
    expect(NOT_READ_AS_WILD).not.toMatch(/IUCN|Red List|extinct/i);
    const c = { status: 'none', detail: NOT_READ_AS_WILD }, r = (entry: unknown) => ({ version: '2026-2', day: '2026-12-15', entry }) as never;
    expect(wildExtinctWhy(c, r(EW))).toBe(WILD_EXTINCT_WHY);
    expect(WILD_EXTINCT_WHY).toBe("IUCN's Red List gives this plant as Extinct in the Wild, so no habitat climate is given. Records of it may be of planted ones, or of places where it no longer grows.");
    for (const x of [r({ ...EW, w: 'Endangered' }), r('none'), r(null), null]) expect(wildExtinctWhy(c, x)).toBeNull();
    expect(wildExtinctWhy({ status: 'none', detail: 'no records' }, r(EW))).toBeNull();
  });
  it('Extinct, and every other category, is not it', () => {
    expect([EW, { ...EW, w: 'Extinct' }, 'none', 'not-taken', null].map((e) => extinctInWild(e as never))).toEqual([true, false, false, false, false]);
  });
});

describe('2. a food, by GRIN', () => {
  const lists = (g?: string | number) => [null, { cards: [], now: {}, entries: g === undefined ? {} : { 'grin-uses': g } } as unknown as ListShown];
  it("said where GRIN's line names human food, over a climate", () => {
    for (const g of ['human food (fruit)', '\thuman food (nut)', 'environmental (ornamental); human food (starch, vegetable); medicines (folklore)']) expect(foodNote(true, lists(g))).toBe(FOOD_NOTE);
    expect(foodNote(false, lists('human food (fruit)'))).toBeNull();
  });
  it('not of an animal food, a food additive, or a plant whose uses are not shown', () => {
    for (const g of ['animal food (fodder)', 'food additives (flavoring); invertebrate food', 36, 1, undefined]) expect(foodNote(true, lists(g))).toBeNull();
  });
  it('/about/how gives the rule, and round 444’s of the plants of gardens', () => {
    const how = readFileSync('src/routes/about/how/+page.svelte', 'utf8');
    expect(how).toContain('id="food"');
    expect(how).toContain('So it does where iNaturalist counts 1,000 or more in cultivation, over five times the published wild records, or where the climate rests on fewer than 1 in 20 of 100 or more wild spots.');
  });
});

describe('3. the daily plan', () => {
  it('matches the new pages, then takes the climates off, then writes the index', () => {
    const s = (parsePlan(readFileSync('scripts/corpus-plan-daily.txt', 'utf8')) as Array<{ line: string }>).map((x) => x.line);
    const i = s.indexOf('redlist');
    expect(i).toBeGreaterThan(s.indexOf('dossier --fill types --bulk bulk'));
    expect(s.slice(i, i + 4)).toEqual(['redlist', 'dossier --fill wild-extinct --bulk bulk', 'dossier --fill seagrass', 'dossier --index']); // round 436: the seagrasses' step
  });
  const go = async (matched: boolean, code: number) => {
    const root = mkdtempSync(join(tmpdir(), 'r427e-'));
    mkdirSync(join(root, 'static/s/v3'), { recursive: true }); mkdirSync(join(root, 'scripts')); mkdirSync(join(root, 'bulk/redlist-out/s/redlist'), { recursive: true });
    writeFileSync(join(root, 'scripts/corpus-plan.txt'), 'redlist\n');
    if (matched) writeFileSync(join(root, 'bulk/redlist-out/s/redlist/now.json'), JSON.stringify({ v: 1, version: '2026-2', day: '2026-12-15', shards: 256 }));
    const calls: string[] = []; let out = '';
    const exit = await run({ root, argv: [], exec: async (cmd: string, args: string[]) => { const a = args.join(' '); if (/redlist/.test(a)) calls.push(cmd === 'rclone' ? `rclone ${args.slice(0, 3).join(' ')}` : a.slice(a.indexOf('scripts/redlist'))); return /redlist-build/.test(a) ? code : 0; }, fetchCorpus: async () => 'x', fetchLive: async () => null, log: (t: string) => { out += t; }, waitMs: 0, heap: { mb: 1024, why: 'test' } });
    return { exit, calls, out };
  };
  it('the read held is matched and sent beside the corpus', async () => {
    const r = await go(true, 0);
    expect(r.calls).toEqual(['scripts/redlist-build.ts bulk 2026-2 static/s/v3 bulk/redlist-out', 'rclone copy bulk/redlist-out/s/redlist r2:cultifolio/s/redlist']);
    expect(r.exit).toBe(EXIT.done);
  });
  it('one that stops sends nothing and holds nothing; with no read there is nothing to do', async () => {
    const r = await go(true, 1);
    expect([r.calls.length, r.exit]).toEqual([1, EXIT.done]);
    expect(r.out).toContain('the Red List was not matched: the new pages say "not asked" until the next run.');
    const none = await go(false, 0);
    expect([none.calls, none.exit]).toEqual([[], EXIT.done]);
  });
});
