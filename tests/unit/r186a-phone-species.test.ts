/**
 * Round 186 (docs/REVIEW-ROUND-186.md; the review hand-off's round 71, the species page on a phone), what the server
 * draws and the build writes:
 *
 * 1. a similar-habitat tile has the figures a search row gives: the card files and the index's lookup carry the entry's
 *    record low, rain a year and season (71.4), and the row's words are made from them;
 * 2. each small chart prints its scale's two ends, the figures its line is drawn on, and "wider scale" is gone (71.12);
 * 3. under the six cards one line says what the site is, linking /about, true of /about's own sentence (rule 5); the
 *    soil's "not read yet" is in the Ground panel, not on a card or the line of sources (71.6, 71.16); each panel is
 *    named by its card and its card has an id to take the focus back on Escape (71.5);
 * 4. a browse tile's "climate not checked" says on hover that a source refused or did not answer, as the old catalogue's
 *    tile did (rule 2; the coordinator's note on 1ed3c7c).
 *
 * On ac7a199: 1 FAILED (a card held no low, rain or yr); 2 FAILED (no printed ends; "wider scale" said on Ceropegia's
 * humidity); 3 FAILED (no site line; "Soil pH and texture: not read yet." on the Ground card and the line of sources); 4 FAILED
 * (no climateTitle; the browse tile said "climate not checked" with no reason).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { render } from 'svelte/server';
import { buildCardFiles } from '$dossier/lookups';
import { indexLookup } from '$lib/server/lookup';
import { tileLines } from '$lib/browse/row-words';
import { climateWord, climateTitle } from '$lib/browse/climate-words';
import YearPanel from '$lib/ui/ref/YearPanel.svelte';
import HabitatLine from '$lib/ui/ref/HabitatLine.svelte';
import type { IndexEntry } from '$dossier/index-entry';

const flat = (h: string) => h.replace(/<!--[\s\S]*?-->/g, '');
const text = (h: string) => flat(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

describe('r186a 1: a similar habitat\'s tile has its figures', () => {
  const near = { key: 'k1', slug: 'aloe-near', name: 'Aloe near', open: 3, climate: 'ok', low: -2.4, rain: 512, yr: 'summer' } as unknown as IndexEntry;
  const bare = { key: 'k2', slug: 'aloe-bare', name: 'Aloe bare', open: 1, climate: 'ok' } as unknown as IndexEntry;
  it('the card files and the index lookup carry the record low, the rain and the season; an entry without them none', async () => {
    const all = Object.assign({}, ...buildCardFiles([near, bare]).values()) as Record<string, Record<string, unknown>>;
    expect(all['#k1']).toMatchObject({ low: -2.4, rain: 512, yr: 'summer' });
    expect(Object.keys(all['#k2'])).not.toContain('low');
    const card = await indexLookup([near, bare]).species('k1' as never);
    expect(card).toMatchObject({ low: -2.4, rain: 512, yr: 'summer' });
    expect(tileLines(card as never, 'metric')).toEqual([expect.stringMatching(/^−2\.4\u00a0°C · record low$/), expect.stringMatching(/^512\u00a0mm of rain a year · /)]); // round 425: a line each, the figure first
    expect(tileLines((await indexLookup([near, bare]).species('k2' as never)) as never, 'metric')).toEqual([]);
  });
});

describe('r186a 2: each small chart prints its scale\'s two ends', () => {
  it('on Ceropegia sahyadrica (four scales widened) the ends are the scale\'s, and "wider scale" is said nowhere', () => {
    const FIX = JSON.parse(readFileSync('tests/unit/fixtures/r165c-climates.json', 'utf8'));
    const c = FIX['ceropegia-sahyadrica'];
    const h = flat(render(YearPanel, { props: { months: c.months, p10: c.p10, p90: c.p90, lat: c.at.lat, floorC: c.minP01, units: 'metric', dossierKey: c.key, name: 'Ceropegia sahyadrica', src: 'CHELSA V2.1' } as never }).body);
    expect(text(h)).not.toContain('wider scale');
    const tiles = h.split('<div class="small1').slice(1);
    expect(tiles.length).toBe(5);
    const D: Record<string, number> = { day: 1, rh: 0, vpd: 2, wind: 1, cloud: 0 };
    for (const t of tiles) {
      const k = /data-k="(\w+)"/.exec(t)![1];
      const lo = Number(/data-lo="([^"]+)"/.exec(t)![1]), hi = Number(/data-hi="([^"]+)"/.exec(t)![1]);
      expect(/class="send hi[^"]*"[^>]*>([^<]*)</.exec(t)![1], k).toBe(hi.toFixed(D[k]));
      expect(/class="send lo[^"]*"[^>]*>([^<]*)</.exec(t)![1], k).toBe(lo.toFixed(D[k]));
    }
  });
});

describe("r186a 4: a browse tile's refused or unasked climate says why on hover", () => {
  it('"climate not checked" and "climate not asked" carry their reasons; the others none', () => {
    expect(climateTitle(climateWord('r', 999))).toBe('habitat climate not checked: a source refused or did not answer');
    expect(climateTitle(climateWord('p', 0))).toMatch(/^habitat climate not asked: GBIF's records were not asked/);
    expect(climateTitle(climateWord('o', 999))).toBeUndefined();
  });
});

describe('r186a 3: under the six cards, the site in one line; the soil in its panel', () => {
  const months = Array.from({ length: 12 }, (_, i) => ({ tmax: 24 + (i % 3), tmin: 8, tmean: 16, precipMm: 30, dli: 40, rh: 60 }));
  const h = flat(render(HabitatLine, { props: { months, units: 'metric', records: 46, cells: 12 } as never }).body);
  it('what the site is: the stance on a first visit (round 358), and /about says it is free and local', () => {
    // Rounds 186 to 357 drew a line under the six on every visit (#site-line); round 358's stance says it once, until "Got it".
    expect(h).not.toContain('id="site-line"');
    const page = readFileSync('src/routes/species/[slug]/+page.svelte', 'utf8');
    expect(page).toContain('Cultifolio shows where a plant grows wild and what the weather does there, with a source for every figure, so you can decide how to grow it. Any growing advice here comes from growers and named sources, never generated.');
    // Rule 5: /about says it is free and that the plants stay on the device unless sync is turned on.
    const about = text(readFileSync('src/routes/about/+page.svelte', 'utf8'));
    expect(about).toContain('It is free.');
    expect(about).toContain('Your plants stay on your device unless you turn on sync');
  });
  it('the soil is said nowhere: not planned (round 252, the owner, 11 December 2026; the Ground panel said "Soil pH and texture: not in the reference yet." from round 186)', () => {
    const panel = /<details class="sixpanel m-ground[\s\S]*?<\/details>/.exec(h)![0];
    expect(text(panel)).toContain('Ground: where this figure comes from'); // the panel is still drawn
    expect(text(h).includes('Soil pH and texture')).toBe(false);
  });
  it('each panel is named by its card, whose control has the id Escape returns the focus to (a link as served, round 214)', () => {
    for (const k of ['cold', 'heat', 'rain', 'light', 'air', 'ground']) {
      expect(h, k).toMatch(new RegExp(`<details[^>]*id="six-${k}"[^>]*aria-labelledby="six-btn-${k}"`));
      // As served, before the page starts, the card's name is a link to its panel (round 214); the button once started.
      expect(h, k).toMatch(new RegExp(`<a class="open[^"]*" id="six-btn-${k}" href="#six-${k}"`));
    }
  });
});
