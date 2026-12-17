/**
 * Round 290 (DATA-1's step 0, the counts batch; docs/REVIEW-ROUND-290.md): the count scripts under scripts/dev. They
 * build nothing and change no page; this proves the rules they count by, so that the figures sent to the owner mean
 * what the report says.
 *
 * 1. The six groups counted are the front page's doors (src/lib/dossier/starters.ts), family for family.
 * 2. The name rule (the hand-off's part 1, point 2): the IPNI number where the source carries one; otherwise the exact
 *    name, with the source's author first; otherwise a synonym Kew marks homotypic. A heterotypic synonym, a name of
 *    two species and a name below species rank are not taken, each with its reason, and the page such a name might
 *    have meant is "not matched", never "none" (rule 2). An author written into the name is split off; " x " is read
 *    as the hybrid sign. A name of two species that one page holds as its own accepted name is reported (`own`) and
 *    still not taken.
 * 3. The four states add up to the index: taken, none in this source, not matched, not asked (outside what the source
 *    says it covers, or a page with no Kew number). The hand-off's cut is under 200 pages and no group above 3%.
 * 4. The twenty at random are the same twenty on every run (a seeded generator).
 * 5. The checksum guard holds a source whose file is missing or is not the bytes its description states.
 * 6. A table with quoted fields is read whole: a comma, a doubled quote and a line break inside a field.
 * 7. A zip's members and the first line of one are read from its first bytes, without unpacking it (the held GBIF
 *    archive is 65 GB).
 * 8. The GBIF request written for the coordinator holds the build's sixteen columns, the hand-off's six fields and the
 *    build's filter, and names no creator and no address.
 *
 * On 7023ec5f: FAILED (no scripts/dev/r290-data1-lib.ts, r290-zip-head.mjs or r290-gbif-request.ts).
 */
