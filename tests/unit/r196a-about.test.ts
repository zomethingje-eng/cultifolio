/**
 * Round 196 (docs/REVIEW-ROUND-196.md; the review hand-off's round 72, /about; the owner's decisions of 4 December 2026).
 * Proves:
 *
 * 1. The site's one mail address is hello@cultifolio.com (the owner's, no placeholder), printed on /about and on
 *    /about/posting from the one constant; the owner is named by his initials, "Made by JF", and no page names him
 *    otherwise; the glossary's sentence is under "How AI was used".
 * 2. /about says what the reference is not (care advice, the pages with no climate or no cold figures counted from the
 *    reference, what is not measured, how to report an error), what the site will not do, who pays with no figure, and
 *    what is kept if it closes, only what is true of the code: the derived dataset's DOI read from where /about/data reads it.
 * 3. Coverage is counted from the browse table by the index's four climate states and its record lows; a table with no
 *    record lows counts none as not counted (null), never as none; an answer whose parts exceed its whole is refused.
 * 4. The Questions page: eight to ten questions, each answered in two or three sentences, each linking a part of an about page
 *    that is there; the row of about pages reaches it.
 * 5. /about/corrections and /about/how say whether the editor's desk is open from the flag the forms read, and no longer
 *    "once the desk is open"; /about/how names the species page's section by its heading, "The year at the habitat".
 *
 * On 737fa36: 1 FAILED (no $lib/ui/contact; "Made by Jonathan"); 2 FAILED (no #not, #will-not, #pays); 3 FAILED (no
 * $lib/browse/coverage); 4 FAILED (no /about/questions); 5 FAILED ("once the editor's desk is open", "The Climate section
 * further down").
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { CONTACT, CONTACT_HREF } from '$lib/ui/contact';
import { coverageOf, isCoverage, ASKED } from '$lib/browse/coverage';
import { prepared } from '$lib/browse/engine';
import { DOORS } from '$dossier/starters';
import { QUESTIONS } from '../../src/routes/about/questions/questions';
import { GBIF_DERIVED_DOI } from '../../src/routes/about/data/reference';

const raw = (f: string) => readFileSync(f, 'utf8');
const ABOUT = 'src/routes/about/+page.svelte';
const HOW = 'src/routes/about/how/+page.svelte';
const POSTING = 'src/routes/about/posting/+page.svelte';
const section = (src: string, id: string) => new RegExp(`<section aria-labelledby="${id}">([\\s\\S]*?)</section>`).exec(src)?.[1] ?? '';
const files = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? files(p) : [p]; });

describe('r196a 1: the address and the owner\'s name', () => {
  it('hello@cultifolio.com, on /about and /about/posting from the one constant', () => {
    expect(CONTACT).toBe('hello@cultifolio.com');
    expect(CONTACT_HREF).toBe('mailto:hello@cultifolio.com');
    for (const f of [ABOUT, POSTING]) {
      expect(raw(f), f).toContain("import { CONTACT, CONTACT_HREF } from '$lib/ui/contact';");
      expect(raw(f), f).toMatch(/<a href=\{CONTACT_HREF\}[^>]*>\{CONTACT\}<\/a>/);
    }
    expect(section(raw(ABOUT), 'contact')).toMatch(/for a correction, to have something taken down, or for a society or a club/);
  });
  it('"Made by JF", and no page names the owner otherwise', () => {
    const who = section(raw(ABOUT), 'who');
    expect(who).toContain('Made by JF, who grows');
    const named = files('src').filter((f) => /\.(svelte|ts|json|html)$/.test(f) && /\bJonathan\b/.test(raw(f)));
    expect(named).toEqual([]);
    expect(raw('README.md')).not.toMatch(/\bJonathan\b/);
  });
  it('the glossary\'s sentence is under "How AI was used", not the owner\'s paragraph', () => {
    expect(section(raw(ABOUT), 'who')).not.toContain('glossary');
    expect(section(raw(ABOUT), 'ai')).toContain('<a href="/glossary">glossary</a> of the words the pages use'); // round 198: its own address
  });
});

describe('r196a 2: what this is not, what it will not do, who pays, if it closes', () => {
  const src = raw(ABOUT);
  it('not care advice; the counts from the reference; what is not measured; how to report an error', () => {
    const not = section(src, 'not');
    expect(not).toContain('The habitat figures are not care advice.');
    expect(not).toContain('Published guides are short facts from gardens, societies and growers, each named and linked.'); // round 462
    expect(not).toContain('<Coverage as="sentence" />');
    expect(not).toMatch(/Not measured: the soil/);
    expect(not).toContain('"Report a problem with this page"');
    expect(not).toContain('{CONTACT}');
    // No count typed into the page: the sentence's figures are the component's, read from /api/coverage.
    expect(not.replace(/<[^>]+>|\{[^}]*\}/g, ' ')).not.toMatch(/\d/);
  });
  it('the will-not list, each line true of the code', () => {
    const items = [...section(src, 'will-not').matchAll(/<li>([^<]+)<\/li>/g)].map((m) => m[1]);
    expect(items.join(' ')).toMatch(/no computed watering schedule/);
    for (const w of ['identifying a plant from a photograph', 'No comments', 'No rankings of growers', 'No accounts', 'No marketplace', 'no affiliate links', 'No single score']) expect(items.join(' ')).toContain(w);
    // Helpful exists (round 146): the list says what it is rather than "no likes".
    expect(items.join(' ')).not.toMatch(/no likes/i);
    expect(items.join(' ')).toContain('Helpful counts readers who found a guide useful');
  });
  it('who pays, with no figure; what is kept if it closes, the DOI read from /about/data\'s constant', () => {
    const pays = section(src, 'pays');
    expect(pays).toContain('The owner pays the running costs.');
    expect(/<p>([^<]*)<\/p>/.exec(pays)![1]).toBe('The owner pays the running costs. There is no advertising and nothing is sold.'); // no figure, no month
    expect(pays).toContain('{#if GBIF_DERIVED_DOI}');
    expect(GBIF_DERIVED_DOI).toBe('10.15468/dd.gv7t6w'); // round 445: registered again, 30 December 2026
    // Round 238 (7 December 2026): deposited in Zenodo; until then "The reference itself is not deposited in an archive."
    expect(pays).toContain('A copy of the reference as built on 1 January 2027 is deposited in Zenodo as <a href="https://doi.org/{DEPOSIT.doi}" rel="noopener">{DEPOSIT.doi}</a>.');
    expect(pays).not.toContain('not deposited');
    expect(pays).toContain('licensed CC BY 4.0, so anyone may rehost them with credit');
  });
});

describe('r196a 3: coverage, counted from the browse table', () => {
  const t = (low: boolean) => ({
    v: 1 as const, n: 7, name: ['Aa a', 'Ab b', 'Ac c', 'Ad d', 'Ba a', 'Bb b', 'Ca a'], key: [1, 2, 3, 4, 5, 6, 7], gbif: [1, 2, 3, 0, 5, 6, 7], slug: {}, common: Array(7).fill(''),
    families: ['Cactaceae', 'Orchidaceae', 'Pinaceae'], family: [0, 0, 0, 0, 1, 1, 2], origins: [], origin: Array.from({ length: 7 }, () => []),
    climate: 'oonporo', grown: Array(7).fill(-1), changed: Array(7).fill(0), ...(low ? { low: [-3.1, null, null, null, null, null, 2] } : {}), rec: Array(7).fill(0), rain: Array(7).fill(-1), yr: '-------'
  });
  it('the whole and each asked family, by the index\'s four states; the record lows', () => {
    const c = coverageOf(prepared(t(true) as never));
    expect(c.all).toEqual({ species: 7, ok: 4, none: 1, refused: 1, pending: 1, okNoLow: 2 });
    expect(c.families.map((f) => [f.family, f.door, f.species, f.ok, f.none, f.refused, f.pending, f.okNoLow])).toEqual([['Cactaceae', 'Cacti', 4, 2, 1, 0, 1, 1], ['Orchidaceae', 'Orchids', 2, 1, 0, 1, 0, 1]]);
    expect(isCoverage(c)).toBe(true);
  });
  it('a table with no record lows: not counted, never none', () => {
    const c = coverageOf(prepared(t(false) as never));
    expect(c.all.okNoLow).toBeNull();
    expect(c.families.every((f) => f.okNoLow === null)).toBe(true);
  });
  it('the asked families are the doors\' families, in their order; an answer whose parts exceed its whole is refused', () => {
    expect(ASKED.map((a) => a.family)).toEqual(DOORS.flatMap((d) => d.families));
    expect(isCoverage({ all: { species: 2, ok: 2, none: 1, refused: 0, pending: 0, okNoLow: 0 }, families: [] })).toBe(false);
    expect(isCoverage({ all: { species: 2, ok: 1, none: 0, refused: 0, pending: 0, okNoLow: 2 }, families: [] })).toBe(false);
    expect(isCoverage(null)).toBe(false);
  });
});

describe('r196a 4: the Questions page', () => {
  it('eight to ten questions, each two sentences and a link to a part that is there', () => {
    expect(QUESTIONS.length).toBeGreaterThanOrEqual(8);
    expect(QUESTIONS.length).toBeLessThanOrEqual(10);
    const ids = (f: string) => new Set([...raw(f).matchAll(/\bid="([\w-]+)"/g)].map((m) => m[1]));
    const FILE: Record<string, string> = { '/about': ABOUT, '/about/how': HOW, '/about/posting': POSTING, '/about/corrections': 'src/routes/about/corrections/+page.svelte', '/about/privacy': 'src/routes/about/privacy/+page.svelte' }; // round 260: Privacy's own page
    for (const q of QUESTIONS) {
      expect(q.q, q.id).toMatch(/\?$/);
      expect(q.a.length === 2 || (q.id === 'zone' && q.a.length === 4) || (q.id === 'care' && q.a.length === 3), q.id).toBe(true); // round 395: the zone's measured error, on mountains and coasts, and the few-records rule; round 462: care's published guides
      for (const s of q.a) expect(s, q.id).toMatch(/^[A-Z"].*[.]$/);
      const [path, part] = q.href.split('#');
      expect(FILE[path], q.href).toBeDefined();
      if (part) expect(ids(FILE[path]).has(part), q.href).toBe(true);
      expect(existsSync(q.at), q.at).toBe(true);
    }
  });
  it('the row of about pages reaches it, and the sitemap lists it', () => {
    expect(raw('src/lib/ui/about-pages.ts')).toContain("{ id: 'questions', href: '/about/questions', label: 'Questions' }"); // round 198: the one list
    expect(raw('src/routes/about/questions/+page.ts')).toMatch(/prerender = true/);
    expect(raw('src/lib/server/sitemap.ts')).toContain("'/about/questions'");
  });
});

describe('r196a 5: the desk said as it is', () => {
  it('/about/corrections and /about/how read the flag; "once … open" is gone', () => {
    for (const f of ['src/routes/about/corrections/+page.svelte', HOW]) {
      expect(raw(f), f).toContain('<DeskOpen />');
      expect(raw(f), f).not.toMatch(/once the editor's desk is open|once the editor has opened posting|Once the editor's desk is open/);
    }
    expect(raw('src/lib/ui/DeskOpen.svelte')).toContain("import('$lib/growers/client').then((c) => c.postingOpen())"); // on demand since round 383: the client's key code is not in the first download
  });
  it('/about/how names the section by its heading', () => {
    expect(raw(HOW)).not.toContain('The Climate section further down');
    expect(raw(HOW)).toContain('The year at the habitat, further down, draws it in one chart');
    // Round 265: the section is a Fold, its h2 drawn by Fold.svelte from the heading snippet.
    expect(raw('src/routes/species/[slug]/+page.svelte')).toMatch(/<Fold id="s-climate"[^>]*>\{#snippet heading\(\)\}The year at the habitat\{\/snippet\}/);
  });
});
