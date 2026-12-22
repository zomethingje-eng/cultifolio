/**
 * Round 362, part 5: a species left to GBIF's search (bulk/api-path.txt) is read from the search, whatever the download
 * holds under its key. The download of 22 December 2026 names subspecies' keys, and files their records under the species'
 * key too: Hedera helix had 591 of its 1,290,262 there.
 *
 * On 7793f01a: the first test FAILED (the scrap was served and GBIF's search was never asked).
 */
import { describe, expect, it } from 'vitest';
import { bulkFetcher, OccIndex } from '../../src/lib/dossier/bulk';
import type { JsonFetcher } from '../../src/lib/dossier/fetch';

const url = (k: number) => `https://api.gbif.org/v1/occurrence/search?taxonKey=${k}&hasCoordinate=true&hasGeospatialIssue=false&occurrenceStatus=PRESENT&limit=300&offset=0`;

describe('a species left to the API path', () => {
  const occ = new OccIndex(2000);
  // Two records of a subspecies (12209184), which GBIF files under its species (8351737) too, and one of another species.
  for (const key of [1, 2]) occ.add({ key, speciesKey: 8351737, taxonKey: 12209184, decimalLatitude: 50, decimalLongitude: key } as never);
  occ.add({ key: 3, speciesKey: 77, taxonKey: 77, decimalLatitude: 40, decimalLongitude: 1 } as never);
  occ.seal();
  const make = () => {
    const seen: string[] = [];
    const net = (async (u: string) => { seen.push(u); return { status: 'ok', data: { results: [{ key: 9 }], endOfRecords: true, count: 1 } }; }) as unknown as JsonFetcher;
    return { seen, f: bulkFetcher(net, { occ, apiPath: new Set([8351737]) }) };
  };
  it('is asked of the search, not read from the scrap the download holds', async () => {
    const { seen, f } = make();
    expect(await f(url(8351737))).toMatchObject({ status: 'ok', data: { results: [{ key: 9 }] } });
    expect(seen).toHaveLength(1);
  });
  it('the subspecies itself, and any other species in the download, are read from it (guard)', async () => {
    const { seen, f } = make();
    expect(await f(url(12209184))).toMatchObject({ status: 'ok', data: { count: 2 } });
    expect(await f(url(77))).toMatchObject({ status: 'ok', data: { count: 1 } });
    expect(seen).toHaveLength(0);
  });
});
