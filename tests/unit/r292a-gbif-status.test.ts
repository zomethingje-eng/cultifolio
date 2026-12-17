/**
 * Round 292: GBIF's SQL download asks for the records' status as either of the two words GBIF has written it in, and the
 * live check says the day GBIF's search stops taking the word the builder asks by.
 *
 * On 17 December 2026 an SQL request for 22,731 keys came back with no record, and so did one for a single key that
 * GBIF's search gives 18 records: the table's occurrencestatus now reads DETECTED or NOT_DETECTED, and the SQL asked
 * `= 'PRESENT'`. The search still answers `occurrenceStatus=PRESENT` as it answers DETECTED, which the builder's reads
 * depend on (`occurrences`, src/lib/dossier/sources/gbif.ts).
 *
 * On af48425b: `SQL_FLAGS`, `SQL_STATUS`, `statusVerdict` and `STATUS_URLS` did not exist, the query held
 * `occurrence.occurrencestatus = 'PRESENT'` and the live check printed one note; every case FAILED.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { type JsonFetcher } from '$dossier/fetch';
import { occurrences } from '$dossier/sources/gbif';
import { SQL_FLAGS, SQL_STATUS, sqlQuery, sqlRequest, taxonFilter } from '../../scripts/gbif-request-lib';
import { data1Query } from '../../scripts/dev/r290-gbif-request';
import { checkBackbone, statusVerdict, STATUS_URLS, BACKBONE, PROBE } from '../../scripts/gbif-backbone-check.mjs';

/** The WHERE's clauses, split at its top-level ANDs (none of the clauses holds an AND of its own). */
const clauses = (sql: string) => sql.slice(sql.indexOf(' WHERE ') + 7).split(' AND ');

describe('r292a 1: the status the SQL asks for', () => {
  it('is either word, DETECTED among them, as strings in one IN', () => {
    expect([...SQL_STATUS]).toEqual(['PRESENT', 'DETECTED']);
    expect(SQL_FLAGS).toBe("occurrence.hascoordinate = TRUE AND occurrence.hasgeospatialissues = FALSE AND occurrence.occurrencestatus IN ('PRESENT', 'DETECTED')");
  });
  it('the build\'s query: three flags and the keys, and no status asked by one word alone', () => {
    const q = sqlQuery([5384013, 3084426]);
    expect(clauses(q)).toEqual([
      'occurrence.hascoordinate = TRUE',
      'occurrence.hasgeospatialissues = FALSE',
      "occurrence.occurrencestatus IN ('PRESENT', 'DETECTED')",
      taxonFilter([5384013, 3084426])
    ]);
    expect(q).not.toMatch(/occurrencestatus\s*=/);
    expect(q.match(/occurrencestatus/g)).toHaveLength(1);
    expect(sqlRequest([7]).sql).toContain(SQL_FLAGS);
  });
  it('a record of either wording passes the status clause, an absent or undetected one does not', () => {
    // The clause read as SQL reads it: the record's word is one of the quoted words in the IN.
    const clause = clauses(sqlQuery([7]))[2];
    const words = clause.slice(clause.indexOf('(') + 1, clause.lastIndexOf(')')).split(', ').map((w) => w.replace(/^'|'$/g, ''));
    const passes = (status: string) => words.includes(status);
    expect(passes('DETECTED')).toBe(true);
    expect(passes('PRESENT')).toBe(true);
    expect(passes('NOT_DETECTED')).toBe(false);
    expect(passes('ABSENT')).toBe(false);
  });
  it('the request for the pages added since the held download asks the same flags', () => {
    const q = data1Query([123, 456]);
    expect(clauses(q).slice(0, 3).join(' AND ')).toBe(SQL_FLAGS);
    expect(q).not.toMatch(/occurrencestatus\s*=/);
  });
});

