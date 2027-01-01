/**
 * Round 238 (docs/REVIEW-ROUND-238.md): the reference deposited in Zenodo on 7 December 2026, said where the site and the
 * repository say how to cite it, from one constant (`DEPOSIT`, src/routes/about/data/reference.ts) read back from Zenodo's
 * API that day. Proves:
 *
 * 1. The constant: the version's DOI and the every-version DOI under Zenodo's prefix, different, the version 2026.12, the
 *    day built and the species count the bundle's description gives.
 * 2. /about/data's "How to cite it" links both DOIs from the constant, with the version, the day and the count, and says
 *    each part keeps its licence; the Licences paragraph no longer says nothing is deposited and points to it; the
 *    page's Dataset record names the every-version DOI as where it is archived.
 * 3. /about's closing paragraph links the version's DOI; neither about page says the reference is not deposited.
 * 4. CITATION.cff and docs/DEPOSIT.md carry the version's DOI as the constant has it; DEPOSIT.md no longer says nothing
 *    has been deposited.
 *
 * On 401ae54: no `DEPOSIT` in reference.ts; /about said "The reference itself is not deposited in an archive." and
 * /about/data "No copy has been deposited yet."; every case FAILED.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { DEPOSIT } from '../../src/routes/about/data/reference';
import { datasetLd } from '../../src/routes/about/data/dataset';

const read = (p: string) => readFileSync(p, 'utf8');

describe('r238a: the Zenodo deposit', () => {
  it('1: the constant', () => {
    expect(DEPOSIT.doi).toBe('10.5281/zenodo.25869001');
    expect(DEPOSIT.every).toBe('10.5281/zenodo.24952176');
    expect(DEPOSIT.doi).not.toBe(DEPOSIT.every);
    expect(DEPOSIT.version).toBe('2027.01.1');
    expect(DEPOSIT.built).toBe('2027-01-01');
    expect(DEPOSIT.species).toBe(79236);
  });
  it('2: /about/data cites it from the constant, and its Dataset record says where it is archived', () => {
    const data = read('src/routes/about/data/+page.svelte');
    const cite = data.slice(data.indexOf('<h2 id="cite">'), data.indexOf('<section aria-labelledby="gbif">'));
    expect(cite).toContain('<p id="deposit">');
    expect(cite).toContain('<a href="https://doi.org/{DEPOSIT.doi}" rel="noopener">https://doi.org/{DEPOSIT.doi}</a>');
    expect(cite).toContain('<a href="https://doi.org/{DEPOSIT.every}" rel="noopener">https://doi.org/{DEPOSIT.every}</a>');
    expect(cite).toContain('as built on 1 January 2027 ({DEPOSIT.species.toLocaleString(\'en-GB\')} species), is deposited in Zenodo as version {DEPOSIT.version}, each part under the licence <a href="#licences">above</a>');
    expect(data).not.toContain('No copy has been deposited yet');
    // Rounds 386 and 460: the newest version is up, and the earlier ones are said as restricted, with why.
    expect(cite).not.toContain('being replaced');
    expect(cite).toContain('The files of the earlier versions, 2026.12 and 2026.12.1, are restricted:');
    expect(data).toContain('A copy is deposited in Zenodo under those terms (<a href="#deposit">How to cite it</a>).');
    expect(data).toContain('deposit: DEPOSIT.every');
    expect(JSON.parse(datasetLd({ species: 1, built: null, derivedDoi: null, deposit: DEPOSIT.every })).archivedAt).toBe('https://doi.org/10.5281/zenodo.24952176');
    expect(JSON.parse(datasetLd({ species: 1, built: null, derivedDoi: null })).archivedAt).toBeUndefined();
  });
  it('3: /about links the version', () => {
    const about = read('src/routes/about/+page.svelte');
    expect(about).toContain("import { GBIF_DERIVED_DOI, DEPOSIT } from './data/reference';");
    expect(about).toContain('<a href="https://doi.org/{DEPOSIT.doi}" rel="noopener">{DEPOSIT.doi}</a>');
    expect(about).not.toContain('not deposited');
  });
  it('4: CITATION.cff and DEPOSIT.md', () => {
    const cff = read('CITATION.cff');
    expect(cff).toContain(`doi: ${DEPOSIT.doi}`);
    expect(cff).toContain(`version: "${DEPOSIT.version}"`);
    expect(cff).toContain('license: CC-BY-NC-4.0');
    expect(cff).toMatch(/^license: AGPL-3.0-only$/m); // the software's own licence, unchanged
    const dep = read('docs/DEPOSIT.md');
    expect(dep).toContain(`https://doi.org/${DEPOSIT.doi}`);
    expect(dep).toContain(`https://doi.org/${DEPOSIT.every}`);
    expect(dep).not.toContain('Nothing has been deposited');
  });
});
