/**
 * Round seventy-four, decision 1 (the owner's): "Places" becomes "My spaces", to pair with "My plants". Every word a
 * grower reads that called one of their greenhouses, benches or windowsills "a place" now says "space": the tab, the
 * menu, the titles, the forms, Today, the frost watch, the import, the backup, the labels and the about pages. What is
 * kept: the addresses (`/places`, `/places/<id>`, the old `/benches` redirect), the stored data's names (`locationId`,
 * the kind `location`, the log's record types), and every "place" that is not a grower's space, each allowed below by
 * name: a geographic place, Kew's "unplaced", a vault's place in the sync ceilings, an order ("a change has no place in
 * it") and the idioms ("in place of").
 *
 * The guard reads the words of every page and module in src (`helpers/visible-text.ts`: markup, attributes and every
 * string, never a comment or an identifier). On r74base four of the five failed: 189 pieces said "place" for a space,
 * the tab's "Places", "New place", "Move to a place" and "Give it a place" among them; the bare words, alone in their
 * strings, were 14 more (the backup's counts, the held-record words, the waiting record's noun among them); the allowed geographic "a place on Earth" was not there; and the layout had no "My spaces". The
 * fifth, the stored names and the fold, is a guard and passes on both.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { piecesOf } from './helpers/visible-text';

const WORD = /\b(places?|place's|unplaced)\b/gi;

/** A piece with no space in it that is an address, a selector, an id or a kebab-case key: not a word a grower reads. */
const codeLike = (t: string) => !/\s/.test(t) && (/^[/#.[]|[=?]/.test(t) || /^[a-z0-9]+(-[a-z0-9]*)+$/.test(t));

/**
 * A bare "place" or "places", alone in its string, is a key in the code (an import field, a draft's form, a sort order,
 * a sync fault's kind, the season card's source): allowed only where it is now, by count, so a new one is looked at.
 */
const BARE: Record<string, number> = {
  'src/lib/import/csv.ts': 2, // the import's field key `place` and its header alias "place" (the label says "Space")
  'src/lib/ui/ref/ecoregion-words.ts': 1, // round 277: `place${n === 1 ? '' : 's'}`, the climate's unit counted
  'src/lib/dossier/ground.ts': 4, // round 301: the default word for a page's unit, `places = 'places'`, in the map lines' wording (301b: soilLine's too)
  'src/lib/import/rows.ts': 2, // the field key, read for the import key (hashed into importKey: unchanged)
  'src/lib/ui/grow/keep-draft.ts': 1, // the draft's form name, kept in the tab's storage
  'src/lib/ui/grow/ExampleAddLine.svelte': 1, // the same form name, as a prop's type
  'src/routes/species/[slug]/+page.svelte': 2, // the same value, set, and read under the chart (round 106: the year strip's hemisphere line moved here)
  'src/routes/places/+page.svelte': 2, // takeDraft('place') and ExampleAddLine what="place"
  'src/routes/plants/+page.svelte': 5, // the sort order `place` and the address's `place=` parameter (round 121: the space select gave way to the chips)
  'src/routes/plants/[acc]/+page.svelte': 3, // the first steps' row key and the idcard's class
  'src/lib/server/sync.ts': 5, // the sync fault kind `place`, counted per day (FAULTS)
  'src/lib/dossier/build.ts': 1, // round eighty-four (G, A6f): the climate's reason, "4 in-range records at 2 places", geographic
  'src/lib/ui/front/sentence.ts': 2, // round 360: a sentence part's kind, where the wild records are
  'src/routes/about/formats/+page.svelte': 1, // round eighty-four (A): the vault ceilings' section anchor, id="places"
  'src/lib/browse/suggest.ts': 1, // round 366: a row's field `place`, named in a type (a sentence's row)
  'src/lib/ui/TownSearch.svelte': 1, // round 107: the town search's route, /api/place
  'src/routes/api/place/+server.ts': 2 // round 107: its cache key's name and its request window's
};

/**
 * Every other "place" a page or module says, by the words around it. Each must still be found somewhere (a stale entry
 * fails), and each is not a grower's space.
 */
const ALLOWED: Array<[string, RegExp]> = [
  // geographic: where a species grows, a weather cell, the forecast's point, a map's subject
  ['geographic', /a (year|month) no place has/],
  ['geographic', /in the same place/],
  ['geographic', /a? ?places? narrower than a province/], // round 427: what Kew's words for a range leave out on a page with rounded points
  ['geographic', /climate\.place/], // round eighty-five: the dossier's field for the typical cell's province and country
  ['geographic', /the coordinates are not a place on Earth/],
  ['geographic', /No weather alerts are read for this place/],
  ['geographic', /so a place it does not cover/],
  ['geographic', /[Aa] (figure|fact) about a place/],
  ['geographic', /including any place you name/], // round 436: what a grower types into a report
  // round 358: the sheet under each figure and the bar over the six: the places a species' records stand in
  ['geographic', /those kept, the places read|describe the place, not a tested limit|The place whose coldest month|of the places the weather model|years of nights at one place|The next steps are the places|It describes a place/],
  // round 382: the most recorded species, read from one in forty of GBIF's records: where the records stand
  ['geographic', /GBIF's own record number and not by place|the middle of the recorded places read|not of every place the plant grows/],
  // round 107: a town typed for the frost watch's site, found in OpenStreetMap
  ['geographic', /[Aa] town or (a )?place|The place search|No place found|Places from OpenStreetMap|up to five places|The place you choose|The places it offers|A place you choose as your location|places\. Choose yours|a place name of 2/],
  // round eighty-four's /about/how (A, rewritten for a grower): where a record or a weather cell is
  ['geographic', /records it has no place for|names a place but states no accuracy|a restricted record's place|Each place is counted once|at how many places|at one place in the range|the same place well enough|a plant with a place|Family and places are matched/],
  ['geographic', /facts about places/],
  ['geographic', /or of places where it no longer grows/], // round 427: a plant extinct in the wild (the reviewer's words)
  ['geographic', /A place typed under/], // round 417: the privacy page on the box that finds a region
  // Round 414 (the reviewer's reply 110): where a species' records stand, beside the weather stations
  ['geographic', /not known for these places|stands among (these|their) places|half or more of their places|Pages whose places lie there|at a page's own places|falls at those places|no gauge among its places/],
  ['geographic', /a word of a place|the places it grows/],
  ['geographic', /choose a place nearby|can differ from place to place/], // round 451: the reviewer's words, of a town and of a region
  ['geographic', /among a place's maps|Commons files as a place/],
  // Round 277 (UX-4's 112): the ecoregions' unit, a cell of the climate grid holding a wild record
  ['geographic', /a tenth of its places|a tenth of the page's places|The unit is the place|the page's places|places it holds|with the places|counted by place|a tenth of the places|holding the most places|counts the places its wild records|prefers or needs a place/],
  // Round 426: the same unit where each ecoregion holds a single one.
  ['geographic', /one of its places|^ of its places, /],
  ['geographic', /A place is a cell of the climate grid/], // round 426: the ecoregions' unit, said
  // Round 301 (DATA-1's track C): the maps under a page's places, a cell of the climate grid holding a wild record
  ['geographic', /places' cells held only rounded records|not a measurement at these places|[Mm]apped rock under its places/],
  // Round 297 (for round 301's cards): why a page is not asked, said of the same unit, the page's places
  ['geographic', /its places could not be read again|every record at its places has rounded/],
  // Round 301b (the reviewer's replies 16 and 26): a page's recorded places, where a map is read; never a grower's space.
  ['geographic', /no places to read a map at|not at recorded places|none of its places lies on a mapped unit|no map read covers its places|places inside the map’s cover|more of its places lies? outside the cover|its places lie outside the map’s cover/],
  // Rounds 324 to 326: the three cards' own words, a page's recorded places where a map is read; never a grower's space.
  ['geographic', /fewer than three of its places lie on a mapped unit|fewer than three of its places have a value on the map|a page's places inside the map's cover|a page's places in the lower 48 states|not a measurement at those places/],
  // Rounds 323 to 326 and 343 on /changes (the reviewer's replies 55 and 56): the cards' words for a page's recorded places.
  ['geographic', /counts the places it could not read|counting the places whose records are rounded or withheld|follows the places on no mapped unit|tell a place the map leaves out|median across its places|wild places in (?:the lower 48 states|Europe)|how many of its places lie inside the map|of its places lie on a mapped unit/],
  // Reply 34: the EGDI list's disclosure, a place where a wild record stands, read against the map
  ['geographic', /Each place is read against the map itself|a place in a listed region can lie in a gap of the map|a place in another region can lie on a mapped unit/],
  // Round 360 (the front page's first visit): where a species grows, a search by where one comes from, and one row of
  // "More than climate", "Place". The door's line is the approved words for wherever a visitor keeps a plant, before any
  // space is filed; the app's own word stays "space".
  ['geographic', /climate of those places|climate at those places|at one typical place|Find plants by (?:the )?place|botanical name, genus or place|median of the places' monthly highs/],
  ['front', /beside the place you keep it|^\s*Place\s*$/],
  // Round 366 (a sentence in the search box that names a country or a region): where a species is native, never a space.
  ['geographic', /Browse plants by place|Every place this names, on a page|[Aa] sentence that names a place (?:lists|opens) places|to browse by place|only before a place spelt as/],
  ['geographic', /^\s*Places\s*$/], // the heading over those rows, in the box and on the results page
  // round eighty-four removed the species page's "cannot place a climate cell" (A7: a grower's words)
  // Kew's word for a name it does not place under an accepted species, and a verb
  ['Kew', /\bunplaced\b/i],
  // Round 114 (SPECIES 18 d): "Habitat in brief"'s fixed sentences, the verb, of the habitat and of Kew's climate phrase.
  ['brief', /That places its habitat in|Kew places it in/],
  ['Kew', /; Kew places ?$|\bKew places $/], // round 439: an older genus typed in the search, and the range check's words
  ['geographic', /This place lies outside Kew's words for the range/], // round 439: the place the cold is read
  ['Kew', /Kew's file places under|where neither places it|Kew's checklist does not place|Kew's file places only in|Kew places in another plant/], // round eighty-six (S4): the Kew rule's words
  // the sync ceilings: a vault's place among the day's new vaults and among the vaults in all
  ['vault', /vault('s)? place|its place (was|is) (given back|kept)|takes? (a|its) place|day's (new-vault )?places|places in all|gives (its )?places? back|gives the place back|the place is given back|for the places new vaults|new-vault places|keeps no place|no place recorded|no place is free|keeps its place|that place is checked|count of places|loses no place|a place given back|a place left unused|whose place was given back|its place was not|after its place was|its place could not|a reclaimed vault's place|does not reclaim places/],
  // Rounds 372 and 373: the one place of the habitat a page reads its cold figures at, and keeps while it fits; and the others as typical.
  ['geographic', /keeps the place its cold figures are read at, while that place still fits|says why that place, since when|the middle of all the places|The page keeps this place while it still fits|how many other places are as typical|Those places can have coldest nights|whose place was chosen before the rule|^other place is$|^other places are$/],
  // Round 374: the other places as typical, and what they read.
  ['geographic', /[Tt]ypical places?\b|places? as typical|place is as typical|[Tt]he place shown|run of hardiness zones across those places|stays the shown place|now use the place nearest the middle|at the places' own height/],
  // an order: a change's place in the arrival order, a name's place among names
  // Round 395: the heat and rain sheets' two figures, and the map's biome against the climate read: the recorded places.
  ['geographic', / at one place\.|this is one place in it|the middle of the places' own yearly totals|The map draws these places as Mediterranean/],
  // Round 419: the wild places a page holds records from.
  ['geographic', /Two letters can mean more than one place|few wild places|--fill few-places:|few-places\.tsv|records all fall in three places or fewer|split one place in two|five such places|plant with four places or more is shown/],
  ['order', /ha(s|ve) no place in it|has a place, which came first|the plant's place among the plants|the matching name's place among|a marked stamp's place|places its own repair/],
  // a stored field's name, Kew's place_of_publication as the dossier keeps it (round eighty-seven, stage 2: elsewhere.published)
  ['field', /\{ place, volPage\?/],
  // Round 399: a town's name as the backup's device.json keeps it, a key on the formats page.
  ['field', /\{ lat, lon, name\?, place\? \}/],
  // the idioms, and the place a photograph is shown in
  ['idiom', /\bin (its )?place\b/],
  ['idiom', /as long as it was, at the same place/],
  ['idiom', /the place (needs|can use)/]
];

function files(dir: string): string[] {
  return (readdirSync(dir, { recursive: true }) as string[]).map((f) => join(dir, f).replaceAll('\\', '/')).filter((f) => /\.(svelte|ts)$/.test(f) && !f.endsWith('.d.ts')).sort();
}

describe('round seventy-four: a grower\'s greenhouse, bench or windowsill is a "space", never a "place"', () => {
  const found: string[] = [];
  const bare: Record<string, number> = {};
  const used = new Set<RegExp>();
  for (const f of files('src')) {
    for (const p of piecesOf(f, readFileSync(f, 'utf8'))) {
      const t = p.text.replace(/\s+/g, ' ');
      if (!WORD.test(t)) continue;
      WORD.lastIndex = 0;
      if (codeLike(t.trim())) continue;
      if (/^(place|places)$/.test(t.trim())) { bare[f] = (bare[f] ?? 0) + 1; continue; }
      const covered: Array<[number, number]> = [];
      for (const [, re] of ALLOWED) for (const m of t.matchAll(new RegExp(re.source, re.flags + 'g'))) { covered.push([m.index!, m.index! + m[0].length]); used.add(re); }
      for (const m of t.matchAll(WORD)) {
        const at = m.index!;
        if (!covered.some(([a, b]) => at >= a && at < b)) found.push(`${f}:${p.line}: …${t.slice(Math.max(0, at - 50), at + 50)}…`);
      }
    }
  }

  it('no page or module says "place" or "Places" for a grower\'s space', () => {
    expect(found).toEqual([]);
  });
  it('a bare "place" key is only where it was, in the code', () => {
    expect(bare).toEqual(BARE);
  });
  it('every allowed use is still there, so the list says what the pages say', () => {
    expect(ALLOWED.filter(([, re]) => !used.has(re)).map(([k, re]) => `${k}: ${re.source}`)).toEqual([]);
  });
  it('the menu, the bar\'s trail and the page say "Spaces" (round 121, MYPLANTS 29 decision 1; "My spaces" before), at the same addresses', () => {
    const layout = readFileSync('src/routes/+layout.svelte', 'utf8');
    // The menu and the top bar's trail (its section's name). Round eighty-seven (DESIGN-87, the owner's look): the tab bar and
    // the top bar hold Reference, My plants, Today and About (and More, the menu); My spaces is in the menu, so two, not three.
    // Round 105: a list page has no crumb (the first hand-off's round 3), so the section names it read are gone: the menu's one.
    // Round 450: the menu's list is its own file.
    const menu = readFileSync('src/lib/ui/menu.ts', 'utf8');
    expect(menu.match(/\{ href: '\/places', label: 'Spaces'/g)).toHaveLength(1);
    expect(menu).not.toMatch(/label: 'Places'/);
    expect(layout).not.toMatch(/label: 'Places'/);
    const list = readFileSync('src/routes/places/+page.svelte', 'utf8');
    expect(list).toContain('<title>Spaces · Cultifolio</title>');
    expect(list).toContain('<PageHead compact title="Spaces"');
    // the addresses printed labels and bookmarks point at are kept, the old /benches with them
    expect(readFileSync('src/hooks.server.ts', 'utf8')).toMatch(/benches/);
    expect(readdirSync('src/routes/places')).toContain('[id]');
  });
  // Round ninety-nine: the database at 5 (the collection encrypted on the device; docs/REVIEW-ROUND-99.md, D10), its stores and
  // names as before.
  it('the stored names and the fold are unchanged: locationId, the kind `location`, FOLD_RULES 8, the database at 5', async () => {
    const types = readFileSync('src/lib/db/types.ts', 'utf8');
    expect(types).toMatch(/locationId\??: string/);
    const { FOLD_RULES } = await import('../../src/lib/core/log');
    expect(FOLD_RULES).toBe(8);
    expect(readFileSync('src/lib/db/vault.ts', 'utf8')).toMatch(/^const DB_V = 5;$/m);
  });
});