describe('r292a 2: whether the search still takes the word the builder asks by', () => {
  const n = (count: number) => ({ status: 200, data: { count } });
  afterEach(() => vi.unstubAllGlobals());
  it('counts the probe plant by the builder\'s own query, once with each word', async () => {
    // What the builder asks for the probe plant's records, read from the builder itself.
    const asked: string[] = [];
    const f = (async (url: string) => { asked.push(url); return { status: 'ok' as const, data: { results: [], count: 0, endOfRecords: true } }; }) as JsonFetcher;
    await occurrences(f, PROBE.key, 1);
    const builders = new URL(asked[0]).searchParams;
    expect(builders.get('occurrenceStatus')).toBe('PRESENT');
    for (const [word, url] of [['PRESENT', STATUS_URLS.present], ['DETECTED', STATUS_URLS.detected]]) {
      expect(url).toBe(`https://api.gbif.org/v1/occurrence/search?taxonKey=${PROBE.key}&hasCoordinate=true&hasGeospatialIssue=false&occurrenceStatus=${word}&limit=0&checklistKey=${BACKBONE}`);
      // The same filter as the builder's, but for the word asked and the page's size (a count only).
      const probe = new URL(url).searchParams;
      for (const k of ['taxonKey', 'hasCoordinate', 'hasGeospatialIssue', 'checklistKey']) expect(probe.getAll(k)).toEqual(builders.getAll(k));
      expect([...probe.keys()].sort()).toEqual([...builders.keys()].filter((k) => k !== 'offset').sort());
    }
  });
  it('the check asks both counts with the backbone\'s three and hands back the verdict beside the backbone\'s', async () => {
    const asked: string[] = [];
    vi.stubGlobal('fetch', async (url: string) => {
      asked.push(String(url));
      const count = String(url).includes('occurrenceStatus=DETECTED') ? 7 : String(url).includes('occurrenceStatus=PRESENT') ? 0 : 5;
      return { status: 200, json: async () => ({ count, usageKey: PROBE.key, matchType: 'EXACT', key: PROBE.key, datasetKey: BACKBONE }) };
    });
    const v = await checkBackbone('test');
    expect(asked).toHaveLength(5);
    expect(asked).toEqual(expect.arrayContaining([STATUS_URLS.present, STATUS_URLS.detected]));
    expect(v.sentence).toMatch(/^GBIF still serves the backbone/);
    expect(v.status.warning).toBe(true);
    expect(v.status.sentence).toMatch(/^WARNING: GBIF's search finds no record of Fagus sylvatica with occurrenceStatus=PRESENT and 7 with DETECTED/);
  });
  it('GBIF not answering at all is no warning and no failure of the check', async () => {
    vi.stubGlobal('fetch', async () => { throw new Error('offline'); });
    const v = await checkBackbone('test');
    expect(v.status.warning).toBe(false);
    expect(v.status.sentence).toMatch(/was not checked\.$/);
  });
  it('reads GBIF\'s answers of 17 December 2026 (1,533,168 either way) as still taken', () => {
    const v = statusVerdict({ present: n(1533168), detected: n(1533168) });
    expect(v.warning).toBe(false);
    expect(v.sentence).toBe("GBIF's search still takes occurrenceStatus=PRESENT as DETECTED (Fagus sylvatica: 1,533,168 records either way).");
  });
  it('says a WARNING when PRESENT finds nothing, with DETECTED\'s count when it is known', () => {
    const v = statusVerdict({ present: n(0), detected: n(1533168) });
    expect(v.warning).toBe(true);
    expect(v.sentence).toMatch(/^WARNING: GBIF's search finds no record of Fagus sylvatica with occurrenceStatus=PRESENT and 1,533,168 with DETECTED\. /);
    expect(v.sentence).toContain('src/lib/dossier/sources/gbif.ts');
    expect(statusVerdict({ present: n(0), detected: { status: 0 } }).sentence).toMatch(/^WARNING: GBIF's search finds no record of Fagus sylvatica with occurrenceStatus=PRESENT\. /);
  });
  it('says a WARNING when the two words count different records', () => {
    const v = statusVerdict({ present: n(1594733), detected: n(1533168) });
    expect(v.warning).toBe(true);
    expect(v.sentence).toMatch(/^WARNING: GBIF's search counts 1,594,733 records of Fagus sylvatica with occurrenceStatus=PRESENT and 1,533,168 with DETECTED/);
  });
  it('says a WARNING when GBIF refuses the word (HTTP 400) or answers without a count', () => {
    expect(statusVerdict({ present: { status: 400, data: {} }, detected: n(5) }).sentence).toMatch(/^WARNING: GBIF's search no longer takes occurrenceStatus=PRESENT \(HTTP 400/);
    expect(statusVerdict({ present: { status: 200, data: {} }, detected: n(5) }).warning).toBe(true);
  });
  it('a count that did not answer is not checked, never a change (rule 2)', () => {
    for (const present of [{ status: 0 }, { status: 503 }, { status: 429 }, undefined]) {
      const v = statusVerdict({ present, detected: n(5) });
      expect(v.warning).toBe(false);
      expect(v.sentence).toMatch(/^GBIF did not answer \(occurrenceStatus=PRESENT .*was not checked\.$/);
    }
    const half = statusVerdict({ present: n(5), detected: { status: 503 } });
    expect(half.warning).toBe(false);
    expect(half.sentence).toBe("GBIF's search takes occurrenceStatus=PRESENT (Fagus sylvatica: 5 records); DETECTED was not checked (HTTP 503).");
  });
  it('DETECTED refused while PRESENT answers is no warning: GBIF then knows only the old word', () => {
    const v = statusVerdict({ present: n(5), detected: { status: 400, data: {} } });
    expect(v.warning).toBe(false);
    expect(v.sentence).toMatch(/takes occurrenceStatus=PRESENT .* and not DETECTED \(HTTP 400\)/);
  });
  it('the live check prints it as a second note and never fails on it', () => {
    const src = readFileSync('scripts/live-check.mjs', 'utf8');
    const at = src.indexOf("await import('./gbif-backbone-check.mjs')");
    const block = src.slice(at, src.indexOf('live check passed', at));
    expect(block.match(/console\.log\(`  note  /g)).toHaveLength(2);
    expect(block).toContain('backbone.status.sentence');
    expect(block).not.toMatch(/fail\(/);
  });
});