import { describe, it, expect } from 'vitest';
import { mkdtempSync, writeFileSync, openSync, closeSync, fstatSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { zipSync, strToU8 } from 'fflate';
import { DOORS } from '$lib/dossier/starters';
import { SQL_SELECT } from '$lib/dossier/bulk';
import { GROUPS, CUT_PAGES, countSource, guard, kewAllOf, matchRow, parseDelimited, seeded, siteOf, sha256File, type Entry, type ListSource, type Row } from '../../scripts/dev/r290-data1-lib';
import { data1Query, DATA1_MORE } from '../../scripts/dev/r290-gbif-request';
import { members, head } from '../../scripts/dev/r290-zip-head.mjs';

const HEAD = 'plant_name_id|ipni_id|taxon_rank|taxon_status|family|genus_hybrid|genus|species_hybrid|species|infraspecific_rank|infraspecies|parenthetical_author|primary_author|publication_author|place_of_publication|volume_and_page|first_published|nomenclatural_remarks|geographic_area|lifeform_description|climate_description|taxon_name|taxon_authors|accepted_plant_name_id|basionym_plant_name_id|replaced_synonym_author|homotypic_synonym|parent_plant_name_id|powo_id|hybrid_formula|reviewed';
const row = (id: string, status: string, name: string, authors: string, acc: string, o: { homotypic?: boolean; ipni?: string; rank?: string; parent?: string } = {}) =>
  [id, o.ipni ?? '', o.rank ?? 'Species', status, 'Pinaceae', '', name.split(' ')[0], '', '', '', '', '', '', '', '', '', '', '', '', '', '', name, authors, acc, '', '', o.homotypic ? 'T' : '', o.parent ?? '', `${id}-1`, '', ''].join('|');

const kew = kewAllOf([
  HEAD,
  // Abies alba Mill. is page k1's own name; the same words under another author are a synonym of Picea glauca (k2).
  row('1', 'Accepted', 'Abies alba', 'Mill.', '1', { ipni: '261486-1' }),
  row('2', 'Accepted', 'Picea glauca', '(Moench) Voss', '2'),
  row('3', 'Synonym', 'Abies alba', '(Münchh.) Michx.', '2'),
  // A homotypic synonym of k2, and a heterotypic one.
  row('4', 'Synonym', 'Pinus glauca', 'Moench', '2', { homotypic: true, ipni: '999-1' }),
  row('5', 'Synonym', 'Picea canadensis', 'Britton, Sterns & Poggenb.', '2'),
  // A species with no page here, and one the reference holds.
  row('6', 'Accepted', 'Picea abies', '(L.) H.Karst.', '6'),
  row('7', 'Accepted', 'Larix decidua', 'Mill.', '7'),
  row('8', 'Accepted', 'Larix decidua subsp. polonica', '(Racib.) Domin', '8', { rank: 'Subspecies', parent: '7' })
]);
const entry = (key: string, name: string, family = 'Pinaceae', grown?: number): Entry => ({ key, slug: name.toLowerCase().replace(/ /g, '-'), name, family, ...(grown != null ? { grown } : {}) });
const site = siteOf([entry('k1', 'Abies alba', 'Pinaceae', 50), entry('k2', 'Picea glauca', 'Pinaceae', 40), entry('k7', 'Larix decidua', 'Pinaceae', 30), entry('g9', 'Cactus sine numero', 'Cactaceae'), entry('k99', 'Mammillaria extra', 'Cactaceae', 5)]);

describe('r290a 1: the groups counted are the front page\'s doors', () => {
  it('label for label and family for family', () => {
    expect(GROUPS.map((g) => [g.label, [...g.families]])).toEqual(DOORS.map((d) => [d.label, [...d.families]]));
  });
  it('a page is counted in a group by Kew\'s family', () => {
    expect([...site.groups.find((g) => g.label === 'Cacti')!.keys].sort()).toEqual(['g9', 'k99']);
  });
});

describe('r290a 2: the name rule', () => {
  it('the IPNI number first, where the source carries one', () => {
    expect(matchRow(kew, site, { name: 'A name spelt otherwise', ipni: '261486-1' })).toMatchObject({ key: 'k1', how: 'ipni' });
    expect(matchRow(kew, site, { name: 'Pinus glauca', ipni: '999-1' })).toMatchObject({ key: 'k2', how: 'ipni' });
  });
  it('the exact name, the source\'s author deciding between two species of the same words', () => {
    expect(matchRow(kew, site, { name: 'Larix decidua' })).toMatchObject({ key: 'k7', how: 'exact' });
    expect(matchRow(kew, site, { name: 'Abies alba', author: 'Mill.' })).toMatchObject({ key: 'k1', how: 'author', twoByAuthor: 'own' });
    expect(matchRow(kew, site, { name: 'Abies alba', author: '(Münchh.) Michx.' })).toMatchObject({ key: null, why: 'a heterotypic synonym' });
  });
  it('a name of two species with no author is not taken; the page that holds it as its own name is reported, and both are "not matched"', () => {
    const m = matchRow(kew, site, { name: 'Abies alba' });
    expect(m).toMatchObject({ key: null, why: 'the name fits two species', own: 'k1' });
    expect((m as { near: string[] }).near.sort()).toEqual(['k1', 'k2']);
  });
  it('a homotypic synonym is taken, a heterotypic one is not and says which page it might have meant', () => {
    expect(matchRow(kew, site, { name: 'Pinus glauca' })).toMatchObject({ key: 'k2', how: 'homotypic' });
    expect(matchRow(kew, site, { name: 'Picea canadensis' })).toMatchObject({ key: null, why: 'a heterotypic synonym', near: ['k2'] });
  });
  it('a name below species never stands for its species', () => {
    expect(matchRow(kew, site, { name: 'Larix decidua subsp. polonica' })).toMatchObject({ key: null, why: 'below species rank', near: ['k7'] });
    expect(matchRow(kew, site, { name: 'Larix sp.' })).toMatchObject({ key: null, why: 'not a species name' });
  });
  it('an author written into the name is split off; a Kew species with no page and a name Kew does not hold say so', () => {
    expect(matchRow(kew, site, { name: 'Abies alba Mill.' })).toMatchObject({ key: 'k1', how: 'author' });
    expect(matchRow(kew, site, { name: 'Picea abies' })).toMatchObject({ key: null, why: 'a Kew species with no page here' });
    expect(matchRow(kew, site, { name: 'Abies nonexistens' })).toMatchObject({ key: null, why: 'no Kew row of the name', near: [] });
  });
});

const source = (rows: Row[], scope?: ListSource['scope']): ListSource => ({
  n: 99, id: 'test', folder: 'x', title: 'A test list', credit: 'Test', version: '1', licence: 'CC0', licenceRead: 'never', wave: 1, set: 'open', files: [], ...(scope ? { scope } : {}),
  read: () => ({ rows, notes: [] }), line: (f) => (f.length ? `Form: ${f.join(', ')} (Test).` : null)
});

describe('r290a 3: the four states and the cut', () => {
  const rows: Row[] = [{ name: 'Larix decidua', fact: 'tree' }, { name: 'Picea canadensis', fact: 'tree' }, { name: 'Abies nonexistens', fact: 'tree' }];
  const c = countSource(source(rows), rows, kew, site, new Map());
  it('taken, none, not matched and not asked add up to the index', () => {
    expect(c.pages.states).toEqual({ taken: 1, 'none in this source': 2, 'not matched': 1, 'not asked': 1 });
    expect(Object.values(c.pages.states).reduce((a, b) => a + b, 0)).toBe(site.index.length);
    expect(c.pages.notMatchedWhy).toEqual({ 'a heterotypic synonym': 1 });
    expect(c.fitNone).toBe(1);
    expect(c.lines.get('k7')).toMatchObject({ line: 'Form: tree (Test).', how: 'exact' });
  });
  it('a page outside what the source says it covers is not asked, never none', () => {
    const s = countSource(source(rows, { words: 'conifers', has: (e) => e.family === 'Pinaceae' }), rows, kew, site, new Map());
    expect(s.pages.states).toEqual({ taken: 1, 'none in this source': 1, 'not matched': 1, 'not asked': 2 });
  });
  it('the cut: under 200 pages and no group above 3%', () => {
    expect(CUT_PAGES).toBe(200);
    expect(c.cut.cut).toBe(true);
    const cacti: Row[] = [{ name: 'Mammillaria extra', fact: 'globose' }];
    const kewC = kewAllOf([HEAD, row('99', 'Accepted', 'Mammillaria extra', 'L.', '99')]);
    // One page of the two cacti: half the group, so over the floor though it is one page.
    expect(countSource(source(cacti), cacti, kewC, site, new Map()).cut.cut).toBe(false);
  });
});

describe('r290a 4: the twenty at random are the same on every run', () => {
  it('the generator repeats from its seed and differs between seeds', () => {
    const a = seeded(2906), b = seeded(2906), c = seeded(2907);
    const xs = [a(), a(), a()], ys = [b(), b(), b()], zs = [c(), c(), c()];
    expect(xs).toEqual(ys);
    expect(xs).not.toEqual(zs);
    for (const x of xs) { expect(x).toBeGreaterThanOrEqual(0); expect(x).toBeLessThan(1); }
  });
});

describe('r290a 5: the checksum guard', () => {
  const dir = mkdtempSync(join(tmpdir(), 'r290a-'));
  writeFileSync(join(dir, 'list.csv'), 'sp,form\nLarix decidua,tree\n');
  it('passes the file its description states, and holds another', async () => {
    const sha = await sha256File(join(dir, 'list.csv'));
    expect((await guard(dir, { files: [{ file: 'list.csv', bytes: 27, sha256: sha }] })).ok).toBe(true);
    expect((await guard(dir, { files: [{ file: 'list.csv', bytes: 27, sha256: 'f'.repeat(64) }] })).ok).toBe(false);
    const missing = await guard(dir, { files: [{ file: 'not-there.csv', bytes: 1, sha256: sha }] });
    expect(missing.ok).toBe(false);
    expect(missing.lines[0]).toMatch(/NOT THERE/);
  });
});

describe('r290a 6: a table with quoted fields', () => {
  it('a comma, a doubled quote and a line break inside a field; a byte-order mark at the start', () => {
    expect(parseDelimited('﻿a,b\r\n"x, y","he said ""no"""\n"two\nlines",3\n')).toEqual([['a', 'b'], ['x, y', 'he said "no"'], ['two\nlines', '3']]);
    expect(parseDelimited('a\tb\n1\t2', '\t')).toEqual([['a', 'b'], ['1', '2']]);
  });
});

describe('r290a 7: a zip\'s members and a member\'s first line, without unpacking', () => {
  it('reads the header of a table from the first bytes of its member', () => {
    const dir = mkdtempSync(join(tmpdir(), 'r290a-zip-'));
    const rnd = seeded(7);
    const body = 'gbifID\thabitat\tfieldNotes\n' + Array.from({ length: 5000 }, (_, i) => `${i}\t${Math.floor(rnd() * 1e9).toString(36)}\t`).join('\n');
    writeFileSync(join(dir, 'a.zip'), zipSync({ 'occurrence.txt': strToU8(body), 'meta.xml': strToU8('<archive/>') }));
    const fd = openSync(join(dir, 'a.zip'), 'r');
    try {
      const ms = members(fd, fstatSync(fd).size) as Array<{ name: string; usize: number; csize: number }>;
      expect(ms.map((m) => m.name)).toEqual(['occurrence.txt', 'meta.xml']);
      expect(ms[0].usize).toBe(body.length);
      // The first 2,048 bytes of the member's data, a cut stream, are enough for its first line.
      expect(ms[0].csize).toBeGreaterThan(20000);
      const first = head(fd, ms[0], 2048) as Buffer;
      expect(first.length).toBeLessThan(body.length / 4);
      expect(first.toString('utf8').split('\n')[0]).toBe('gbifID\thabitat\tfieldNotes');
    } finally { closeSync(fd); }
  });
});

describe('r290a 8: the GBIF request for the coordinator', () => {
  const sql = data1Query([123, 456]);
  it('holds the build\'s columns, the six fields the hand-off asks for and the build\'s filter', () => {
    for (const [, alias] of SQL_SELECT) expect(sql).toContain(alias);
    for (const f of ['habitat', 'occurrenceremarks', 'fieldnotes', 'license', 'datageneralizations', 'informationwithheld']) expect(sql).toMatch(new RegExp(`[ ,]${f}[, ]`));
    expect(DATA1_MORE.map(([, a]) => a)).toEqual(expect.arrayContaining(['recordedby', 'recordnumber', 'eventdate']));
    // Round 292: the status as either word GBIF has written it in (r292a 1); `= 'PRESENT'` matched no record on 17 December.
    expect(sql).toContain("occurrence.hascoordinate = TRUE AND occurrence.hasgeospatialissues = FALSE AND occurrence.occurrencestatus IN ('PRESENT', 'DETECTED')");
    expect(sql).toContain("taxonkey IN ('123', '456')");
  });
  it('names no creator and no address', () => {
    expect(sql).not.toMatch(/creator|notification|@/i);
  });
});
