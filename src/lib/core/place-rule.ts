/**
 * Whether a quoted text names a place narrower than a region (round 418, the reviewer's replies 118 and 119; a file of its own since round
 * 429, when Kew's own words for a range came under it too). Read by the e-Flora's reader (`scripts/lists/eflora.ts`), for every page, and by
 * `kew-words.ts`, for a page whose points are rounded. The rule knows the words it allows, not the places it refuses: a capitalised
 * word it does not know counts as a place, so it errs on the careful side and this file names no such place.
 */

/** Names of vegetation and of rock spread over a whole region, taken off before a text's words are read. */
const SPREAD = /\b(?:Sub-?\s?Escarpment (?:Grassland|Savanna)|Albany Thicket|Eastern Fynbos-\s?Renosterveld|Rainshadow Valley Karoo|Indian (?:Ocean )?Coastal Belt|Drakensberg(?: Grassland| Escarpment| Mountains?| Mts\.?)?|(?:Mesic |Dry )?Highveld Grassland|Vredefort Dome Savanna|Fish River [Ss]crub|Dohne [Ss]ourveld|(?:Upper|Lower|Nama|Succulent|Great|Little) Karoo|Table Mountain (?:[Ss]andstones?|[Gg]roup|(?:geological )?[Ss]eries)|Cape (?:[Gg]ranite|[Ss]andstones?|[Ff]loristic|[Pp]rovinces?|[Ss]ourveld|[Ff]olded|[Ff]lats))\b/g;
/** Regions as wide as a province or nearly, countries, continents and seas. */
const WIDE: ReadonlySet<string> = new Set(['Africa', 'African', 'Cape', 'Karoo', 'Karroo', 'Namaqualand', 'Kalahari', 'Drakensberg', 'Natal', 'KwaZulu-Natal', 'KZN', 'Transvaal', 'Transkei', 'Zululand', 'Mpumalanga', 'Limpopo', 'Gauteng', 'State', 'Lesotho', 'Swaziland', 'Eswatini', 'Namibia', 'Namib', 'Botswana', 'Zimbabwe', 'Mozambique', 'Zambia', 'Malawi', 'Tanzania', 'Angola', 'Kenya', 'Madagascar', 'Europe', 'Asia', 'Australia', 'Australian', 'America', 'American', 'Argentina', 'Brazil', 'India', 'Mexico', 'Mediterranean', 'Indian', 'Atlantic', 'Ocean', 'Afro-montane', 'Afromontane', 'Highveld', 'Lowveld', 'Bushveld', 'Escarpment', 'Biome', 'Acocks', "Acocks's", 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December', 'Jan', 'Feb', 'Mar', 'Apr', 'Jun', 'Jul', 'Aug', 'Sep', 'Sept', 'Oct', 'Nov', 'Dec']);
/** A feature written as part of a name: a capitalised word and one of these, "Such River" and "River Such" alike. */
const FEATURE = '(?:Rivers?|Mountains?|Mts?|Berg|Hills?|Valley|Bay|Range|Pass|Poort|Nek|Kop|Kloof|Peaks?|Point|Islands?|Plateau|District|Divisions?|Reserve|Park|Dam|Town|City|Forest|Lake|Vlei|Peninsula|Gorge|Falls|Beach|Estuary|Mouth)';
const NAMED = new RegExp(`\\b[A-Z][A-Za-z'’\\-]+ ${FEATURE}\\b|\\b(?:River|Mount|Lake|Cape|Port|Fort|St\\.?|Mt\\.?) [A-Z][a-z]+`);
/** Words that place a plant with no capital: a farm, a distance or a bearing from anywhere but the sea, a grid square, coordinates, one mountain alone. */
const PLACED = [
  /\bfarms?\b/i,
  /\b\d+(?:[.,]\d+)?\s?(?:km|kms|kilomet\w+|miles?|mi)\b(?!\.?\s+(?:of|from)\s+(?:the\s+)?(?:coast|sea|shore|beach)|\s+inland)/i,
  /\b(?:north|south|east|west)(?:-?(?:east|west))?(?:wards?)? (?:of|from) (?:the )?[A-Z]/i,
  /\b[NSEW]{1,3} (?:of|from) (?:the )?[A-Z]/,
  /\b[1-3]\d[1-3]\d\s?[A-D]{2}\b|\d\s?°\s?\d|\d+\s?°\s?[NSEW]\b|\b\d{1,2}\s\d{1,2}'?\s?[SE]\b/,
  /\bnature reserve\b|\bnational park\b/i,
  /\b(?:single|one|only) (?:mountain|hill|site|locality|farm|valley|kloof|koppie)\b/i,
  /\btype locality\b/i
];
/** Whether a text names a place narrower than a region. `ordinary`: a word known to be no name (the archive writes it without a capital, or it is a plant group's). */
export function namesAPlace(text: string, ordinary: (word: string, starts?: boolean) => boolean): boolean {
  const t = text.replace(SPREAD, ' ');
  if (NAMED.test(t) || PLACED.some((r) => r.test(t))) return true;
  for (const m of t.matchAll(/(?<![A-Za-z])[A-Z][A-Za-z'’\-]+/g)) {
    const w = m[0].replace(/['’\-]+$/, ''), starts = !t.slice(0, m.index).trim() || /[.;:]\s*$/.test(t.slice(0, m.index));
    if (w.length < 3 || WIDE.has(w) || ordinary(w, starts)) continue;
    // "S-facing", "SW-facing", "Fynbos-Renosterveld": each part by itself, the compass's letters being no name.
    const parts = w.split('-');
    if (parts.length > 1 && parts.every((x) => /^[NSEW]{1,3}$/.test(x) || WIDE.has(x) || ordinary(x, starts))) continue;
    return true;
  }
  return false;
}
