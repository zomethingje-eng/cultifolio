/**
 * Round 333 (the owner's decision of 18 December 2026): the site names CC BY 3.0 for Kew's World Checklist, the licence
 * stated in README_WCVP.xlsx inside the file the site read (version 16, extracted 4 June 2026); and the licence is re-read
 * with each new file: the loader stops on a README whose licence line is another, or has none (tried on a made-up
 * README in a folder of its own, read by the loader itself).
 */
import { describe, expect, it } from 'vitest';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { strToU8, zipSync } from 'fflate';
import { wcvpFileDay } from '../../scripts/bulk-load';
import { WCVP_LICENCE, WCVP_LICENCE_HREF, WCVP_LICENCE_README, wcvpLicenceProblem, wcvpReadmeLicence } from '../../src/lib/dossier/wcvp-licence';
import { LICENCE_ROWS } from '../../src/routes/about/data/licences';
import { DATASET_SOURCES } from '../../src/routes/about/data/dataset';

// The README's shared strings as the loader reads them (made up around the one line the round reads; the real line is
// "Licensed under http://creativecommons.org/licenses/by/3.0 Version "16" Extracted: 04/06/2026").
// Kew's workbook keeps "Licensed under" and the address in cells of their own, as here.
const readme = (licence: string) => `<sst><si><t>Darwin Core Archive downlaod.</t></si><si><t>${licence.replace(/^Licensed under /, 'Licensed under</t></si><si><t>')}</t></si><si><t>Version "16"</t></si><si><t>Extracted: 04/06/2026</t></si></sst>`;

describe('r333b: Kew\'s licence, as the file read states it', () => {
  it('the README\'s licence line is read, and only CC BY 3.0 passes', () => {
    expect(wcvpReadmeLicence(readme('Licensed under http://creativecommons.org/licenses/by/3.0'))).toBe(WCVP_LICENCE_README);
    expect(wcvpLicenceProblem(readme('Licensed under http://creativecommons.org/licenses/by/3.0'))).toBeNull();
    expect(wcvpLicenceProblem('Licensed under http://creativecommons.org/licenses/by/3.0 Version "16" Extracted: 04/06/2026')).toBeNull();
  });
  it('another licence, or none, stops the load with a plain message naming the file to change', () => {
    const other = wcvpLicenceProblem(readme('Licensed under http://creativecommons.org/licenses/by/4.0'));
    expect(other).toContain('says "Licensed under http://creativecommons.org/licenses/by/4.0"');
    expect(other).toContain('src/lib/dossier/wcvp-licence.ts');
    expect(wcvpLicenceProblem(readme('No licence here'))).toContain('has no "Licensed under" line');
  });
  it('the loader reads the licence with the day, and stops on another', () => {
    // A made-up README_WCVP.xlsx (its shared strings only, as the loader reads them), in a folder of its own.
    const dir = mkdtempSync(join(tmpdir(), 'r333b-'));
    const write = (licence: string) => writeFileSync(join(dir, 'README_WCVP.xlsx'), zipSync({ 'xl/sharedStrings.xml': strToU8(readme(licence)) }));
    try {
      write('Licensed under http://creativecommons.org/licenses/by/3.0');
      expect(wcvpFileDay(dir)).toBe('2026-06-04');
      write('Licensed under http://creativecommons.org/licenses/by/4.0');
      expect(() => wcvpFileDay(dir)).toThrow(/says "Licensed under http:\/\/creativecommons\.org\/licenses\/by\/4\.0"/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
  it('each species list file\'s Kew line names the site\'s licence for the checklist (GBIF\'s line keeps its own)', () => {
    // The three lines were edited by hand in round 333 to what scripts/select-species.ts now writes; a list written by
    // an older script, or a constant changed without the lists, fails here.
    for (const f of ['scripts/species-list.txt', 'scripts/species-new-r85.txt', 'scripts/species-queue.txt', 'scripts/species-queue-second.txt']) {
      const head = readFileSync(f, 'utf8').split('\n').filter((l) => l.startsWith('# Source: '));
      const kew = head.filter((l) => l.startsWith('# Source: Kew, World Checklist of Vascular Plants'));
      expect(kew, f).toHaveLength(1);
      expect(kew[0], f).toContain(`, ${WCVP_LICENCE}: `);
      expect(head.find((l) => l.startsWith('# Source: GBIF Backbone Taxonomy')), f).toContain(', CC BY 4.0: ');
    }
  });
  it('every place the site names the checklist\'s licence says CC BY 3.0', () => {
    const row = LICENCE_ROWS.find((r) => r.from.startsWith('World Checklist of Vascular Plants (WCVP), RBG Kew'))!;
    expect(row.from).toBe('World Checklist of Vascular Plants (WCVP), RBG Kew, version 16, extracted 4 June 2026');
    expect(row.licence).toEqual([[WCVP_LICENCE, WCVP_LICENCE_HREF]]);
    expect(WCVP_LICENCE).toBe('CC BY 3.0');
    expect(DATASET_SOURCES.find((s) => s.name.startsWith('World Checklist'))!.license).toBe('https://creativecommons.org/licenses/by/3.0/');
    expect(readFileSync('NOTICE', 'utf8')).toMatch(/World Checklist of Vascular Plants, RBG Kew +CC BY 3\.0/);
    const how = readFileSync('src/routes/about/how/+page.svelte', 'utf8');
    expect(how).toMatch(/World Checklist of Vascular Plants \(WCVP\), RBG Kew<\/th>.*<a href="https:\/\/creativecommons\.org\/licenses\/by\/3\.0\/">CC BY 3\.0<\/a><\/td><\/tr>/);
    for (const f of ['src/lib/browse/csv.ts', 'src/lib/browse/sources.ts', 'src/routes/species/[slug]/+page.svelte', 'src/routes/genus/[slug]/sheet/+page.svelte', 'src/lib/share/card.ts', 'scripts/export-corpus-lib.ts', 'scripts/select-species.ts', 'NOTICE', 'src/routes/about/how/+page.svelte']) {
      const lines = readFileSync(f, 'utf8').split('\n').filter((l) => /WCVP|World Checklist|RBG Kew|Govaerts/.test(l) && !/Bachman|zenodo/i.test(l));
      for (const l of lines) expect(l, f).not.toMatch(/CC BY 4\.0|licenses\/by\/4\.0/);
    }
  });
});
