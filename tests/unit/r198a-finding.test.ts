/**
 * Round 198 (docs/REVIEW-ROUND-198.md; the review hand-off's round 72, "Finding your way", and 72.13, the one sentence).
 * Proves, from the source:
 *
 * 1. A page's kicker is its section (Reference, My plants, Growers, About), never "Cultifolio" (72.22).
 * 2. The about pages are one list in one order, which the row, the More menu and the footer read; Growers is in More's
 *    first group after Today, and Growers and Guides lead the footer (72.10, 72.20).
 * 3. The glossary is at /glossary: /about/how's 53 entries word for word, in eight headed groups, the species page's
 *    first, each group alphabetical; its links to /about/how's sections land on ids that page has (72.9).
 * 4. /spaces, /batches, /species and /about/changes redirect in the hook's table of moved addresses, and nothing is
 *    renamed (72.23).
 * 5. One sentence and one short form: /about and the README say the sentence; the title, the front page's description,
 *    the manifest and the footer say the short form (72.13).
 *
 * On dc33561: every test FAILED ($lib/ui/section, $lib/ui/about-pages and $lib/ui/site-words did not exist; PageHead's
 * kicker defaulted to "Cultifolio"; the glossary was /about/how's; the four addresses were 404s; the manifest and the README
 * said "A species reference that shows its sources").
 */
import { SOIL_GLOSSARY } from '../../src/lib/dossier/list-cards-ux4';
import { DORMANCY_GLOSSARY } from '../../src/lib/dossier/list-cards';
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { sectionOf } from '$lib/ui/section';
import { ABOUT_PAGES, MORE_ABOUT, ALL_ABOUT_HREF } from '$lib/ui/about-pages';
import { MENU, WAYS, isHere, type MenuGroup } from '$lib/ui/menu';
import { SITE_SENTENCE, SITE_REACH, SITE_SHORT, SITE_TITLE } from '$lib/ui/site-words';

const read = (f: string) => readFileSync(f, 'utf8');
const plain = (h: string) => h.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
function svelteFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => { const p = join(dir, n); return statSync(p).isDirectory() ? svelteFiles(p) : p.endsWith('.svelte') ? [p] : []; });
}

