/**
 * Round 426, the species page's mends after an outside review:
 *
 * A. a quotation's first sentence does not end at "syn.", "syns.", "sect.", "lit." and their kind, and does end at a word
 *    that only looks like one ("a species of climbing fig.", "about 38°S.");
 * B. a pronunciation bracket left with its joining words alone ("Ficus ( or ) is a genus") goes, a genus's quotation as a
 *    species' does, and a bracket that holds prose stays;
 * C. the line "Kew names … The typical spot … is in …" is gone;
 * D. the records outside the range are the count the cold figure's sheet gives, and what the page counts once a spot is said in spots;
 * E. where each ecoregion holds one place of ten or fewer, none is said to hold under a tenth;
 * F. the flowering side shown first is the typical spot's;
 * G. the regions Kew gives as extinct stand in "Where it grows wild", and a page with no native region names them;
 * H. the typical places' span holds the figure shown where rounding alone put it outside, and says a true outside as before;
 * I. no second full stop after an author's own; no "more" with nothing further; the name of a genus of one species is no
 *    link; CalPhotos' plus is not encoded; a space before "marked captive"; thousands commas; singulars; no word of the
 *    rounds' papers on a page; the Questions page's errors in both units.
 *
 * On ba8b8312 (round 425), run there: 16 of the 18 FAILED. The two that passed hold what was right already: a bracket of
 * prose stays, and a figure truly outside the typical places moves neither end.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { render } from 'svelte/server';
import { load } from '../../src/routes/species/[slug]/+page.server';
import { _forgetIndex } from '$lib/server/dossiers';
import Species from '../../src/routes/species/[slug]/+page.svelte';
import Corrections from '../../src/routes/about/corrections/+page.svelte';
import { firstSentences as headOf } from '$lib/ui/ref/sentences';
import { firstSentences, quoteDebris } from '$core/text';
import { outsideCount, outsideOnly, outsideUnused } from '$dossier/range-via';
import { ecoregionWords } from '$lib/ui/ref/ecoregion-words';
import { ecoregionView, type EcoregionTable } from '$dossier/ecoregion-view';
import ecoregions from '$dossier/ecoregions.json';
import { floweringView, oneSideWords, sideWhy } from '$lib/ui/ref/links-words';
import { cardLine, sheetLines, spanOf, zoneWords } from '$core/alike-words';
import { elsewhereLinks } from '$dossier/elsewhere-links';
import { REGIONS_CITED_PAGE } from '$lib/browse/words';
import { reasonShown } from '$lib/corrections';
import { QUESTIONS } from '../../src/routes/about/questions/questions';

type Data = { d: Record<string, any> } & Record<string, any>;
const fixtures = (async (u: string | URL) => {
  const p = new URL(String(u), 'http://x').pathname;
  const f = p === '/s/v3/index.json' ? 'fixtures/dossiers/index.json' : p.startsWith('/s/v3/') ? `fixtures/dossiers${p}` : '';
  return f && existsSync(f) ? new Response(readFileSync(f), { headers: { 'content-type': 'application/json' } }) : new Response('{}', { status: 404 });
}) as typeof fetch;
async function page(slug: string, change: (x: Data) => void = () => {}): Promise<{ html: string; text: string }> {
  _forgetIndex();
  const url = new URL(`http://x/species/${slug}`);
  const data = JSON.parse(JSON.stringify(await load({ params: { slug }, platform: undefined, fetch: fixtures, setHeaders: () => {}, cookies: { get: () => undefined }, request: new Request(url), url, getClientAddress: () => '192.0.2.1', locals: {} } as never))) as Data;
  change(data);
  const html = render(Species as never, { props: { data } as never }).body.replace(/<!--[\s\S]*?-->/g, '');
  return { html, text: html.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ') };
}
const SLOW = 120_000;

describe('r426b A: where a quotation\'s first sentence ends', () => {
  it('not at "syn.", "syns.", "sect.", "lit.", "incl."; at "fig." and "38°S."', () => {
    const whole = (s: string) => expect(headOf(`${s} It is tall.`, 1).head, s).toBe(s);
    whole('Chenopodium baccatum (Syn. Rhagodia baccata), commonly known as berry saltbush, is a shrub.');
    whole('Aloe mitis, syn. Aloe dura, is a succulent.');
    whole('Aloe mitis (syns. Aloe dura and Aloe lenta) is a succulent.');
    whole('Quercus nigra is an oak in the red oak group (Quercus sect. Lobatae), native to the south.');
    whole('Lilium henryi (pinyin: Hubei baihe; lit. "Hubei lily"), or Henry\'s lily, is a lily.');
    whole('It is found in Greece (incl. Crete) and in Albania.');
    whole('Ficus montana is a species of climbing fig.');
    whole('It grows from near the cape to about 38°S.');
    expect(firstSentences('Ficus fraseri is one of several species commonly known as sandpaper figs. It is native to the coast.', 1).text).toMatch(/figs\.$/);
    expect(firstSentences('The leaf is drawn in fig. 3 of that work. It is broad.', 1).text).toBe('The leaf is drawn in fig. 3 of that work.');
  });
});

describe('r426b B: what is left of a pronunciation', () => {
  const said = (t: string) => quoteDebris(t).text;
  it('a bracket of joining words goes, a part of one goes, and the credit says so', () => {
    expect(quoteDebris('Ficus ( or ) is a genus of trees.')).toEqual({ text: 'Ficus is a genus of trees.', removed: ['pronunciation'] });
    expect(said('Agave (also UK: ; Anglo-Hispanic, also US: ) is a genus.')).toBe('Agave is a genus.');
    expect(said('Cumin (; US also; Cuminum cyminum) is a flowering plant.')).toBe('Cumin (Cuminum cyminum) is a flowering plant.');
    expect(said('The saguaro ( sə-(G)WAR-oh, Spanish: [saˈɣwaɾo]; Carnegiea gigantea) is a cactus.')).toBe('The saguaro (Carnegiea gigantea) is a cactus.');
    expect(said('Drosophyllum ( DROSS-oh-FIL-əm, rarely drə-SOF-il-əm) is a genus.')).toBe('Drosophyllum is a genus.');
    expect(said('Physalis (, , , from Ancient Greek: φυσαλλίς) is a genus.')).toBe('Physalis (from Ancient Greek: φυσαλλίς) is a genus.');
  });
  it('a bracket of prose stays, a country\'s name among them', () => {
    for (const t of ['Zea mays, corn (US) or maize (UK), is a grass.', 'Aloe mitis (or soft aloe) is a succulent.', 'Its name ( from the Portuguese word for a jar) is old.', 'It flowers late ( Chambers says seven days) and briefly.']) expect(said(t), t).toBe(t);
  });
});

describe('r426b C, D, G and I: the page as served', () => {
  it('C: no line sets Kew\'s bracket beside the typical spot', async () => {
    const { html } = await page('copiapoa-cinerea', (x) => { x.d.distribution.kew.area = 'N. Chile (Atacama)'; x.d.climate.place = 'Coquimbo, Chile'; });
    expect(html).toContain('id="kew-area"');
    expect(html).not.toContain('id="kew-spot"');
    expect(html).not.toContain('Neither is moved');
  }, SLOW);
  it('D: the evidence gives the records outside the range as the funnel counts them, and the spots as spots', async () => {
    const { text } = await page('copiapoa-cinerea', (x) => { Object.assign(x.d.occurrences, { nOutsideRange: 1352, nVague: 1200, funnel: { read: 2000, living: 13, introduced: 3, notes: 10, gardens: 54, defaults: 1, outside: 1833, inRange: 86 } }); });
    expect(text).toContain('1,833 records lie outside the stated native range, and are not used.');
    expect(text).not.toContain('1,352');
    expect(text).toContain('rest on all 352 spots with a georeferenced record');
    expect(text).toContain('the map shows only the 52 openly licensed');
    expect(text).toContain('1,200 in-range spots are placed only roughly');
    expect(text).toContain('in the densest population, 300 spots (85% of those in range)');
    expect(text).toContain('of the 352 in-range spots; it decides nothing');
    expect(text).toContain('352 in range · 52 open, one counted at each spot');
  }, SLOW);
  it('G: the extinct regions stand in the range list, once, in Kew\'s sense', async () => {
    const { html, text } = await page('copiapoa-cinerea', (x) => { x.d.distribution.extinct = [{ code: 'CLC', name: 'Chile Central' }]; });
    const at = html.indexOf('id="extinct"');
    expect(at).toBeGreaterThan(0);
    expect(at).toBeLessThan(html.indexOf('id="evidence-fold"'));
    expect(text).toContain('Extinct inChile Central, per Kew · WCVP, RBG Kew. No records are tested against this region');
    expect(text.split('per Kew ·').length).toBe(2);
  }, SLOW);
  it('G: a page with no native region names what Kew does give', async () => {
    const none = (x: Data) => { x.d.distribution.native = []; x.d.distribution.boxes = []; x.d.distribution.extinct = [{ code: 'CLC', name: 'Chile Central' }]; x.d.distribution.introduced = [{ code: 'CNY', name: 'Canary Is.' }]; };
    const { text } = await page('copiapoa-cinerea', none);
    expect(text).toContain('WCVP lists no region where it is native. It records it as extinct in Chile Central and introduced elsewhere.');
    expect(text).not.toContain('are named here');
  }, SLOW);
  it('I: one full stop after an author, a space before "marked", a genus of one unlinked, and "credit" where the quotation is whole', async () => {
    const own = await page('copiapoa-cinerea', (x) => { x.d.name.authorship = 'Sol. ex Lindl.'; x.grown = ['1,234 observations', 'marked captive or cultivated on iNaturalist, counted 2026-10-17']; });
    expect(own.text).toContain('Copiapoa cinerea Sol. ex Lindl. Page built');
    expect(own.text).toContain('1,234 observations marked captive or cultivated');
    expect(own.html).toMatch(/class="spcrumb[^"]*"[\s\S]{0,300}href="\/genus\/copiapoa"/);
    const one = await page('copiapoa-cinerea', (x) => { x.genusAt = { n: 1, of: 1 }; x.siblingCount = 0; x.siblings = []; x.d.summary.text = 'Copiapoa cinerea is a species of cactus from northern Chile.'; });
    expect(one.html).not.toContain('href="/genus/copiapoa"');
    expect(one.html).toMatch(/class="pqsrc[^"]*">Wikipedia · <a[^>]*>credit <span/); // and a space before the words a screen reader hears after it
    expect(one.html).not.toContain('Wikipedia · more');
    expect(own.html).toMatch(/class="pqsrc[^"]*">Wikipedia · <a[^>]*>more <span/); // a second sentence follows
  }, SLOW);
});

describe('r426b D: the count and its unit', () => {
  it('records where the funnel is held, with those left out before any was read; else spots', () => {
    expect(outsideCount({ nOutsideRange: 1352, funnel: { outside: 1833 } })).toEqual({ n: 1833, of: 'record' });
    expect(outsideCount({ nOutsideRange: 500, funnel: { outside: 20 }, cut: { held: 1000, inside: 600 } })).toEqual({ n: 420, of: 'record' });
    expect(outsideCount({ nOutsideRange: 3 })).toEqual({ n: 3, of: 'spot' });
    expect(outsideUnused(3, 'spot')).toBe('3 spots lie outside the stated native range, and are not used.');
    expect(outsideOnly({ nOutsideRange: 1, funnel: { outside: 4 } }).text).toContain('all 4 georeferenced records read lie outside it');
    expect(outsideOnly({ nOutsideRange: 4 }).text).toContain('all 4 spots with one lie outside it');
  });
});

describe('r426b E: ecoregions of one place each', () => {
  const v = (by: Array<[number, number]>, outside = 0) => ecoregionWords(ecoregionView({ by, outside, map: 'RESOLVE Ecoregions 2017, CC BY 4.0' }, ecoregions as unknown as EcoregionTable)!);
  it('says none holds more than one of its places, and keeps the tenth where it is true', () => {
    expect(v([[598, 1], [596, 1], [608, 1]]).lead).toBe('Spread across 3 ecoregions. None holds more than one of its places, counted by the 3 places (cells of the climate grid) that hold a wild record.');
    expect(v([[598, 1]], 2).lead).toMatch(/^In 1 ecoregion, which holds one of its places, /);
    expect(v([[598, 3], [596, 1]]).rest).toBe('1 ecoregion holds one of its places.');
    expect(v([[598, 3], [596, 1], [608, 1]]).rest).toBe('2 ecoregions hold one of its places each.');
    expect(v([[598, 31], [596, 1], [608, 1]], 4).rest).toBe('2 ecoregions hold under a tenth of its places each (2 places in all).');
  });
});

describe('r426b F: the flowering side shown first', () => {
  const N = [0, 0, 9, 9, 9, 0, 0, 0, 0, 0, 0, 0], S = [9, 9, 0, 0, 0, 0, 0, 0, 0, 9, 9, 9];
  const view = (lat: number, used: 'north' | 'south') => floweringView({ ids: { gbif: 1 }, flowering: { source: 'gbif', key: 1, keys: [1], months: N.map((n, i) => n + S[i]), north: N, south: S, doi: '10.15468/dl.x', made: '2026-12-08', read: '2026-12-09' }, climate: { status: 'ok', at: { lat, lon: 0 }, hemispheres: { north: 5, south: 9, used } } } as never);
  it('is the typical spot\'s, not the side most climate records are on, and says whose it is', () => {
    const v = view(1.2, 'south');
    expect(v.state === 'read' && v.sides?.first).toBe('north');
    expect(v.state === 'read' && sideWhy(v.sides!)).toBe('Shown first: north of the equator, the typical spot\'s side.');
    const w = view(-1.2, 'north');
    expect(w.state === 'read' && w.sides?.first).toBe('south');
  });
  it('one observation is one', () => {
    const v = floweringView({ ids: { gbif: 1 }, flowering: { source: 'gbif', key: 1, keys: [1], months: [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0], north: [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0], south: Array(12).fill(0), doi: '10.15468/dl.x', made: '2026-12-08', read: '2026-12-09' } } as never);
    expect(v.state === 'read' && oneSideWords(v.sides!)).toBe('The one with a latitude was seen north of the equator.');
  });
});

describe('r426b H: the typical places hold the figure shown', () => {
  // Hydnora africana: the place shown reads 1.555 °C, 34.8 °F, and is the coldest of its typical places, held as 1.6.
  const a = { squares: 4, read: 4, same: 2, lo: 1.6, hi: 2.7, mid: 1.8 } as never, c = 1.555;
  it('on the card and the sheet, in either unit', () => {
    expect(cardLine(a, 'us', c)).toBe('Typical places: 34.8\u00a0to\u00a036.9\u00a0°F');
    expect(sheetLines(a, c, 'us')[0]).toBe('The typical places, this one among them, read from 34.8 to 36.9\u00a0°F.');
    expect(cardLine(a, 'metric', c)).toBe('Typical places: 1.6\u00a0to\u00a02.7\u00a0°C');
    expect(spanOf(a, c)).toEqual({ lo: c, hi: 2.7, most: false });
  });
  it('and a figure truly outside moves no end', () => {
    expect(spanOf(a, 0.9)).toEqual({ lo: 1.6, hi: 2.7, most: false });
    expect(spanOf(a, 3.4)).toEqual({ lo: 1.6, hi: 2.7, most: false });
  });
  it('the zone the place is in is among the zones its places run through', () => {
    const b = { squares: 2, read: 2, lo: 14.1, hi: 15.5, mid: 14.9 } as never; // the place shown reads 15.56, held as 15.5 or 15.6: zone 13a
    expect(zoneWords(b, '13a', 'metric', 15.549)).toContain('The typical places run from 12b to ');
  });
});

describe('r426b I: links and words', () => {
  it('CalPhotos\' plus stands, and one at the value\'s end goes', () => {
    const url = (v: string) => elsewhereLinks({ item: 'Q1', read: 'x', ids: [{ p: 'P12554', v }] } as never)[0].url;
    expect(url('Agave+americana')).toBe('https://calphotos.berkeley.edu/cgi/img_query?where-taxon=Agave+americana');
    expect(url('Aralia+spinosa+')).toMatch(/=Aralia\+spinosa$/);
  });
  it('no word of the rounds\' own papers on the regions\' credit or the Corrections page', () => {
    expect(REGIONS_CITED_PAGE).not.toMatch(/round /);
    expect(reasonShown('a slur for the Khoikhoi, as a heading (finding 67.3)')).toBe('a slur for the Khoikhoi, as a heading');
    expect(reasonShown("never leads a page (the owner's ruling on the reviewer's reply 25)")).toBe('never leads a page');
    expect(reasonShown('a hybrid (Aloe × mitis)')).toBe('a hybrid (Aloe × mitis)');
    const html = render(Corrections as never, { props: {} as never }).body.replace(/<!--[\s\S]*?-->/g, ''), text = html.replace(/<[^>]+>/g, '');
    expect(text).not.toMatch(/finding|reply \d|round \d/i);
    expect(html).toContain('<a href="/changes#round-413">what changed</a>');
  });
  it('the Questions page gives the zone\'s errors in both units', () => {
    const zone = QUESTIONS.find((q) => q.id === 'zone')!.a.join(' ');
    for (const [c, f] of [[4.5, 8.1], [1.8, 3.2], [1.6, 2.9]]) {
      expect(zone).toContain(`${c}\u00a0°C (${f}\u00a0°F)`);
      expect(Math.round(c * 18) / 10).toBeCloseTo(f, 5); // a difference: no 32 added
    }
  });
});
