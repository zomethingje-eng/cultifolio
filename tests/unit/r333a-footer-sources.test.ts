/**
 * Round 333 (the reviewer's reply 39, part 2; the coordinator's rulings of 18 December): the footer says how many sources
 * there are and where each is named, not the list. The number is /about/data's rows, never typed (rule 5).
 *
 * 1. The footer's number (src/lib/ui/source-count.json) is the table's count: its rows, one for each source, and a row
 *    for each list card the site shows and draws by. Run `npx tsx scripts/source-count.ts` after a change.
 * 2. One row for each source: no two rows name one source; ETOPO, NASA POWER and Natural Earth each have their own.
 * 3. Each row gives a version, or says what stands in its place; no row's words hold an em dash.
 * 4. The footer's line: the count, the words' constant, the link to the table, and the sentence after it kept whole.
 * 5. The page draws its rows from licences.ts, with the list cards' rows after them.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { LICENCE_ROWS, READ_LIVE } from '../../src/routes/about/data/licences';
import { sourceCount } from '../../src/routes/about/data/source-count';
import { SOURCE_COUNT, SOURCES_NAMED } from '$lib/ui/footer-sources';
import { LIST_CARDS } from '$dossier/list-cards';
import { listTableCards } from '$dossier/lists';

const shown = listTableCards(LIST_CARDS);

describe('r333a 1: the footer counts the table', () => {
  it('the stored number is the count of the rows (run scripts/source-count.ts after a change)', () => {
    expect(SOURCE_COUNT, 'src/lib/ui/source-count.json is stale: run `npx tsx scripts/source-count.ts` and commit the file').toBe(sourceCount());
    const inRows = new Set(LICENCE_ROWS.flatMap((r) => r.cards ?? []));
    expect(sourceCount()).toBe(LICENCE_ROWS.filter((r) => !r.unused).length + new Set(shown.filter((c) => !inRows.has(c.id)).map((c) => c.credit)).size);
  });
  it('a source no served page shows is a row and is not counted (rule 5)', () => {
    expect(LICENCE_ROWS.filter((r) => r.unused).map((r) => r.from)).toEqual(['National checklists, through GBIF']);
    for (const r of LICENCE_ROWS.filter((r) => r.unused)) expect(r.standIn, r.from).toMatch(/no page shows one today/);
  });
  // Rounds 324 to 326: each card shown adds one, and a card taken back before the push takes it off (by the script, the
  // stale check above): the ultramafic map alone 22; with one more card 23, two 24, all three 25.
  // Round 346: six more, one of them GRIN's uses, whose source is the written row of GRIN's names (the same file): ten
  // cards, nine new sources, 30. Round 348: GloNAF, 31. Round 418: the e-Flora of South Africa, two cards of one source, 32.
  it('today: 22 written rows, one of them unused, and the cards shown, one source each but GRIN\'s uses', () => {
    expect(LICENCE_ROWS.length).toBe(22);
    expect(shown.map((c) => c.id)).toEqual(['growth-form', 'storage-organ', 'seed-dormancy', 'grin-uses', 'brazil-flora', 'glonaf', 'eive', 'eflora-habitat', 'eflora-flowering', 'soil-temperature', 'rock-usgs', 'rock-egdi', 'rock-ultramafic']);
    expect(SOURCE_COUNT).toBe(21 + shown.length - 2);
    expect(SOURCE_COUNT).toBe(32);
  });
  it('a card a written row names as its own is of that row\'s source, and only GRIN\'s two are', () => {
    const named = LICENCE_ROWS.filter((r) => r.cards).map((r) => [r.id, r.cards]);
    expect(named).toEqual([['grin-names-row', ['grin-uses', 'grin-names']]]);
    for (const r of LICENCE_ROWS.filter((x) => x.cards)) {
      for (const id of r.cards!) {
        const c = LIST_CARDS.find((x) => x.id === id)!;
        expect(c, id).toBeTruthy();
        expect(r.from.startsWith(`${c.credit}, `), id).toBe(true);
      }
    }
  });
});

describe('r333a 2: one row for each source', () => {
  it('no two rows name one source, and no card a written row\'s', () => {
    const from = [...LICENCE_ROWS.map((r) => r.from), ...shown.map((c) => c.source)];
    expect(new Set(from).size).toBe(from.length);
  });
  it('ETOPO, NASA POWER and Natural Earth each a row of its own; OpenAlex, BHL and the national checklists have theirs', () => {
    for (const s of ['ETOPO 2022 (NOAA)', 'NASA POWER', 'Natural Earth', 'OpenAlex', 'Biodiversity Heritage Library', 'National checklists, through GBIF']) {
      expect(LICENCE_ROWS.filter((r) => r.from === s), s).toHaveLength(1);
    }
    for (const s of ['ETOPO', 'NASA POWER', 'Natural Earth']) expect(LICENCE_ROWS.filter((r) => r.from.includes(s)), s).toHaveLength(1);
  });
});

describe('r333a 3: a version, or what stands in its place', () => {
  // The iNaturalist flowering row's licence cell says each page cites the download by its DOI and day.
  const CITED_IN_LICENCE = /^iNaturalist's research-grade observations/;
  it('each row', () => {
    for (const r of LICENCE_ROWS) {
      const ok = /\d|\bversion\b/.test(r.from) || !!r.standIn || (CITED_IN_LICENCE.test(r.from) && r.licence.join('').includes('DOI and day'));
      expect(ok, r.from).toBe(true);
    }
    expect(LICENCE_ROWS.filter((r) => r.standIn === READ_LIVE).map((r) => r.from)).toEqual(['Wikidata', 'iNaturalist, GBIF, Wikimedia Commons and open-access papers', 'Wikipedia', 'NASA POWER', 'OpenAlex']);
  });
  it('no em dash in any row', () => {
    const words = LICENCE_ROWS.flatMap((r) => [r.part, r.from, r.standIn ?? '', ...r.licence.map((l) => (typeof l === 'string' ? l : l[0]))]);
    for (const w of words) expect(w, w).not.toMatch(/—/);
  });
});

describe('r333a 4: the footer\'s line', () => {
  const layout = readFileSync('src/routes/+layout.svelte', 'utf8');
  const line = /<p>Sources: [\s\S]*?<\/p>/.exec(layout)![0];
  // Round 360 (reply 73 B): the sentence after them says the two cookies, and where the page's parts come from (r360a).
  it('the count, the constant, the link, and the sentences after it', () => {
    expect(line).toBe('<p>Sources: {SOURCE_COUNT}, {SOURCES_NAMED} on <a href="/about/data#licences">the data page</a>. Each figure and photograph names its own. No account. This site sets two cookies, for your units and your hemisphere. No analytics and no tracking cookies.{#if ownAddresses(page.url)}{\' \'}This page\'s fonts, photographs and scripts all come from this site\'s own addresses.{/if} Your collection stays on this device{#if sync.configured}, and in a vault only your key opens{:else}{\' \'}unless you turn on sync{/if}.</p>');
    expect(SOURCES_NAMED).toBe('each named with its version or the day read, and its licence,');
  });
  it('the footer names no source', () => {
    for (const s of ['GBIF', 'WCVP', 'CHELSA', 'Wikipedia', 'OpenAlex']) expect(line, s).not.toContain(s);
  });
  it('the link\'s target is on the page', () => {
    expect(readFileSync('src/routes/about/data/+page.svelte', 'utf8')).toContain('<h2 id="licences">');
  });
});

describe('r333a 5: the page draws the rows', () => {
  const page = readFileSync('src/routes/about/data/+page.svelte', 'utf8');
  it('the rows come from the page\'s load, so no browser code carries them (the offline install unchanged)', () => {
    const load = readFileSync('src/routes/about/data/+page.server.ts', 'utf8');
    expect(load).toContain("import { LICENCE_ROWS } from './licences';");
    expect(load).toContain('licences: LICENCE_ROWS,');
    expect(page).not.toMatch(/from '\.\/licences'/);
  });
  it('from licences.ts, then the list cards\' rows', () => {
    const a = page.indexOf('{#each data.licences as r (r.from)}');
    const b = page.indexOf('{#each data.lists as r (r.id)}<tr id="ls-row-{r.id}">');
    expect(a).toBeGreaterThan(0);
    expect(b).toBeGreaterThan(a);
    expect(page.slice(page.indexOf('<tbody>', page.indexOf('<h2 id="licences">')), a)).not.toContain('<tr>');
  });
});
