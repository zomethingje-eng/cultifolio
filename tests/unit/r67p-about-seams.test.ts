/**
 * The about pages' seams the earlier seam tests did not check (round sixty-seven; triage-66 P4, S-F6, S-F7, S-F8, R45-13).
 * Whole sentences and clauses, compared exactly, each beside the code that makes it true: a substring passed with the
 * sentence around it gone or changed.
 *
 * - the cookies, both ways, and that the server sets none;
 * - the framework's own session keys, which no `getItem`/`setItem` of the app's names;
 * - the browser's HTTP cache of this site's answers (a search kept a day under its URL);
 * - hover preloading, off on a private page everywhere, the tray outside <main> included;
 * - the reload under a new version;
 * - the "keep data" question's month;
 * - the sources: Natural Earth and Wikidata, which the footer and every species page credit.
 *
 * Round seventy (triage-69 P2): the cookies, the framework's session keys, the HTTP cache, hover preloading, the reload
 * under a new version, the failed move's requests, the "keep data" month, Natural Earth and the labels page's picks are
 * read by the new method in r70p-about-seams.test.ts, and left this file. What stays is the sources' two lists and the
 * Wikidata sentence, which B changes this round; its test is replaced at the merge's second pass.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { SOURCES } from '../../src/routes/about/sources';

const raw = (f: string) => readFileSync(f, 'utf8');
const text = (f: string) => raw(f).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
const how = text('src/routes/about/how/+page.svelte');


describe('the sources, both ways', () => {
  // Round 333: the footer counts the sources and no longer names them; the brief is held to the list /about/how's table is
  // (SOURCES, held row for row by r87p about 2).
  /** The list's names as the brief writes them. */
  const BRIEF: Record<string, string> = { "Kew's World Checklist of Vascular Plants": "Kew's WCVP", 'Ultramafic soils of the Americas (Dryad)': 'Ultramafic soils of the Americas', 'SoilTemp (Lembrechts et al. 2022)': 'SoilTemp' };
  it('the brief names every source of the list, and no other', () => {
    // Round 346: the list sources shown in the first wave are a sentence of their own, the brief being at sixty words (r84a).
    const lists = /Its lists also come from (.+?)\. Nothing about a species/.exec(how)![1].split(/, | and (?=[A-Z])/);
    // Round 400: and with the Red List the first sentence ran past sixty, so the last of them are a second.
    const rest = /The rest is from (.+?)\. Its lists/.exec(how)![1].split(/, | and (?=[A-Z])/);
    const brief = [...(/built ahead of time from public data \(([^)]+)\)/.exec(how)![1].split(', ')), ...rest, ...lists].map((s) => s.trim());
    expect(brief.sort()).toEqual(SOURCES.map((f) => BRIEF[f] ?? f).sort());
    expect(brief).toContain('Natural Earth');
    expect(brief).toContain('Wikidata');
  });
  // The Wikidata sentence, pinned whole with the code's shape until round seventy, is read for its claims and driven with
  // its cases in r70p-about-rules.test.ts (triage-69 P2; B2 changed the rule it pinned).

});
