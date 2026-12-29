/**
 * Kew's own words for a range, on a page whose points are rounded (round 427; the reviewer's reply 131, 3). Kew's `geographic_area` is a
 * list of regions ("China (S. Yunnan)"), and now and then it names a hill, a town or a small island, which is finer than the 10 km the
 * page's points are rounded to and gives back what the rounding left out. On such a page a bracket that names a place narrower than a province
 * is quoted as "(…)", and a place so narrow outside the brackets is left out the same way. On every other page the words are whole.
 *
 * The test is round 418's (`namesAPlace`), which refuses each capitalised word it does not know. Before it reads them, the names this file
 * knows to be wide are taken off, as that rule takes off its vegetation's names: TDWG's regions and the countries; the states and provinces
 * of the page's own regions, by which the page names its typical spot too; Kew's words for wider parts of the world; and islands of 1,000 km²
 * or more. Kew writes one language and few spellings, so the rest is a place narrower than that, or a word misspelt: a word one letter
 * from the name of one of the page's own regions is read as that.
 *
 * `asServed` (`cites-points.ts`) calls it, so the page, its data, the API and the export all give the same words. The stored dossier keeps Kew's.
 */
import { oneEdit, regionWords, unitName } from './region-names';
import { readerCountry } from './place-words';
import { namesAPlace } from './place-rule';
import levels from '../browse/tdwg-levels.json';

/** What stands where a place is left out. */
export const LEFT_OUT = '(…)';

/** Kew's words for a part of the world wider than a region, and mountain systems that run through several provinces or countries. */
const WIDE_WORDS = `Trop, Subtrop, Temp, Tropics, Subtropics, Tropical, Medit, Mediterranean, Old World, New World, Northern Hemisphere, Southern Hemisphere, Subarctic, Arctic, Circumpolar, Subalpine, Boreal,
Europe, Asia, Africa, America, North America, South America, South Trop America, Latin America, Macaronesia, Malesia, Papuasia, Malaya, Melanesia, Micronesia, Polynesia, Australasia, Eurasia, Pacific, Pacific Is, Atlantic, Indian Ocean,
Indian Subcontinent, Ind China, Caribbean, Antilles, Greater Antilles, Lesser Antilles, Venezuelan Antilles, West Indies, Guianas, Mascarenes, Hispaniola, Borneo, New Guinea, Aegean Is, Ionian Is, Kikladhes, Sahara, Sahel,
Pen Malaysia, Pen Thailand, Pen Malesia, Balkan Pen, Iberian Pen, Arabian Pen, Himalaya, Himalayas, Caucasus, Transcaucasus, Alps, Carpathians, Pyrenees, Appennini, Appalachian Mts, Rocky Mts, Andes, Anti Lebanon,
Antilebanon, Zagros Mts, Alborz Mts, Atlas Mts, High Atlas Mts, Haut Atlas, Anti Atlas Mts, Middle Atlas Mts, Taurus, Anti Taurus, Taurus Mts, Rodopi, Cord Cantabrica, Kopet Da, Ghats, Satpura Range, Uralskiy Chrebet,
Pamir, Pamir Mts, Ural, Tian Shan, Cape York Pen, Gibson Desert, Mojave Desert, Sierra Nevada@CAL, Klamath Mts@CAL ORE, Edwards Plateau@TEX, Little Karoo, Great Karoo, Tanqua Karoo, Chaco, Drakensberg, Russian Far East, European Russia, East European Russia, Baltic Is, Channel Is,
Kalimantan, Scotland, Wales, England, Bismarck Arch, Louisiade Arch, Nansei shoto, Ogasawara shoto, Izu shoto, Visayan Is, Hawaiian Is, New Zealand North I, New Zealand South I, Cape Prov, Northern Prov, North West Prov, Magellan Reg,
Trinidad, Komandor Is, Easter I, New Zeland South I, New Zeland North I, Juan Fernandes Is, Chatman Is, Cape Proc, Carribean, Carribbean, Phillipines, Phillippines,
Darjiling, Arunachal Pradesh, Assam, Bosnia, Hercegovina, Herzegovina, Turkey, Congo, Kashmir, Formosa, Trinidad Tobago, St Helena, Virgin Is, Netherlands Antilles, Cape Verde, Bismarck, Santa Cruz Is`;
/** Provinces and states as Kew's words spell or abbreviate them, where the tables do not; after "@" the regions a name of several places is read in. */
const KEW_SPELLINGS = `Baja California Norte, Mexico DF, Brasilia DF, Huila, Pinang, Penang I, Morona Santiago, La Araucania, OHiggins, Santa Fe, Orissa, Odisha, Luristan, Loristan, Lorestan, Kikladhes, Sterea Ellas,
Sterea Ellada, Peloponnisos, Attiki, Extremadura, Estremadura, Kabardah, Icel, Gamo Gofa, Gamu Gofa, Shoa, Shewa, Harerge, Tigray, Sidamo, Ogaden, Bakhtiari, Barotseland, Jejudo, Gruziya, Crna Gora, Kedah, Inner Mongolia,
Suchuan, Congqing, Hualian, Pingdong, Taidong, Johore, Johir, Jeollanam do, Gyeongsangbuk do, Liguria, Istra, Halkidiki, Urfa, Ardabil, Antananarivo, Antsiranana, Toamasina, Toliara, Mahajunga, Fianarantsoa,
Is Loyaute, Las Villas@CUB, Marlborough@NZS, Nelson@NZS, Karamoja@UGA, Cook@QLD, North Kennedy@QLD, Slopes@NSW`;
/** Islands and groups of 1,000 km² or more that are no region of TDWG's. */
const LARGE_ISLANDS = `Honshu, Kyushu, Shikoku, Hokkaido, Okinawa jima, Okinawa, Luzon, Mindanao, Palawan, Leyte, Samar, Negros@PHI, Panay, Mindoro, Cebu, Bohol, Masbate, Hawaii, Maui, Oahu, Kauai, Tenerife, Gran Canaria, Fuerteventura,
Mallorca, Euboea, Lesbos, Rodos, New Britain, New Ireland, Bougainville, Manus, Manus I, Manus Is, Viti Levu, Vanua Levu, Timor, Flores@LSI, Sumbawa, Sumba, Lombok, Bali@LSI JAW, Buru, Seram, Halmahera, Morotai, Bangka, Nias, Siberut, Siberut I, Kep Mentawai,
Biak I, Yapen Is, Waigeo, Kep Waigeo, Misool I, Kep Aru, Raja Ampat Is, Tanimbar Is, Madura@JAW LSI, Zanzibar, Unguja, Stewart I, Chiloe, I de la Juventud, Great Inagua, Abaco, Guadalcanal, Malaita, Malakula, Espiritu Santo, Tahiti, Upolu, Ngazidja, Njazidja,
Grand Bahama, Inagua, Dinagat, Bacan, Batjan, Kep Banggai, Kep Talaud, Lingga Is, Lingga Arch, Sulu Arch, I Margarita, Melville I, Frasers I, Vancouver I, Isabela@GAL PHI, Hainan`;

