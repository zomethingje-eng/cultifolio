/**
 * Round 357 (the data pass from GBIF's downloads of 22 December 2026). Proves:
 * 1. a pass over the notes finds the page of a species still queued, by its own key and by the older-name keys the build's
 *    key files give it, and leaves the exceptions out; before, a record of a species not yet a page was skipped unread, so
 *    its page would have been built with its planted records in. On 1b04d76d there was no `queuedPages` to call.
 */
import { describe, it, expect } from 'vitest';
import { queuedPages, pageMap } from '../../scripts/lists/habitat-pass';
import { pagesOf } from '../../src/lib/dossier/habitat-records';

const entry = (pageId: string, gbifKey: number | null) => ({ kewId: pageId.slice(1), pageId, gbifKey, name: 'Aloe b', author: '', family: 'Asphodelaceae', reason: '' }) as never;
const key = (o: object) => ({ page: 0, label: 'x', status: 'SYNONYM', kew: '1', kewLabel: '', how: 'filed', ...o }) as never;
const of = (map: ReturnType<typeof pageMap>, taxonKey: number, speciesKey = taxonKey) => pagesOf({ speciesKey: String(speciesKey), taxonKey: String(taxonKey), acceptedTaxonKey: String(speciesKey) }, map);

describe('r357a: the notes of a species still queued are read', () => {
  const map = pageMap([{ page: 'k1', gbif: 100 }, ...queuedPages([entry('k1', 100), entry('k2', 200), entry('k3', null)], [key({ page: 200, key: 201, except: [209] }), key({ pageId: 'k3', key: 300 })])]);
  it('by its own key, by an older name\'s, and a page with no key of its own by the ones it is given', () => {
    expect([of(map, 100), of(map, 200), of(map, 201), of(map, 300)]).toEqual([['k1'], ['k2'], ['k2'], ['k3']]);
  });
  it('never a key the rule leaves out, nor one no species has', () => {
    expect(of(map, 209, 201)).toEqual([]);
    expect(of(map, 999)).toEqual([]);
  });
});
