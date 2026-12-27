/**
 * Round 277 (UX-4's round 112): the words for a page's ecoregions (`$dossier/ecoregion-view`). The verb is "fall in":
 * the line says where the wild records are, and nothing about the plant (never "prefers", "needs", "is adapted to" or
 * "typical of"). The unit is said: places, the cells of the climate grid that hold a wild record, each once.
 */
import { ECO_FLOOR, type EcoregionView } from '$dossier/ecoregion-view';
import { esc, termLink } from './server-markup';

const fig = (n: number) => n.toLocaleString('en-GB');
const and = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}` : (xs[0] ?? ''));
const ecoregions = (n: number) => `${fig(n)} ecoregion${n === 1 ? '' : 's'}`;
const places = (n: number) => `${fig(n)} place${n === 1 ? '' : 's'}`;

/** The fact list's row: the ecoregion holding the most places, then how many others; or how widely they spread. */
export function ecoregionRow(v: EcoregionView): string {
  if (!v.count) return `none of its ${places(v.places)} falls in one of the map's ecoregions`;
  if (!v.named.length) return `spread across ${ecoregions(v.count)}`;
  return `${v.named[0].name}${v.count > 1 ? ` and ${fig(v.count - 1)} more` : ''}`;
}

export interface EcoregionWords {
  /** The first sentence: how many, the unit, and up to three named with their places; with no stop where "more" follows. */
  lead: string;
  /** "and N more", where there are more, which ends the first sentence; `rest` is what it opens, a sentence of its own. */
  more: string | null;
  rest: string | null;
  /** Places outside every ecoregion, said where there are any. */
  outside: string | null;
  /** Places on the map's Rock and Ice, said apart where they reach the floor, in lower case: it is no ecoregion. */
  ice?: string;
  biome: string | null;
  source: string;
}

export function ecoregionWords(v: EcoregionView, shown = 3): EcoregionWords {
  const unit = `counted by the ${places(v.places)} (cells of the climate grid) that hold a wild record`;
  const outside = v.outside ? `${places(v.outside)} ${v.outside === 1 ? 'falls' : 'fall'} outside the map's ecoregions.` : null;
  const source = `RESOLVE Ecoregions 2017, CC BY 4.0; read ${v.read}.`;
  const ice = v.ice ? { ice: `${places(v.ice)} ${v.ice === 1 ? 'lies' : 'lie'} on rock and ice, which the map gives no ecoregion.` } : {};
  const biome = !v.biomes.length ? null : v.biomes.length === 1 && !v.biomesUnder ? `Biome: ${v.biomes[0].name}.` : `Biomes: ${v.biomes.map((b) => `${b.name} (${fig(b.n)})`).join(', ')}${v.biomesUnder ? `, and ${fig(v.biomesUnder)} more` : ''}.`;
  if (!v.count) return { lead: `None of its wild records falls in one of the map's ecoregions, ${unit}.`, more: null, rest: null, outside: null, ...ice, biome: null, source };
  // Round 426: at ten places or fewer one place is a tenth of them, so an ecoregion not named there is one that holds a single place.
  const single = 1 / v.places >= ECO_FLOOR.share && v.under.places === v.under.count;
  if (!v.named.length && single && v.count > 1) return { lead: `Spread across ${ecoregions(v.count)}, with no more than one of its ${places(v.places)} in any. A place is a cell of the climate grid that holds a wild record.`, more: null, rest: null, outside, ...ice, biome, source };
  if (!v.named.length) return { lead: `${v.count === 1 ? `In ${ecoregions(1)}, which holds ${v.under.places === 1 ? 'one' : fig(v.under.places)}` : `Spread across ${ecoregions(v.count)}. None holds a tenth`} of its places, ${unit}.`, more: null, rest: null, outside, ...ice, biome, source };
  const first = v.named.slice(0, shown), later = v.named.slice(shown);
  const others = v.count - first.length;
  const lead = `Its wild records fall in ${ecoregions(v.count)}, ${unit}: ${(others ? first.map((e) => `${e.name} (${fig(e.n)})`).join(', ') : and(first.map((e) => `${e.name} (${fig(e.n)})`)))}${others ? ',' : '.'}`;
  if (!others) return { lead, more: null, rest: null, outside, ...ice, biome, source };
  const under = v.under.count ? `${later.length ? 'the other ' : ''}${ecoregions(v.under.count)} ${v.under.count === 1 ? 'holds' : 'hold'} ${single ? `one of its places${v.under.count === 1 ? '' : ' each'}` : `under a tenth of its places each (${places(v.under.places)} in all)`}` : '';
  const rest = `${later.length ? and(later.map((e) => `${e.name} (${fig(e.n)})`)) : ''}${later.length && under ? '; ' : ''}${under}.`;
  return { lead, more: `and ${fig(others)} more`, rest: rest.charAt(0).toUpperCase() + rest.slice(1), outside, ...ice, biome, source };
}

/**
 * The line as markup, drawn by the page's server (`server-markup.ts`): the lead, "and N more" as a fold that opens the
 * rest in place (a plain details, no script), the places outside, those on rock and ice, the biome or biomes, and the map's line.
 * The lead is a div, not a p: a details may not stand in a p, and a parser closes the p before it (the reviewer, 15 December).
 * The wrapper the page links (#ecoregions) is drawn here too, so the page's script carries none of it.
 */
export function ecoregionHtml(w: EcoregionWords, against: string | null = null): string {
  const more = w.more ? ` <details class="ecomore"><summary>${esc(w.more)}.</summary><span class="ecorest"> ${esc(w.rest ?? '')}</span></details>` : '';
  const biome = w.biome ? ` ${termLink('term-biome', w.biome.split(':')[0])}:${esc(w.biome.slice(w.biome.indexOf(':') + 1))}` : '';
  return `<div class="eco" id="ecoregions"><div class="ecolead">${esc(w.lead)}${more}${w.outside ? ` ${esc(w.outside)}` : ''}${w.ice ? ` ${esc(w.ice)}` : ''}${biome}${against ? ` <span id="eco-desert">${esc(against)}</span>` : ''}</div><p class="ecosrc">${termLink('term-ecoregion', 'Ecoregions')}: ${esc(w.source)}</p></div>`;
}

/**
 * Round 395: where the map's leading biome is the Mediterranean one and the climate read for the page is a desert's, the
 * page says that the two disagree, since "Mediterranean" beside 60 mm of rain reads as a mistake. The map draws the fog
 * desert of Chile's coast and Baja California's west as part of the scrub beside them. The rule: that biome first, a
 * year's rain under `DESERT_RAIN_MM`, and a desert class (BW) by the page's own months. 91 pages on 24 December 2026.
 */
export const MEDITERRANEAN = 'Mediterranean Forests, Woodlands & Scrub';
export const DESERT_RAIN_MM = 120;
export function mapAndClimate(v: EcoregionView, c: { rainMm: number; koppen?: string | null }): string | null {
  if (v.biomes[0]?.name !== MEDITERRANEAN || c.rainMm >= DESERT_RAIN_MM || !c.koppen?.startsWith('BW')) return null;
  return 'The map draws these places as Mediterranean. The climate read here is a desert\'s.';
}

/** The fact list's row as markup, drawn by the page's server: "Ecoregion", and the row's words linking the line. */
export const ecoregionRowHtml = (row: string): string => `<div id="eco-row"><dt>Ecoregion</dt><dd><a class="hit" href="#ecoregions">${esc(row)}</a></dd></div>`;
