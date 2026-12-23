/**
 * r372b (round 372; the reviewer's reply 82): the licence's version and address in a photograph's credit, only where its source states them.
 * On baabca86: FAILED (no `licenceLink`; the front page's credit said "CC BY-SA" with no link).
 */
import { describe, it, expect } from 'vitest';
import { licenceLink } from '$lib/ui/ref/head';

const cc = 'https://creativecommons.org/';
describe('r372b the licence, linked', () => {
  it('iNaturalist: 4.0, and CC0 1.0', () => {
    expect(licenceLink({ src: 'inat', licence: 'by-sa', attribution: '(c) Thibaud Aronson, some rights reserved (CC BY-SA)' })).toEqual({ label: 'CC BY-SA 4.0', href: `${cc}licenses/by-sa/4.0/` });
    expect(licenceLink({ src: 'inat', licence: 'by', attribution: '(c) A, some rights reserved (CC BY)' })?.href).toBe(`${cc}licenses/by/4.0/`);
    expect(licenceLink({ src: 'inat', licence: 'cc0', attribution: 'dune_ninja, no rights reserved (CC0)' })).toEqual({ label: 'CC0', href: `${cc}publicdomain/zero/1.0/` });
  });
  it('Commons: the version its line names, with its country', () => {
    expect(licenceLink({ src: 'commons', licence: 'by-sa', attribution: 'X, CC BY-SA 3.0, via Wikimedia Commons' })?.href).toBe(`${cc}licenses/by-sa/3.0/`);
    expect(licenceLink({ src: 'commons', licence: 'by-sa', attribution: 'X, CC BY-SA 2.5 dk, via Wikimedia Commons' })).toEqual({ label: 'CC BY-SA 2.5 dk', href: `${cc}licenses/by-sa/2.5/dk/` });
  });
  it('no version stated, a list of versions, or two licences: no link', () => {
    expect(licenceLink({ src: 'gbif', licence: 'by', attribution: 'A, CC BY, via GBIF' })).toBeNull();
    expect(licenceLink({ src: 'commons', licence: 'by-sa', attribution: 'X, CC BY-SA 2.5,2.0,1.0, via Wikimedia Commons' })).toBeNull();
    expect(licenceLink({ src: 'inat', licence: 'cc0', attribution: 'J (CC BY)' })).toBeNull();
  });
});
