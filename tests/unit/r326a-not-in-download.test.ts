/**
 * r326a (round 326, the reviewer's replies 48 and 49): what /about/data says of the pages a list source was not asked
 * for because their GBIF records are not in the download read.
 * 1. The figures the same (A): one sentence, the names in the table's order, the read's day, the figure; no row's words.
 * 2. The figures differ (B's form): each row its own figure after its day, and no sentence. No figure, or a row no
 *    served read holds: nothing.
 * The count is held against the read's own shards in r291a.
 */
import { describe, it, expect } from 'vitest';
import { notInDownload } from '../../src/lib/dossier/not-in-download';
import type { ListNow, ListTableRow, ListTableSet } from '../../src/lib/dossier/lists';

const row = (id: string, name: string, read = true) => ({ id, name, read }) as ListTableRow;
const rows = [row('rock-usgs', 'USGS State Geologic Map Compilation'), row('rock-egdi', 'EGDI 1:1M surface lithology of Europe'), row('rock-ultramafic', 'Ultramafic soils of the Americas (Dryad)')];
const set = (sources: ListNow['sources']): ListTableSet[] => [{ cards: [], now: { v: 1, set: 'open', read: '2026-12-18-00000000', day: '2026-12-18', shards: 256, sources } }];
const NONE = { sentence: null, rows: {} };

describe('r326a 1: the figures the same, one sentence (A)', () => {
  it('names every source with the figure, in the table\'s order, and no row says it', () => {
    const s = set([{ id: 'rock-ultramafic', version: 'v', notInDownload: 16218 }, { id: 'rock-usgs', version: 'v', notInDownload: 16218 }, { id: 'rock-egdi', version: 'v', notInDownload: 16218 }]);
    expect(notInDownload(s, rows)).toEqual({ sentence: 'In the read of 18 December 2026, USGS State Geologic Map Compilation, EGDI 1:1M surface lithology of Europe and Ultramafic soils of the Americas (Dryad) were not asked for 16,218 pages, because those pages’ GBIF records are not in the download that was read.', rows: {} });
  });
  it('one source with a figure: "was"', () => {
    expect(notInDownload(set([{ id: 'rock-egdi', version: 'v', notInDownload: 5 }]), rows).sentence).toBe('In the read of 18 December 2026, EGDI 1:1M surface lithology of Europe was not asked for 5 pages, because those pages’ GBIF records are not in the download that was read.');
  });
});

describe('r326a 2: the figures differ, each row its own (B), no sentence; none, nothing', () => {
  it('each row with a figure says it after its day, and there is no sentence', () => {
    const out = notInDownload(set([{ id: 'rock-ultramafic', version: 'v', notInDownload: 16218 }, { id: 'rock-usgs', version: 'v', notInDownload: 900 }]), rows);
    expect(out).toEqual({
      sentence: null,
      rows: {
        'rock-usgs': '; not asked for 900 pages whose records are not in the GBIF download that was read',
        'rock-ultramafic': '; not asked for 16,218 pages whose records are not in the GBIF download that was read'
      }
    });
  });
  it('no figure, a figure of 0, a row not read, or no read: nothing', () => {
    expect(notInDownload(set([{ id: 'rock-usgs', version: 'v' }]), rows)).toEqual(NONE);
    expect(notInDownload(set([{ id: 'rock-usgs', version: 'v', notInDownload: 0 }]), rows)).toEqual(NONE);
    expect(notInDownload(set([{ id: 'rock-usgs', version: 'v', notInDownload: 3 }]), [row('rock-usgs', 'USGS', false)])).toEqual(NONE);
    expect(notInDownload([{ cards: [], now: null, set: 'open' }], rows)).toEqual(NONE);
  });
});
