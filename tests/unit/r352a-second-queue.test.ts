/**
 * Round 352 (the owner's plan for 100,000 species, D184 to D189; reviewer reply 69: yes to the rule). Proves:
 *
 * 1. A species' open observations are counted once: its line in iNaturalist's open data holds its subspecies' already, so
 *    a line below species rank is passed over; a line whose own taxon no kept observation names is the species they share.
 *    A name with an older, second use is matched as the list matches iNaturalist's: by its framework, for a genus that
 *    iNaturalist's own answers place among the vascular plants, and refused otherwise.
 * 2. The second queue: accepted species, two open observations or more, of a genus with a species of three cultivated
 *    records, held by neither the list nor the first queue; the most observed first, then by name.
 * 3. The day's growth takes from it only when the first queue has run out, only when it is given, and never past 100,000;
 *    a species it adds carries "open N" with the days of both counts, which no reader of the cultivated count ("inat N") takes for one.
 * 4. The trial's species: ten from the top, the bottom and three places evenly between.
 *
 * On 797d07da there is no second queue: every test FAILED.
 */
import { describe, it, expect } from 'vitest';
import { openSpecies, vascularGenera, withAncestry, matchInat, TRACHEOPHYTA, secondQueueOf, formatSecondQueue, formatQueue, parseQueue, growList, formatSpeciesList, parseSpeciesList, trialOf, secondRuleOf, SECOND_FILE, SECOND_STOP, type Kew, type KewRow, type OpenLine, type Selected } from '../../scripts/select-species-lib';

const row = (id: string, name: string, o: Partial<KewRow> = {}): [string, KewRow] => [id, { id, rank: 'Species', status: 'Accepted', family: 'Aizoaceae', genus: name.split(' ')[0], name, authors: 'L.', acc: id, parent: '', powo: '', hybrid: false, ...o } as KewRow];
const kew: Kew = { rows: new Map([row('1', 'Aloe alpha'), row('2', 'Aloe beta'), row('3', 'Aloe gamma'), row('4', 'Aloe delta'), row('5', 'Aloe old', { status: 'Synonym', acc: '2' }), row('6', 'Aloe listed'), row('7', 'Ficus una'), row('8', 'Ficus altera')]), byWords: new Map(), byPowo: new Map() } as unknown as Kew;
const keyOf = (r: KewRow) => (r.id === '4' ? null : `90${r.id}`);
const line = (t: number, n: number, ...taxa: Array<[number, string, string]>): OpenLine => ({ t, n, results: taxa.map(([id, name, rank]) => ({ taxon: { id, name, rank } })) });
const sel = (id: string, name: string): Selected => ({ id, name, author: 'L.', family: 'Aizoaceae', inat: 3, gbif: 0, byCounts: true, byGenus: false, byReference: false, gbifKey: `90${id}` });

describe('r352a 1: a species\' open observations, counted once', () => {
  it('the species\' line is read, its subspecies\' own line is not', () => {
    expect(openSpecies(line(10, 5, [11, 'Aloe alpha minor', 'subspecies'], [10, 'Aloe alpha', 'species']))).toMatchObject({ n: 5, taxon: { id: 10, name: 'Aloe alpha', rank: 'species' } });
    expect(openSpecies(line(11, 2, [11, 'Aloe alpha minor', 'subspecies']))).toBeNull();
  });
  it('every kept observation of a rank below: the species they share, or refused', () => {
    expect(openSpecies(line(10, 2, [11, 'Aloe alpha minor', 'subspecies'], [12, 'Aloe alpha major', 'variety']))).toMatchObject({ n: 2, taxon: { name: 'Aloe alpha', rank: 'species' } });
    expect(openSpecies(line(10, 2, [11, 'Aloe × alpha minor', 'subspecies']))).toMatchObject({ taxon: { name: 'Aloe × alpha' } });
    expect(openSpecies(line(10, 2, [11, 'Aloe alpha minor', 'subspecies'], [12, 'Aloe beta major', 'variety']))).toHaveProperty('refused');
  });
});

it('r352a 1: a genus is vascular by iNaturalist\'s own ancestry, or its ambiguous names stay refused', () => {
  const t = (name: string, up: number[]) => ({ id: 1, name, rank: 'species', ancestor_ids: up });
  const v = vascularGenera([t('Aloe alpha', [1, TRACHEOPHYTA]), t('Bryum una', [1]), t('Mixta una', [TRACHEOPHYTA]), t('Mixta altera', [1])]);
  expect([...v]).toEqual(['Aloe']);
  const two = { ...kew, byWords: new Map([['aloe alpha', [kew.rows.get('1')!, kew.rows.get('5')!]]]) } as Kew;
  const plain = { id: 10, name: 'Aloe alpha', rank: 'species', is_active: true };
  expect(matchInat(two, plain, null)).toHaveProperty('refused');
  expect(matchInat(two, withAncestry(plain, v), null)).toEqual({ id: '1', how: 'framework' });
  expect(withAncestry({ ...plain, name: 'Mixta una' }, v).ancestor_ids).toBeUndefined();
});

