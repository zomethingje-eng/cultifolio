/**
 * Round 313 (the owner's D54; D57, D58): the level-3 areas' names before the site took Kew's. Since round 313 the two
 * tables of area names (tdwg3.json, src/lib/browse/tdwg-levels.json) hold Kew's checklist's own names
 * (fixtures/kew-area-names.txt). Fifteen of them had been named otherwise, after the scheme's shapes table; files made
 * before the round, and readers' devices, still hold those names. So each former name is read as its area wherever a
 * name is read (the index's origins, the search box, the species search's words, the front page's groups, the
 * builder's two readings of a name), and an old address moves to the area's own. A former name is never shown as an
 * area's name.
 *
 * The rows: the fifteen names the site gave, and two spellings of the scheme's 2001 table that differ from both
 * ("Zaire", "Gambia, The"). The rows stay after every stored file holds Kew's names: for the search, the old
 * addresses, and a device that still holds an older index.
 */
export const FORMER_NAMES: ReadonlyArray<readonly [code: string, name: string]> = [
  ['CKI', 'Cocos (Keeling) I.'],
  ['CPI', 'C. American Pacific Is.'],
  ['CZE', 'Czechoslovakia'],
  ['GAM', 'Gambia,  The'],
  ['GAM', 'Gambia, The'],
  ['KGZ', 'Kirgizistan'],
  ['LEE', 'Leeward Is. AB Ant'],
  ['PAN', 'Panama'],
  ['SUD', 'Sudan'],
  ['SUR', 'Surinam'],
  ['SWZ', 'Swaziland'],
  ['TUE', 'Turkey-in-Europe'],
  ['TUR', 'Turkey'],
  ['YAK', 'Yakutskiya'],
  ['YUG', 'Yugoslavia'],
  ['ZAI', 'Zaïre'],
  ['ZAI', 'Zaire']
];

/**
 * Kew's name now of each area that has a former name (round 313; r313a holds each to tdwg3.json). Written here, not
 * read from tdwg3.json, so the search in the browser (`originNames`) gains a few hundred bytes, not the 18 kB table.
 */
export const AREA_NAME_NOW: Readonly<Record<string, string>> = {
  CKI: 'Cocos (Keeling) Is.',
  CPI: 'Central American Pacific Is.',
  CZE: 'Czechia-Slovakia',
  GAM: 'Gambia',
  KGZ: 'Kirgizstan',
  LEE: 'Leeward Is.',
  PAN: 'Panamá',
  SUD: 'Sudan-South Sudan',
  SUR: 'Suriname',
  SWZ: 'Eswatini',
  TUE: 'Türkiye-in-Europe',
  TUR: 'Türkiye',
  YAK: 'Yakutiya',
  YUG: 'NW. Balkan Pen.',
  ZAI: 'DR Congo'
};

const otherNames = new Map<string, string[]>();
for (const [code, former] of FORMER_NAMES) {
  const all = [AREA_NAME_NOW[code], ...FORMER_NAMES.filter(([c]) => c === code).map(([, n]) => n)];
  for (const n of [former, AREA_NAME_NOW[code]]) otherNames.set(n, all.filter((x) => x !== n));
}
const nowOf = new Map(FORMER_NAMES.map(([code, n]) => [n, AREA_NAME_NOW[code]] as const));
/** An area's name now for a former name ("Turkey" → "Türkiye"); any other name as it is (round 313). */
export const areaNameNow = (name: string): string => nowOf.get(name) ?? name;

/**
 * The names an index's origins stand for, for the species search's words (round 313): each origin, and for one of the
 * fifteen areas its other names, its name now and its former ones. A species native to Türkiye is found by "turkey",
 * as before the round, and one an older index lists under "Turkey" by "türkiye".
 */
export function originNames(origin: readonly string[]): string[] {
  return origin.flatMap((o) => [o, ...(otherNames.get(o) ?? [])]);
}

/**
 * The scheme's 2001 table's name where it differs from Kew's (round 313, (c); D57): ten areas, each in the 2001 table's
 * own spelling. Their region pages say "The scheme's 2001 edition names this area {name}." The other five of the
 * fifteen get no sentence: the 2001 table already writes Kew's name for four (Cocos (Keeling) Is., Central American
 * Pacific Is., Panamá, Suriname), and Leeward Is. is the 2001 table's name too. Held by hand against the table
 * (tblLevel3.txt of github.com/tdwg/wgsrpd, 2nd edition, sha-256 beginning 7eaf281d); no line of that file is in this
 * repository, because the repository states no licence (docs/REVIEW-ROUND-313.md).
 */
export const NAMES_2001: Readonly<Record<string, string>> = {
  CZE: 'Czechoslovakia',
  GAM: 'Gambia, The',
  KGZ: 'Kirgizistan',
  SUD: 'Sudan',
  SWZ: 'Swaziland',
  TUE: 'Turkey-in-Europe',
  TUR: 'Turkey',
  YAK: 'Yakutskiya',
  YUG: 'Yugoslavia',
  ZAI: 'Zaire'
};