/** "d'Such" is two words, so that the name keeps its capital. */
const parted = (s: string): string => s.replace(/(?<![\p{L}])([dl])['’]/giu, '$1 ');
const keyOf = (s: string): string => regionWords(parted(s)).join(' ');
const listed = (s: string): Array<[string, string[]]> => s.split(',').map((x) => x.trim().split('@')).map(([name, at]) => [keyOf(name), at ? at.split(' ') : []]);

/** TDWG's regions whose divisions in the table are districts, communes or parishes of a few hundred km²: there a division's name is no province's. */
const SMALL_DIVISIONS = new Set(`MDV CGS NRU SEL TOK TUV BER SEY MRS CPI TUA COO GIL TUB SWC CRL TCI WAL LEE TON WIN MRN ROD CAY SCZ LIN STH FOR SCI MAU SAM MRQ ARU VNA CVI NCB BAH MDR AZO SIC EAI
TRT NLA COM FIJ CTM VAN RHO AND GGI YUG FAL SOL JAM`.split(/\s+/));

/** Provinces that are one small island, or a few. */
const SMALL_PROVINCES = new Set(['batanes', 'biliran', 'camiguin', 'guimaras', 'siquijor', 'three kings is']);
/** What is left once the wide names are off, and says a place all the same: a county or a town of a province's name, one mountain, a bearing. */
const STILL_A_PLACE = /\b(?:Distr|Co|Xian|[Cc]ity|Mun|[Rr]iver|near|Mt)\b|\b[NSEWC]{1,3}\.?\s+(?:of|from)\b/;

type Known = { anywhere: Set<string>; typed: string[]; by: Map<string, readonly string[]>; codes: Map<string, readonly string[]>; longest: number };
let made: Known | null = null;
/** The names, read once from the site's table of regions: known on every page, or on the pages native to one of its regions. */
function known(): Known {
  if (made) return made;
  const l1 = levels.l1 as Array<[string, string]>, l2 = levels.l2 as Array<[string, string, string]>, l3 = levels.l3 as Array<[string, string, string]>;
  const anywhere = new Set([...l1, ...l2, ...l3].map((x) => keyOf(x[1])));
  for (const c of Object.values(levels.countries as Record<string, { name: string }>)) anywhere.add(keyOf(c.name));
  const by = new Map<string, readonly string[]>();
  for (const [x, at] of [WIDE_WORDS, KEW_SPELLINGS, LARGE_ISLANDS].flatMap(listed)) if (at.length) by.set(x, at); else anywhere.add(x);
  // A word of these misspelt by one letter is still it, where it is long enough to be no other name.
  const typed = [...new Set([...anywhere].flatMap((x) => x.split(' ')).filter((w) => w.length > 6))];
  // A state or province is read as one on a page native to its botanical country or its neighbours in the same one ("China", "Brazil"), and
  // one of TDWG's own on a page of the same continent, Asia being one: Kew's list of regions and its words do not always agree. The
  // gazetteer's own names ("g") are of any size, so they are not read.
  const l2of = new Map(l3.map((x) => [x[0], x[2]])), l1of = new Map(l2.map((x) => [x[0], x[2] === '4' ? '3' : x[2]]));
  const around = new Map<string, string[]>(), wide = new Map<string, string[]>();
  for (const [c, , r] of l3) { around.set(r, [...(around.get(r) ?? []), c]); const w = l1of.get(r)!; wide.set(w, [...(wide.get(w) ?? []), c]); }
  for (const [name, codes, src] of levels.aliases as Array<[string, string[], string]>) {
    const k = keyOf(name);
    if (SMALL_PROVINCES.has(k)) continue;
    if (src === 't' || src === '4') anywhere.add(k);
    else if (/[4n]/.test(src)) {
      const at = src.includes('4') ? codes.flatMap((c) => wide.get(l1of.get(l2of.get(c)!)!)!) : codes.filter((c) => !SMALL_DIVISIONS.has(c)).flatMap((c) => around.get(l2of.get(c)!)!);
      by.set(k, [...new Set([...(by.get(k) ?? []), ...at])]);
    }
  }
  // A region Kew gives only by a wider one's name has no code: the provinces are those of every region in it.
  const codes = new Map<string, readonly string[]>();
  for (const [c, name] of l2) codes.set(keyOf(name), l3.filter((x) => x[2] === c).map((x) => x[0]));
  for (const [c, name] of l1) codes.set(keyOf(name), l3.filter((x) => l2.some((y) => y[0] === x[2] && y[2] === c)).map((x) => x[0]));
  return (made = { anywhere, typed, by, codes, longest: 6 });
}

type CountryRow = { name: string; own: string[]; main: string[]; also: string[] };
let provinces: { countries: Map<string, string[]>; at: Map<string, string[]>; names: Map<string, string> } | null = null;
/**
 * The typical spot's place in words, on a page whose points are rounded (round 436): in one of the regions above a "province" is a parish
 * or one small island, finer than the rounding, so the place is the country, or the region and its country where the country has others. The
 * regions are the page's own and the spot's country's; the province says which where they are several.
 */
export function placeShown(place: string, native: Native): string {
  const t = (provinces ??= {
    countries: new Map(Object.values(levels.countries as Record<string, CountryRow>).map((c) => [keyOf(readerCountry(c.name)), [...c.own, ...c.main, ...c.also]])),
    // A state that is a region of its own name (Texas) is not in the list of provinces.
    at: [...(levels.aliases as Array<[string, string[], string]>).filter((a) => /n/.test(a[2])), ...(levels.l3 as Array<[string, string, string]>).map((x): [string, string[]] => [x[1], [x[0]]])].reduce((m, [name, codes]) => m.set(keyOf(name), [...(m.get(keyOf(name)) ?? []), ...codes]), new Map<string, string[]>()),
    names: new Map((levels.l3 as Array<[string, string, string]>).map((x) => [x[0], x[1]]))
  });
  const cut = place.lastIndexOf(', '), country = readerCountry(place.slice(cut + 2)), all = t.countries.get(keyOf(country));
  if (cut < 0 || !all) return place;
  const own = new Set(native.map((r) => r.code)), province = t.at.get(keyOf(place.slice(0, cut))) ?? [];
  const some = (xs: string[], ys: (c: string) => boolean): string[] => { const x = xs.filter(ys); return x.length ? x : xs; };
  const in_ = [...new Set(some(some(all, (c) => province.includes(c)), (c) => own.has(c)))];
  if (!in_.some((c) => SMALL_DIVISIONS.has(c))) return place;
  const unit = in_.length === 1 && !all.every((c) => SMALL_DIVISIONS.has(c)) ? unitName(t.names.get(in_[0])!) : country;
  return keyOf(unit) === keyOf(country) ? country : `${unit}, ${country}`; // round 442: "Seychelles, Seychelles"
}

/** The native regions as a dossier holds them. */
export type Native = ReadonlyArray<{ code?: string; name: string }>;

/** The text with the wide names it holds taken off, the longest first, and the points of the compass before them. */
function withoutWide(text: string, native: ReadonlySet<string>): string {
  const k = known(), t = parted(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').replace(/['’‘`ʼʻ]/g, '');
  const words = [...t.matchAll(/[A-Za-z0-9]+/g)].map((m) => ({ w: m[0], at: m.index, end: m.index + m[0].length }));
  const is = (key: string): boolean => k.anywhere.has(key) || (k.by.get(key)?.some((c) => native.has(c)) ?? false);
  let out = '', from = 0;
  for (let i = 0; i < words.length; ) {
    let n = Math.min(k.longest, words.length - i);
    // A name runs over spaces, hyphens and full stops, never over a comma or a bracket.
    while (n > 0 && !(is(words.slice(i, i + n).map((x) => x.w.toLowerCase()).join(' ')) && !/[,;:()]/.test(t.slice(words[i].at, words[i + n - 1].end)))) n--;
    const compass = !n && /^[NSEWC]{1,4}$/.test(words[i].w) && /^\.?\s*(?![a-z]*\s*(?:of|from)\b)/.test(t.slice(words[i].end));
    if (n || compass) { const last = words[i + (n || 1) - 1]; out += t.slice(from, words[i].at); from = last.end; }
    i += n || 1;
  }
  return out + t.slice(from);
}

/** Whether a part of Kew's words names a place narrower than a province. */
function narrow(part: string, native: ReadonlySet<string>, near: readonly string[]): boolean {
  // "Such Prov.", "Such Pref.": said to be a province (Greece's are its old, small ones). Taiwan's counties are its provinces.
  const said = native.has('KRI') || native.has('GRC') ? part : part.replace(/(?:[A-Z][\p{L}'’-]+ ){1,2}(?:Prov|Pref)\./gu, ' ');
  const t = withoutWide(native.has('TAI') ? said.replace(/(?<=\p{L}) (?:Co\.|Xian\b|city\b)/gu, '') : said, native);
  if (/^\W*(?:[NSEWC]{1,3}\.\s*)*Mts\.\W*$/.test(part)) return false; // "(C. Mts.)": the country's, unnamed
  if (STILL_A_PLACE.test(t)) return true;
  const ordinary = (w: string): boolean => /^(?:Cultigen|Coastal|State|Prov|Reg|Rep)$/.test(w) || (w.length > 4 && near.some((x) => oneEdit(x, w.toLowerCase()))) || (w.length > 6 && known().typed.some((x) => oneEdit(x, w.toLowerCase())));
  return namesAPlace(t, ordinary);
}

/** Kew's words for the range as a page with rounded points gives them; undefined where nothing would be left. */
export function kewWordsShown(area: string, native: Native): string | undefined {
  const k = known(), codes = new Set<string>(), near = new Set<string>();
  for (const r of native) {
    if (r.code) codes.add(r.code);
    else for (const c of k.codes.get(keyOf(r.name)) ?? []) codes.add(c);
    for (const w of regionWords(r.name)) if (w.length > 4) near.add(w);
  }
  for (const [name, at] of k.by) if (at.some((c) => codes.has(c))) for (const w of name.split(' ')) if (w.length > 6) near.add(w);
  const names = [...near], cut = (s: string) => narrow(s, codes, names);
  let left = false;
  const out = area.split(/(\([^()]*\)?)/).map((part) => {
    if (part.startsWith('(')) return cut(part) ? ((left = true), LEFT_OUT) : part;
    return part.split(/(\s*[,;&]\s*|\s+(?:to|and|or)\s+)/).map((x, i) => {
      if (i % 2 || !cut(x)) return x;
      left = true;
      return `${/^\s*/.exec(x)![0]}${LEFT_OUT}${/\s*$/.exec(x)![0]}`;
    }).join('');
  }).join('');
  if (!left) return area;
  const said = out.replace(/\(…\)(?:[\s,;&]*\(…\))+/g, LEFT_OUT).trim();
  return /\p{Ll}/u.test(said) ? said : undefined; // a compass point alone ("SW. & (…)") says nothing
}
