/**
 * Round 279: offline fails closed (the reviewer's reply 4, the owner's order of 15 December 2026). Two dry runs had sent
 * about 533 anonymous requests each to GBIF's occurrence search, for the species the download leaves to the API path,
 * because the offline fetcher passed those requests (and NASA POWER's) on by default.
 *
 * Proves: the offline fetcher sends nothing unless asked (`--offline-ask=power,gbif`); a species left to the API path
 * reads the answer an earlier pass kept, and without one is "not read offline", counted, never a request; NASA POWER is
 * not asked for a cell the cache lacks; what was not sent is said in words; the flag's words are checked. The end to end
 * proof, a dry run with the network refused in the builder's process, is r86r's.
 *
 * On 221d0a7a: FAILED (offlineFetcher passed the occurrence search and POWER to the network; no `NOT_READ_OFFLINE`,
 * `offlineWords` or `parseOfflineAsk`).
 */
import { describe, it, expect } from 'vitest';
import { offlineFetcher, offlineWords, parseOfflineAsk, closedFetcher, NOT_READ_OFFLINE } from '$dossier/rederive';
import type { JsonFetcher } from '$dossier/fetch';

const SEARCH = (k: number) => `https://api.gbif.org/v1/occurrence/search?taxonKey=${k}&hasCoordinate=true&hasGeospatialIssue=false&occurrenceStatus=PRESENT&limit=300`;
const POWER = 'https://power.larc.nasa.gov/api/temporal/daily/point?parameters=T2M_MAX&latitude=1&longitude=1';

function recording() {
  const sent: string[] = [];
  const f = (async (url: string) => { sent.push(url); return { status: 'ok', data: { results: [], endOfRecords: true } }; }) as unknown as JsonFetcher;
  return { f, sent };
}

describe('the offline fetcher sends nothing unless asked', () => {
  it('a species left to the API path, with no answer kept: not read offline, counted, nothing sent', async () => {
    const net = recording();
    const off = offlineFetcher(net.f, () => null);
    const r = await off(SEARCH(4159264));
    expect(r).toEqual({ status: 'skipped', detail: `${NOT_READ_OFFLINE}: the download leaves this species to GBIF's search API, and an offline run sends nothing` });
    await off(SEARCH(4159264));
    await off(SEARCH(12));
    expect(net.sent).toEqual([]);
    expect([...off.stats.notRead].sort()).toEqual([12, 4159264]);
  });
  it('a kept answer is read in place of asking, and is not counted as not read', async () => {
    const net = recording();
    const kept = (async (url: string) => (url === SEARCH(7) ? { status: 'ok', data: { results: [{ key: 1 }], endOfRecords: true } } : closedFetcher(url))) as unknown as JsonFetcher;
    const off = offlineFetcher(net.f, () => null, { kept });
    expect(await off(SEARCH(7))).toMatchObject({ status: 'ok', data: { results: [{ key: 1 }] } });
    expect((await off(SEARCH(8))).status).toBe('skipped');
    expect(net.sent).toEqual([]);
    expect([...off.stats.notRead]).toEqual([8]);
  });
  it('NASA POWER is not asked for a cell the cache lacks, and the request is counted', async () => {
    const net = recording();
    const off = offlineFetcher(net.f, () => null);
    expect((await off(POWER)).status).toBe('skipped');
    expect(net.sent).toEqual([]);
    expect(off.stats.powerCells).toBe(1);
  });
  it('what --offline-ask names is sent, and only that', async () => {
    const net = recording();
    const power = offlineFetcher(net.f, () => null, { power: true });
    expect((await power(POWER)).status).toBe('ok');
    expect((await power(SEARCH(5))).status).toBe('skipped');
    expect(net.sent).toEqual([POWER]);
    const gbif = offlineFetcher(net.f, () => null, { gbif: true });
    expect((await gbif(SEARCH(5))).status).toBe('ok');
    expect((await gbif(POWER)).status).toBe('skipped');
    expect((await gbif('https://api.gbif.org/v1/species/5/distributions')).status).toBe('skipped');
    expect(net.sent).toEqual([POWER, SEARCH(5)]);
  });
  it('the closed fetcher names the host and says nothing was sent', async () => {
    expect(await closedFetcher('https://api.gbif.org/v1/x')).toEqual({ status: 'skipped', detail: 'not read offline: api.gbif.org not asked, nothing sent' });
  });
});

describe('what an offline run did not send is said', () => {
  it('the species not read, the first twenty keys and how many more; the POWER cells; or that nothing was sent', () => {
    const notRead = new Set(Array.from({ length: 22 }, (_, i) => 100 - i));
    const words = offlineWords({ notRead, powerCells: 3 });
    expect(words[0]).toBe("22 species not read offline: the download leaves them to GBIF's search API, no answer is kept for them, and nothing was sent (79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, and 2 more); --offline-ask=gbif asks GBIF for them, in a build that writes");
    expect(words[1]).toBe('3 NASA POWER requests not sent: a cell the cache on disk lacks; --offline-ask=power asks for them, in a build that writes');
    expect(offlineWords({ notRead: new Set(), powerCells: 0 })).toEqual(['offline: no request sent']);
  });
});

describe('--offline-ask', () => {
  it('none by default; power, gbif or both; anything else an error', () => {
    expect(parseOfflineAsk(undefined)).toEqual({ power: false, gbif: false });
    expect(parseOfflineAsk('power')).toEqual({ power: true, gbif: false });
    expect(parseOfflineAsk('gbif')).toEqual({ power: false, gbif: true });
    expect(parseOfflineAsk('power,gbif')).toEqual({ power: true, gbif: true });
    expect(parseOfflineAsk('gbif,wikidata')).toEqual({ error: '--offline-ask takes power, gbif or both (--offline-ask=power,gbif); not wikidata' });
    expect(parseOfflineAsk('')).toEqual({ error: '--offline-ask takes power, gbif or both (--offline-ask=power,gbif); not nothing' });
  });
});
