/**
 * Round 192 (docs/REVIEW-ROUND-192.md; the review hand-off's 67.8, the owner's decision of 4 December 2026). Proves:
 *
 * 1. The hand list holds a third kind of entry, a GBIF key given by hand to a page without one, checked as the other
 *    kinds are (its page, its id, the key, GBIF's name and status, the keys left out, a reason and a day), and the
 *    common dandelion's entry holds: Kew's Taraxacum sect. Taraxacum (k2916959) reads GBIF's 5394163.
 * 2. The build reads the entry beside the keys Kew's synonymy gives (how "hand"), and the words the page and the record
 *    say of the key are "matched by hand, not by the rule", with the reason and the day; the dossier carries `hand`.
 * 3. The keys left out are the names GBIF files under 5394163 that Kew holds as another plant (round seventy-nine's
 *    rule): the two whose spellings Kew files under other plants. The five usages scripts/extra-keys-kew-none.txt reads
 *    to it and the ten Kew's file (2026-06-04) holds under 2916959 are read, whatever Kew's status, and so is the key.
 * 4. /about/corrections lists the entry; /about/how says it, folded.
 * 5. The rebuild plan's stop (the plan is handed over outside the repo) holds on the build's lines as it prints them,
 *    and fails on a build that read no key entry.
 *
 * On 8ad255b: 1 FAILED (the list had no "keys", and checkHandEntry knew only names and photographs); 2 FAILED (no
 * handExtraKeys; extraWhy said "Kew's file holds it as …" of any key); 3 FAILED (no entry); 4 FAILED (no section, no
 * line); 5 FAILED (the build printed no key entry).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import * as v from 'valibot';
import raw from '../../corrections/hand-list.json';
import { HAND, checkHandEntry, handExtraKeys, handKeyOf, handKeysLine, readHandList } from '$core/hand-list';
import { extraWhy, type ExtraKey } from '$lib/dossier/extra-keys';
import { extraOccurrences } from '$dossier/build';
import { fixtureFetcher } from '$dossier/fetch';
import { Occurrences } from '$lib/dossier/schema';
import { parsePlan } from '../../scripts/corpus-step.mjs';
import { runChecks } from '../../scripts/review-checks.mjs';

const DAY = '2026-12-04';

describe('r192a 1: a GBIF key given by hand', () => {
  it('the dandelion entry holds, and the list reads it', () => {
    for (const e of (raw as { keys: unknown[] }).keys) expect(checkHandEntry(e, 'keys')).toBeNull();
    const k = handKeyOf('taraxacum-sect-taraxacum')!;
    expect([k.pageId, k.key, k.label, k.status, k.day]).toEqual(['k2916959', 5394163, 'Taraxacum officinale Weber ex F.H.Wigg.', 'ACCEPTED', DAY]);
    expect(k.why).toMatch(/finding 67\.8; the owner's decision/);
    expect(HAND.keys).toHaveLength(1);
  });
  it('an entry that does not hold is refused, never guessed at', () => {
    const ok = { page: 'x-y', pageId: 'k1', key: 5, label: 'X y', status: 'ACCEPTED', why: 'w', day: DAY };
    expect(checkHandEntry(ok, 'keys')).toBeNull();
    expect(checkHandEntry({ ...ok, page: undefined }, 'keys')).toBe('a key names its page');
    expect(checkHandEntry({ ...ok, pageId: 'g5' }, 'keys')).toBe('pageId');
    expect(checkHandEntry({ ...ok, key: 1.5 }, 'keys')).toBe('key');
    expect(checkHandEntry({ ...ok, status: 'accepted' }, 'keys')).toBe('status');
    expect(checkHandEntry({ ...ok, except: [5] }, 'keys')).toBe('except'); // never the key itself
    expect(checkHandEntry({ ...ok, day: '4 December' }, 'keys')).toBe('day');
    expect(readHandList({ names: [], photos: [], keys: [ok, { ...ok, key: 'x' }] }).keys).toHaveLength(1);
  });
});

describe('r192a 2: read as a key, said as a hand match', () => {
  it('handExtraKeys gives the build its line; extraWhy says it is by hand', () => {
    const [x] = handExtraKeys();
    expect([x.pageId, x.key, x.how, x.kew]).toEqual(['k2916959', 5394163, 'hand', '-']);
    expect(extraWhy(x)).toMatch(/^matched by hand, not by the rule: the common dandelion: .* \(the hand list, 2026-12-04\)$/);
    expect(extraWhy({ kewLabel: 'Ixora coccinea L. (accepted)', how: 'entry' })).toBe("Kew's file holds it as Ixora coccinea L. (accepted)");
  });
  it("the build reads the key's records, leaves out the names excepted, and marks the key as by hand", async () => {
    const rec = (key: number, taxonKey?: number) => ({ key, decimalLatitude: 48, decimalLongitude: 2, basisOfRecord: 'HUMAN_OBSERVATION', license: 'http://creativecommons.org/licenses/by/4.0/legalcode', datasetKey: 'd', coordinateUncertaintyInMeters: 100, year: 2020, countryCode: 'FR', ...(taxonKey != null ? { taxonKey } : {}) });
    const f = fixtureFetcher({ 're:occurrence/search\\?taxonKey=5394163&hasCoordinate': { endOfRecords: true, results: [rec(1, 5394163), rec(2, 8019272), rec(3, 8658527)] } });
    const r = await extraOccurrences(f, { status: 'none' }, handExtraKeys() as ExtraKey[]);
    expect(r.occ.status === 'ok' ? r.occ.data.map((g) => g.key) : []).toEqual([1, 2]);
    expect(r.keys).toHaveLength(1);
    expect(r.keys[0]).toMatchObject({ key: 5394163, name: 'Taraxacum officinale Weber ex F.H.Wigg.', n: 2, hand: true, left: { n: 1 } });
    expect(r.keys[0].kew).toMatch(/^matched by hand, not by the rule: /);
  });
  it("a key by the rule carries no `hand`", async () => {
    const f = fixtureFetcher({ 're:occurrence/search\\?taxonKey=5&hasCoordinate': { endOfRecords: true, results: [{ key: 9, decimalLatitude: 1, decimalLongitude: 1, basisOfRecord: 'HUMAN_OBSERVATION', license: 'http://creativecommons.org/licenses/by/4.0/legalcode', datasetKey: 'd', coordinateUncertaintyInMeters: 100, year: 2020, countryCode: 'EC' }] } });
    const r = await extraOccurrences(f, { status: 'none' }, [{ page: 0, pageId: 'k1', key: 5, label: 'X y', status: 'ACCEPTED', kew: 'k', kewLabel: 'X y (accepted)', how: 'entry' } as ExtraKey]);
    expect(r.keys[0].hand).toBeUndefined();
  });
  it('the dossier schema keeps `hand` on a key', () => {
    const keys = Occurrences.entries.keys;
    expect(v.safeParse(keys, [{ key: 5394163, name: 'T', kew: 'k', n: 3, from: 'api', hand: true }]).success).toBe(true);
  });
});

describe('r192a 3: what is left out', () => {
  it('only the two names Kew holds as another plant; the fifteen it holds as this one, and the key, read', () => {
    const k = handKeyOf('taraxacum-sect-taraxacum')!;
    const line = readFileSync('scripts/extra-keys-kew-none.txt', 'utf8').split('\n').find((l) => l.startsWith('k2916959\t'))!;
    // Until round 354 this line said "other-type", with the usages below. Taraxacum campylodes has had a page since 27
    // November 2026, and GBIF files Leontodon vulgare Lam. under it, which the rule says first. The hand key is not changed.
    expect(line).toContain('Leontodon vulgare Lam.');
    expect(line).toContain('5394016');
    expect(k.except).not.toContain(5394016);
    // Chondrilla taraxacum, Crepis taraxacum, Leontodon officinalis, Leontodon taraxacum L. and its var. vulgare Benth.:
    // GBIF's keys 5700866, 5394165, 4253295, 8019272, 8053998 (GBIF's API, 4 December 2026), read.
    for (const kept of [5700866, 5394165, 4253295, 8019272, 8053998, 5394163]) expect(k.except).not.toContain(kept);
    // Kew's file of 2026-06-04, under 2916959 (read by the coordinator in bulk/wcvp_names.csv): Taraxacum dens-leonis Desf.
    // and its subsp. officinale, T. officinale subsp. dens-leonis and subsp. vulgare (Invalid), var. angustifolium Gray,
    // T. palustre var. vulgare, Leontodon vulgaris Lam. (Illegitimate), T. taraxacum (Invalid), T. vulgare Schrank
    // (Illegitimate) and its var. dens-leonis: read, a status not being another plant.
    for (const kept of [5394164, 9597125, 6082486, 8559407, 12341308, 5696569, 7677880, 11341168, 5394167, 12376617]) expect(k.except).not.toContain(kept);
    // T. officinale var. parvula Wall. ex Hook.f. (Kew: var. parvulum, under 3060117) and Leontodon taraxacum var.
    // palustre Benth. (Kew: var. palustris Benth., under 3060570): another plant, left out.
    expect(k.except).toEqual([8658527, 11074626]);
  });
});

describe('r192a 4: said where the site lists its corrections', () => {
  it('/about/corrections and /about/how', () => {
    const c = readFileSync('src/routes/about/corrections/+page.svelte', 'utf8');
    expect(c).toContain('<h3 id="hand-keys">GBIF keys matched by hand ({HAND.keys.length})</h3>');
    expect(c).toContain('{#each HAND.keys as k');
    const h = readFileSync('src/routes/about/how/+page.svelte', 'utf8');
    expect(h).toMatch(/<li id="keys-hand">One page reads a key matched by hand, the owner's decision: the common dandelion/);
    const p = readFileSync('src/routes/species/[slug]/+page.svelte', 'utf8');
    expect(p).toContain('id="hand-key-line"');
  });
});

describe("r192a 5: the one-page rebuild plan's stop", () => {
  // The plan is handed to the coordinator outside the repo (a plan of one page, run once under the lock); its stop after
  // the build carries these lines, checked here against the build's lines as it prints them.
  const STOP = String.raw`stop Read the build's lines
expect let B /([\d,]+) built, [\d,]+ kept of [\d,]+; index now/
expect let H /hand list \(corrections\/hand-list\.json\): (\d+) key entr/
expect B = 1
expect H = 1`;
  const [stop] = parsePlan(STOP) as Array<{ kind: string; always?: boolean; expects?: unknown[] }>;
  it("always stops, and its checks pass on the line the build prints, and fail without it", () => {
    expect(stop.always).toBe(true);
    const hand = handKeysLine()!;
    expect(hand).toBe("  hand list (corrections/hand-list.json): 1 key entry, matched by hand: k2916959 (/species/taraxacum-sect-taraxacum) reads GBIF's key 5394163, Taraxacum officinale Weber ex F.H.Wigg., 2 keys under it left out");
    const names = '  hand list (corrections/hand-list.json): 9 name entries, applied on 0 pages; 0 photograph entries, 0 found on a page';
    const done = '1 built, 0 kept of 1; index now 60372 species';
    const NL = '\n';
    expect((runChecks(stop.expects, [hand, names, done].join(NL)) as { pass: boolean }).pass).toBe(true);
    expect((runChecks(stop.expects, [names, done].join(NL)) as { pass: boolean }).pass).toBe(false);
    expect(handKeysLine({ names: [], photos: [], keys: [] })).toBeNull();
  });
});