describe('r352a 2 and 3: the second queue and the day\'s growth', () => {
  // Aloe: a species of 3 cultivated records (6, listed). Ficus: two at most, so no species of it.
  const inat = new Map([['6', 2], ['7', 2]]), gbif = new Map([['6', 1]]);
  // Each counted from one iNaturalist taxon of Kew's own name (round 353: the queue keeps the taxa).
  const open = new Map(([['1', 2], ['2', 40], ['3', 1], ['4', 40], ['5', 9], ['6', 99], ['8', 50]] as const).map(([id, n]) => [id as string, { n, taxa: [{ id: 700 + Number(id), name: kew.rows.get(id)!.name, n }] }]));
  const q = secondQueueOf(kew, open, inat, gbif, new Set(['6']), keyOf);
  it('two or more, accepted, not taken, of a genus grown; most observed first, then by name', () => {
    expect(q.map((x) => `${x.name} ${x.open}`)).toEqual(['Aloe beta 40', 'Aloe delta 40', 'Aloe alpha 2']);
    expect(secondQueueOf(kew, open, inat, gbif, new Set(['6', '2']), keyOf).map((x) => x.name)).not.toContain('Aloe beta');
  });
  const LIST = formatSpeciesList(['test'], [sel('6', 'Aloe listed')]);
  const FIRST = formatQueue(['test'], [{ id: '7', name: 'Ficus una', author: 'L.', family: 'Moraceae', inat: 2, gbif: 0, gbifKey: '907' }]);
  const SECOND = formatSecondQueue(['test'], q, { open: '2026-09-27', counts: '2026-11-22' });
  const built = (e: { kewId: string | null }) => e.kewId === '6';
  it('read back only as the queue it is', () => {
    expect(parseQueue(SECOND, true).map((x) => x.reason)).toEqual(['open 40 as 702 Aloe beta', 'open 40 as 704 Aloe delta', 'open 2 as 701 Aloe alpha']);
    expect(() => parseQueue(SECOND)).toThrow(/not a species queue/);
    expect(() => parseQueue(FIRST, true)).toThrow(/not a species queue/);
  });
  it('the first queue goes first; without the second given, nothing of it', () => {
    expect(growList(LIST, null, FIRST, built, 1, '2027-01-02', SECOND).added.map((x) => x.name)).toEqual(['Ficus una']);
    expect(growList(LIST, null, FIRST, built, 3, '2027-01-02').added.map((x) => x.name)).toEqual(['Ficus una']);
    const g = growList(LIST, null, FIRST, built, 3, '2027-01-02', SECOND);
    expect(g.added.map((x) => x.name)).toEqual(['Ficus una', 'Aloe beta', 'Aloe delta']);
    expect(g.second).toBe(2);
    const e = parseSpeciesList(g.addedText).find((x) => x.name === 'Aloe beta')!;
    expect(e.reason).toBe('open 40 of 2026-09-27, counts of 2026-11-22, as 702 Aloe beta; queued, added 2027-01-02');
    expect(secondRuleOf(e.reason)).toEqual({ n: 40, open: '2026-09-27', counts: '2026-11-22', taxa: [{ id: 702, name: 'Aloe beta' }] });
    expect(secondRuleOf('inat 2 + gbif 0; queued, added 2027-01-02')).toBeNull();
    expect(() => growList(LIST, null, FIRST, built, 3, '2027-01-02', SECOND.replace(/^# Days.*$/m, '#'))).toThrow(/does not say the days/);
    expect(e.reason).not.toMatch(/\binat (\d+)/); // the cultivated count's own words (grownCounts)
    expect(g.growText).toContain('\nk4 -\n');
    // The note of where the second rule begins is written once.
    const next = growList(LIST, g.addedText, FIRST, built, 5, '2027-01-03', SECOND);
    expect(next.addedText.split(SECOND_FILE)).toHaveLength(2);
    expect(next.added.map((x) => x.name)).toEqual(['Aloe alpha']);
  });
  it('stops at 100,000 species listed', () => {
    const many = Array.from({ length: SECOND_STOP - 3 }, (_, i) => sel(String(1000 + i), `Aloe n${i}`));
    const g = growList(formatSpeciesList(['test'], many), null, FIRST, () => true, 10, '2027-01-02', SECOND);
    expect(g.added.map((x) => x.name)).toEqual(['Ficus una', 'Aloe beta', 'Aloe delta']);
  });
});

it('r352a 4: the trial: ten each from five places, and the whole of a short queue', () => {
  const t = trialOf(Array.from({ length: 1000 }, (_, i) => i));
  expect(t).toHaveLength(50);
  expect([t[0], t[9], t[10], t[20], t[30], t[40], t[49]]).toEqual([0, 9, 248, 495, 743, 990, 999]);
  expect(trialOf([1, 2, 3])).toEqual([1, 2, 3]);
});
