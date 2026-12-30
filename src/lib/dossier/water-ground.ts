/**
 * Round 444 (an outside review of 29 December 2026): a plant of open water has the rock of the land around the water drawn as "What it grows
 * on". Which plants: those whose every life form in Kew's words is of water ("hydrosubshrub", "rhizomatous hydrogeophyte"). Kew's words do
 * not tell a floating plant from a rooted one (Lemna is a "hydroannual", as Najas is) and no source the site holds does, so one sentence
 * serves all, and the rock line stays under it.
 *
 * Left out, so nothing is said that may be untrue: a plant Kew gives a life on land or in marsh as well ("hydroannual or helophyte"); one
 * that lives in water held by another plant ("epiphytic hydrophyte"); and Smilax, seven climbers of the land that Kew's file gives a
 * water form. A plant of water Kew files as "helophyte" alone is missed.
 */
const WATER = /^(?:hydro(?:annual|perennial|subshrub|shrub)|(?:rhizomatous |tuberous |bulbous )?hydrogeophyte)$/;
export const isWaterPlant = (lifeform: string | null | undefined, family: string | null | undefined): boolean =>
  !!lifeform && family !== 'Smilacaceae' && lifeform.trim().toLowerCase().split(/,? or /).every((f) => WATER.test(f.trim()));

export const WATER_GROUND = "By Kew's life form this is a plant of water. The map shows the rock of the land around that water, not what the plant grows in.";
/** The rows of "What it grows on", under the sentence where one of them is of mapped rock. */
export const waterGround = (rows: string, lifeform: string | null | undefined, family: string | null | undefined): string =>
  rows.includes('id="ls-rock-') && isWaterPlant(lifeform, family) ? `<p id="ground-water">${WATER_GROUND}</p>${rows}` : rows;

/**
 * The reviewer's reply 144: nor is such a page given a soil temperature. It is read as the temperature at the roots, and these are under water or
 * hang in it. The card is withheld by its id, and the page's list of sources says why.
 */
export const WATER_WITHHELD: Readonly<Record<string, string>> = { 'soil-temperature': 'a plant of water; the temperatures held are of soil on land' };