describe('r198a 1: the kicker is the section', () => {
  it('each part of the site by its address', () => {
    for (const p of ['/', '/species/copiapoa-cinerea', '/browse', '/genus/copiapoa', '/family/cactaceae', '/region/chile-north', '/compare']) expect(sectionOf(p), p).toBe('Reference');
    for (const p of ['/plants', '/plants/new', '/places', '/propagation/new', '/labels', '/today', '/settings', '/backup', '/sync']) expect(sectionOf(p), p).toBe('My plants');
    for (const p of ['/growers', '/guides', '/guides/write', '/desk']) expect(sectionOf(p), p).toBe('Growers');
    for (const p of ['/about', '/about/posting', '/changes', '/glossary']) expect(sectionOf(p), p).toBe('About');
  });
  it('PageHead reads it, and no page names "Cultifolio" or a kicker of its own outside the four', () => {
    const head = read('src/lib/ui/PageHead.svelte');
    expect(head).not.toContain("kick = 'Cultifolio'");
    expect(head).toContain('sectionOf(page.url.pathname)');
    const kicks = svelteFiles('src/routes').flatMap((f) => [...read(f).matchAll(/<PageHead[^>]*?\skick=(?:"([^"]*)"|\{([^}]*)\})/g)].map((m) => [f, m[1] ?? m[2]]));
    for (const [f, k] of kicks) expect(['Reference', 'My plants', 'Growers', 'About'], `${f}: ${k}`).toContain(k);
  });
});

describe('r198a 2: one list of about pages, and Growers in reach', () => {
  it('the list, in the hand-off\'s order, Questions after the first four', () => {
    expect(ABOUT_PAGES.map((a) => a.label)).toEqual(['About', 'How it is made', 'The data', 'Privacy', 'Questions', 'Corrections', 'Changes', 'Formats', 'Posting terms']);
    expect(MORE_ABOUT).toBe(4);
    expect(ALL_ABOUT_HREF).toBe('/about#about-pages');
    for (const a of ABOUT_PAGES) {
      const path = a.href.split('#')[0];
      const route = path === '/changes' ? 'src/routes/changes/+page.svelte' : `src/routes${path}/+page.svelte`;
      expect(existsSync(route), a.href).toBe(true);
    }
  });
  it('the row, More and the footer read it; the row is on every about page, Posting terms\' too', () => {
    const nav = read('src/routes/about/AboutNav.svelte');
    expect(nav).toContain('{#each ABOUT_PAGES as l (l.id)}');
    expect(nav).toContain('id="about-pages"');
    const layout = read('src/routes/+layout.svelte');
    // Round 450: More's rows are a list of their own, src/lib/ui/menu.ts, its About row these.
    const about = MENU.find((m) => m.label === 'About')! as MenuGroup;
    expect(about.items.map((x) => x.href)).toEqual([...ABOUT_PAGES.slice(0, MORE_ABOUT).map((a) => a.href), ALL_ABOUT_HREF, '/glossary', 'https://github.com/zomethingje-eng/cultifolio']);
    expect(layout).toMatch(/const footLinks = \[\s*\{ href: '\/growers', label: 'Growers' \}, \{ href: '\/guides', label: "Growers' guides" \},\s*\.\.\.ABOUT_PAGES/);
    expect(layout).not.toMatch(/label: 'Data' \}/);
    for (const f of ['about/+page.svelte', 'about/how/+page.svelte', 'about/data/+page.svelte', 'about/questions/+page.svelte', 'about/corrections/+page.svelte', 'about/formats/+page.svelte', 'about/posting/+page.svelte', 'changes/+page.svelte', 'glossary/+page.svelte']) {
      expect(read(`src/routes/${f}`), f).toMatch(/<AboutNav at="[a-z]+" \/>/);
    }
  });
  it('round 450: More is five rows, three of them groups, and every address of the nineteen links it was is still in it', () => {
    expect(MENU.map((m) => m.label)).toEqual(['Find a plant', 'Your plants', 'Growers', 'Settings', 'About']);
    expect(MENU.filter((m) => 'items' in m).map((m) => m.label)).toEqual(['Find a plant', 'Your plants', 'About']);
    const all = MENU.flatMap((m) => ('items' in m ? m.items.map((x) => x.href) : [m.href]));
    for (const h of ['/', '/plants', '/places', '/propagation', '/today', '/growers', '/compare', '/labels', '/settings', '/backup', '/sync', '/about', '/about/how', '/about/data', '/about/privacy', '/about#about-pages', '/glossary']) expect(all, h).toContain(h);
    expect(new Set(all).size).toBe(all.length);
    expect(new Set(MENU.flatMap((m) => ('items' in m ? m.items.map((x) => x.label) : [m.label]))).size).toBe(all.length);
  });
  it('round 450: each way to find a plant is a page of the site, and the page being read is told by its address', () => {
    for (const w of WAYS) {
      const path = w.href.split('#')[0];
      expect(['+page.svelte', '+page.server.ts', '+server.ts'].some((f) => existsSync(`src/routes${path}/${f}`)), w.href).toBe(true);
    }
    expect(isHere('/', '/species/copiapoa-cinerea')).toBe(true);
    expect(isHere('/', '/browse')).toBe(false);
    expect(isHere('/region', '/region/chile-north')).toBe(true);
    expect(isHere('/region#where', '/region')).toBe(false);
    expect(isHere('/group', '/growers')).toBe(false);
  });
});

describe('r198a 3: the glossary at /glossary', () => {
  const g = read('src/routes/glossary/+page.svelte');
  const how = read('src/routes/about/how/+page.svelte');
  const entries = [...g.matchAll(/<dt>([^<]+)<\/dt><dd>([\s\S]*?)<\/dd>/g)];
  // Round 257 (OUTSIDE 100): 54, with the wild record; round 276 (UX-4's 111): 55, with the IUCN Red List; round 277 (UX-4's 112): 57, with biome and ecoregion; round 278 (UX-4's 113): 58, with the type specimen; round 326: 59, with the soil card's label; round 346: 60, with seed dormancy.
  it('60 entries in eight headed groups, the species page\'s first, each alphabetical', () => {
    expect(entries).toHaveLength(60);
    const heads = [...g.matchAll(/<h2 id="g-[a-z-]+">([^<]+)<\/h2>/g)].map((m) => m[1]);
    expect(heads).toEqual(['On a species page', 'What a source answered', 'Names', 'Records and ranges', 'Your plants', 'Sync', 'Growers', 'The server']);
    const key = (t: string) => t.replace(/^(A|The) /, '').replace(/^\//, '').toLowerCase();
    for (const part of g.split(/<h2 id="g-/).slice(1)) {
      const labels = [...part.matchAll(/<dt>([^<]+)<\/dt>/g)].map((m) => key(m[1]));
      expect(labels, labels.join(', ')).toEqual([...labels].sort((a, b) => a.localeCompare(b)));
    }
  });
  // Round 326: the soil card's label, word for word as the card's file holds it (the reviewer's reply 33).
  it('the soil card\'s entry is SOIL_GLOSSARY, word for word', () => {
    const e = entries.find((m) => m[1] === SOIL_GLOSSARY.term);
    expect(e?.[2]).toBe(SOIL_GLOSSARY.text);
  });
  // Round 346: the seed dormancy card's term, word for word as the reviewer's reply 16 accepted it.
  it('the seed dormancy card\'s entry is DORMANCY_GLOSSARY, word for word, linking the list\'s note on the data page', () => {
    const e = entries.find((m) => m[1] === DORMANCY_GLOSSARY.term);
    expect(e?.[2]).toBe(DORMANCY_GLOSSARY.html);
    expect(DORMANCY_GLOSSARY.html).toContain('The class is not sowing advice.');
    expect(DORMANCY_GLOSSARY.html).toContain('href="/about/data#ls-note-seed-dormancy-0"');
  });
  it('/about/how keeps only a pointer under its anchor, and no entry of its own', () => {
    expect(how).not.toContain('<dl class="gloss">');
    expect(how).toContain('<h2 id="glossary">Words the app uses</h2>');
    expect(how).toMatch(/<a href="\/glossary">glossary<\/a>, which has its own page/);
  });
  it('every link to /about/how lands on an id it has; no entry says "above"', () => {
    for (const m of g.matchAll(/href="\/about\/how#([^"]+)"/g)) expect(how, m[1]).toContain(`id="${m[1]}"`);
    expect(g).not.toMatch(/href="#(?!g-|term-)/);
    for (const [, dt, dd] of entries) expect(plain(dd), dt).not.toMatch(/\babove\b/);
  });
  it('no page links the old address', () => {
    for (const f of svelteFiles('src')) expect(read(f), f).not.toContain('/about/how#glossary');
  });
});

describe('r198a 4: redirects, no renames', () => {
  // In the hook's table of moved addresses, as /benches and /sowings are: a tail and a query kept (r198b 3 drives them).
  const hooks = read('src/hooks.server.ts');
  const moved = hooks.slice(hooks.indexOf('const MOVED'), hooks.indexOf('];', hooks.indexOf('const MOVED')));
  for (const [from, to] of [[String.raw`/^\/spaces(?=\/|$)/`, '/places'], [String.raw`/^\/batches(?=\/|$)/`, '/propagation'], [String.raw`/^\/species\/?$/`, '/browse'], [String.raw`/^\/about\/changes\/?$/`, '/changes']]) {
    it(`${from} redirects to ${to}`, () => {
      expect(moved).toContain(`[${from}, '${to}']`);
    });
  }
  it('no page of its own stands at the four addresses', () => {
    for (const d of ['spaces', 'batches', 'about/changes']) expect(existsSync(`src/routes/${d}`), d).toBe(false);
    expect(existsSync('src/routes/species/+page.ts') || existsSync('src/routes/species/+page.svelte')).toBe(false);
  });
  it('the pages keep their addresses', () => {
    for (const f of ['places/+page.svelte', 'propagation/+page.svelte', 'browse/+page.svelte', 'changes/+page.svelte']) expect(existsSync(`src/routes/${f}`), f).toBe(true);
  });
});

describe('r198a 5: one sentence, one short form', () => {
  it('the two', () => {
    expect(SITE_SENTENCE).toBe('A plant species reference in which every figure says where it came from, a private record of your own plants, and what growers share of how they grow.');
    expect(SITE_SHORT).toBe('A reference to plants and their native habitats, to inform cultivation, with a private plant record.');
    expect(SITE_TITLE).toBe('Cultifolio: a reference to plants and their native habitats, to inform cultivation, with a private plant record');
  });
  it('/about and the README say the sentence', () => {
    expect(read('src/routes/about/+page.svelte')).toContain('sub={SITE_SENTENCE}');
    expect(read('README.md').split('\n')[2]).toBe(SITE_SENTENCE);
  });
  it('the title, the description, the manifest and the footer say the short form', () => {
    const home = read('src/routes/+page.svelte');
    expect(home).toContain('<title>{SITE_TITLE}</title>');
    expect(home).toContain('<meta property="og:title" content={SITE_TITLE} />');
    expect(home).toContain('const homeDesc = $derived(`${SITE_REACH}: ${fmtN(data.total)} species');
    const desc = `${SITE_REACH}: 100,000 species, sourced climate for 100,000. Your records, encrypted before sync.`;
    expect(desc.length).toBeLessThan(160);
    expect(JSON.parse(read('static/app/manifest.webmanifest')).description).toBe(SITE_SHORT);
    expect(read('src/routes/+layout.svelte')).toContain('<p class="made">{SITE_SHORT} Every figure names its source');
  });
});
