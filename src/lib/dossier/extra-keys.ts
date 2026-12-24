/**
 * Records and photographs from more than a page's own GBIF key (round seventy-three; the owner's decision on round
 * seventy-two's homonym keys, REVIEW-TRIAGE-71 A7). GBIF files some plants' records under more than one backbone key:
 * Myrica cerifera's page key is "Myrica cerifera Bigelow" (292 records) while GBIF files Linnaeus's name, the wax myrtle,
 * under Morella cerifera (L.) Small (27,086); Ixora coccinea's key is "Comm. ex Lam." and 2,651 records sit under GBIF's
 * "Ixora coccinea L."; Eucalyptus camaldulensis's under "Dehn." (47,349). A page reads another key's records when, and
 * only when, the rule makes it unambiguous (rule 3):
 *
 *   - the key's name and author is one Kew's file holds as the page's plant and of its entry's own type (the owner's
 *     narrower rule, round seventy-three): the entry's name itself (another usage of the same name and author: Ixora
 *     coccinea L.), an orthographic variant Kew files under it, or a name Kew files under it and marks homotypic
 *     (`homotypic_synonym`: Morella cerifera (L.) Small under Myrica cerifera L.; an invalid or illegitimate name only so
 *     marked), or an autonym of one of those ("Ficaria verna subsp. verna"), read by the author rule the ranges read
 *     (`ownByAuthor`), every row so read being of that type; a citation that is only a shorter abbreviation of Kew's one
 *     row of the words ("Dehn." of "Dehnh.") is read as that row. A heterotypic synonym (Lonicera pileata on Lonicera
 *     ligustrina) or a taxon Kew accepts below the entry is listed as refused, "the owner's decision": pulling another
 *     type's records onto a page is a taxonomic claim the owner has not made. The key of a page the owner has merged
 *     into this one (`scripts/merged-pages.txt`) is that claim made, and is read whatever its type (round seventy-eight);
 *   - GBIF does not already file the key's records under the page's own key (a synonym of the page key, or a variety
 *     under it, is in the page key's records already);
 *   - the key is not another reference page's key, is not filed by GBIF under one (Adenia gummifera (Harv.) Harms is
 *     GBIF's synonym of Adenia cissampeloides, a page here), and holds no other page under it;
 *   - GBIF's own word on it is not "pro parte synonym" (a name GBIF says is partly another taxon's is no one plant's);
 *   - and of what GBIF files under it (its synonyms, the taxa below it and theirs), a name Kew holds as another plant or
 *     as another type of this one, or one GBIF holds as a pro parte synonym, is left out record by record (`except`,
 *     read against each record's own taxon key): Morella cerifera's key holds "Myrica cerifera var. pumila Michx.", which
 *     Kew holds as Myrica pusilla Raf. A name Kew does not hold at all is GBIF's to file, as under the page's own key.
 *
 * The list is made offline from Kew's file and GBIF's backbone (`--list-extra-keys --bulk bulk --backbone <file>`) and
 * kept in `scripts/extra-keys.txt`; the build reads it, so a page says which keys its records come from and why
 * (`occurrences.keys`). Pure: the script streams the files, the tests build the indexes from rows.
 */
import { ownByAuthor, authorKey, publishingAuthor, parentheticalAuthor } from './authors';
import { words, plantOf, type KewRow, type KewNamesIndex } from './kew-names';

/** One GBIF backbone usage, cut to what the rule reads (the backbone's simple export, or `/species/{key}`). */
export interface Usage {
  key: number;
  /** The accepted usage for a synonym; the parent taxon for an accepted one. */
  parent?: number;
  /** ACCEPTED, DOUBTFUL, SYNONYM, HOMOTYPIC_SYNONYM, ... */
  status: string;
  /** SPECIES, SUBSPECIES, VARIETY, FORM, ... */
  rank: string;
  /** GBIF's canonical name: "Ficaria verna verna" for the subspecies. */
  canonical: string;
  /** The author as GBIF cites it: "(L.) Small". */
  author: string;
  /** GBIF's scientific name: "Morella cerifera (L.) Small". */
  label: string;
}

const MARKER: Record<string, string> = { SUBSPECIES: 'subsp.', VARIETY: 'var.', FORM: 'f.', SUBVARIETY: 'subvar.', SUBFORM: 'subf.' };
const KEW_RANK: Record<string, string> = { SPECIES: 'Species', SUBSPECIES: 'Subspecies', VARIETY: 'Variety', FORM: 'Form', SUBVARIETY: 'Subvariety', SUBFORM: 'Subform' };
/** A usage's words as Kew's `taxon_name` writes them ("ficaria verna subsp. verna"), or null for a rank Kew's rows do not name so. */
export function kewForm(u: Pick<Usage, 'canonical' | 'rank'>): string | null {
  const w = u.canonical.replace(/×\s*/g, '').trim().split(/\s+/);
  if (u.rank === 'SPECIES') return w.length === 2 ? words(w.join(' ')) : null;
  const m = MARKER[u.rank];
  return m && w.length === 3 ? words(`${w[0]} ${w[1]} ${m} ${w[2]}`) : null;
}
/** An autonym: below species, its last epithet the species', no author of its own ("Ficaria verna subsp. verna"). */
export const isAutonym = (u: Pick<Usage, 'canonical' | 'rank' | 'author'>) => { const w = u.canonical.trim().split(/\s+/); return u.rank !== 'SPECIES' && w.length === 3 && w[1] === w[2] && !authorKey(u.author); };
const isSynonym = (s: string) => /synonym/i.test(s);

/** The page's plant as Kew holds it (`kewNames`' reading, `plantOf` of `kew-names.ts` since round eighty-five). */
export { plantOf };
/** A Kew row is the plant's: one of its accepted taxa, or a name Kew files under one, misapplied names aside. */
export const ofPlant = (r: KewRow, plant: ReadonlySet<string>) => r.status !== 'Misapplied' && (plant.has(r.id) || (!!r.accepted && plant.has(r.accepted)));
/** A Kew row Kew places in another plant: accepted elsewhere or filed under another entry. An unplaced name is placed nowhere, and is no other plant's. */
export const elsewhere = (r: KewRow, plant: ReadonlySet<string>) => r.status !== 'Unplaced' && !!entryOf(r) && !ofPlant(r, plant);
const proParte = (u: Pick<Usage, 'status'>) => /pro_?parte/i.test(u.status);
/** The entry a Kew row reads to: itself when accepted, else the entry it is filed under ('' for an unplaced name). */
export const entryOf = (r: KewRow) => (r.status === 'Accepted' ? r.id : r.accepted);

/**
 * GBIF's citation as a shorter abbreviation of Kew's (round seventy-three): "Dehn." is "Dehnh.", read only where Kew holds
 * one row of the words, both cite one publishing author, the shorter is four letters or more and an abbreviation (it
 * ends in a full stop), and the basionym's author, if either cites one, is the same.
 */
export function abbreviates(gbif: string, kew: string): boolean {
  const g = publishingAuthor(gbif), k = publishingAuthor(kew);
  if (!g || !k || g === k || g.length < 4 || !k.startsWith(g)) return false;
  if (!/\.\s*$/.test(gbif.trim()) || /[&,]|\bex\b|\bet\b/.test(gbif.replace(/^\s*\([^)]*\)/, '')) || /[&,]|\bex\b|\bet\b/.test(kew.replace(/^\s*\([^)]*\)/, ''))) return false;
  return parentheticalAuthor(gbif) === parentheticalAuthor(kew);
}

/**
 * The same words with the last epithet's Latin ending in each other gender (round ninety-three): "rhus copallina" and
 * "rhus copallinus" of "rhus copallinum"; "-is" and "-e"; "-er", "-ra" and "-rum" (ruber, rubra, rubrum) and "-er",
 * "-era" and "-erum" (asper, aspera, asperum). An adjectival epithet agrees in gender with its genus, and a name spelt
 * in another gender is the same name corrected (ICN Art. 23.5, 32.2), as Kew's orthographic variants are; GBIF's
 * backbone keeps some apart (GBIF's "Rhus copallina L." holds 32,285 of iNaturalist's observations of Kew's Rhus
 * copallinum L., round ninety-two's record). The stem must keep three letters; the words themselves are left out.
 */
export function genderForms(form: string): string[] {
  const w = form.trim().split(' ');
  const last = w[w.length - 1];
  if (w.length < 2 || !/^[a-z]+$/.test(last ?? '')) return [];
  const out = new Set<string>();
  const add = (stem: string, ends: readonly string[]) => { if (stem.length >= 3) for (const e of ends) out.add(stem + e); };
  let m: RegExpExecArray | null;
  if ((m = /^(.+?)(us|um|a)$/.exec(last))) add(m[1], ['us', 'a', 'um']);
  if ((m = /^(.+?)(is|e)$/.exec(last))) add(m[1], ['is', 'e']);
  if ((m = /^(.+)er$/.exec(last))) { add(m[1], ['er', 'ra', 'rum']); add(m[1], ['er', 'era', 'erum']); }
  if ((m = /^(.+?)(ra|rum)$/.exec(last))) add(m[1], ['er', 'ra', 'rum']);
  if ((m = /^(.+?)(era|erum)$/.exec(last))) add(m[1], ['er', 'era', 'erum']);
  out.delete(last);
  return [...out].sort().map((e) => [...w.slice(0, -1), e].join(' '));
}

/** What Kew's file makes of one GBIF usage: the rows it reads to, or why none. */
export type KewReading = { rows: KewRow[]; how: 'author' | 'abbreviation' | 'autonym' | 'gender' } | { rows: []; why: string };

/** The Kew rows a GBIF usage is (`ownByAuthor` over Kew's rows of its words; misapplied rows are never a name's own). */
export function kewReading(u: Usage, idx: Pick<KewNamesIndex, 'rowsOf'>, parentOf?: (key: number) => Usage | undefined): KewReading {
  if (isAutonym(u)) {
    const p = u.parent ? parentOf?.(u.parent) : undefined;
    const w = u.canonical.trim().split(/\s+/);
    if (!p || p.rank !== 'SPECIES' || p.canonical.trim().split(/\s+/).slice(0, 2).join(' ') !== w.slice(0, 2).join(' ')) {
      // Round 391: GBIF files the autonym of a species it holds under another name there, not under the species' own words
      // (Sanguisorba minor subsp. minor, under Poterium sanguisorba). An autonym cites no author and is its species, so it is
      // read by the species' words, where Kew's every species of those words is one plant; two plants of them, and it is neither's.
      const rows = idx.rowsOf(w.slice(0, 2).join(' ')).filter((r) => r.status !== 'Misapplied' && r.rank === 'Species'), of = new Set(rows.map(entryOf));
      if (of.size === 1 && [...of][0]) return { rows, how: 'autonym' };
      return { rows: [], why: rows.length ? `an autonym of ${w.slice(0, 2).join(' ')}, which Kew holds as more than one plant's name, or places in none` : 'an autonym whose species GBIF does not give' };
    }
    const r = kewReading(p, idx);
    return r.rows.length ? { rows: r.rows, how: 'autonym' } : { rows: [], why: `an autonym of ${p.label}, which ${'why' in r ? r.why : 'Kew does not hold'}` };
  }
  const form = kewForm(u);
  if (!form) return { rows: [], why: `a rank (${u.rank.toLowerCase()}) Kew's rows are not read at` };
  const rank = KEW_RANK[u.rank];
  const rows = idx.rowsOf(form).filter((r) => r.status !== 'Misapplied' && (!rank || r.rank === rank));
  if (!rows.length) {
    // Round ninety-three: Kew holds no row of GBIF's words, but holds them with the epithet in another gender, by the same
    // author: the same name (`genderForms`). Read only where every such row by that author is of one form of the words,
    // so the ending decides nothing between two names.
    const by = genderForms(form).map((g) => ({ g, own: ownByAuthor(idx.rowsOf(g).filter((r) => r.status !== 'Misapplied' && (!rank || r.rank === rank)), u.author || undefined, (r) => r.authors) })).filter((x) => x.own.length);
    if (u.author && by.length === 1) return { rows: by[0].own, how: 'gender' };
    return { rows: [], why: 'Kew holds no row of these words' };
  }
  const own = ownByAuthor(rows, u.author || undefined, (r) => r.authors);
  if (own.length) return { rows: own, how: 'author' };
  if (rows.length === 1 && abbreviates(u.author, rows[0].authors)) return { rows, how: 'abbreviation' };
  return { rows: [], why: u.author ? `Kew holds these words only by another author (${rows.map((r) => r.authors || 'no author').join('; ')})` : 'GBIF cites no author' };
}

/**
 * Whether a Kew row of the page's plant is of its entry's own type (the owner's narrower rule, round seventy-three): null
 * when it is (the entry, another row of its name and author, an orthographic variant filed under it, a name filed under it
 * that Kew marks homotypic; for an entry that is an autonym, the same of its species), else why not.
 */
export function typeWhy(r: KewRow, entry: string, idx: Pick<KewNamesIndex, 'byId'>): string | null {
  const e = idx.byId.get(entry);
  const own = new Set([entry]);
  if (e && e.rank !== 'Species' && e.parent) { const w = e.name.trim().split(/\s+/); if (w.length >= 4 && w[w.length - 1] === w[1]) own.add(e.parent); }
  if (own.has(r.id)) return null;
  for (const id of own) { const x = idx.byId.get(id); if (x && words(x.name) === words(r.name) && authorKey(x.authors) === authorKey(r.authors)) return null; }
  const under = r.status === 'Accepted' ? undefined : idx.byId.get(r.accepted);
  if (own.has(r.accepted)) {
    if (r.status === 'Orthographic' || r.homotypic) return null;
    return `heterotypic: the owner's decision (Kew holds ${label(r)} as ${r.status === 'Synonym' ? 'a heterotypic synonym' : `an ${statusWord(r)} name not marked homotypic`} of ${e ? label(e) : entry})`;
  }
  return `another type below the entry: the owner's decision (Kew ${r.status === 'Accepted' ? `accepts ${label(r)} below ${e ? label(e) : entry}` : `holds ${label(r)} under ${under ? label(under) : r.accepted}, a taxon it accepts below ${e ? label(e) : entry}`})`;
}

/** One extra key of a page, as `scripts/extra-keys.txt` holds it a line. */
export interface ExtraKey {
  /** The page's GBIF key (0 for a page without one, which `pageId` names). */
  page: number;
  /**
   * A page without a GBIF key (round seventy-nine; the owner's decision on K's offer): its id, `k<plant_name_id>`. Such a
   * page reads GBIF's records only under keys the rule gives it, the usages of the names Kew's file holds as this plant
   * (`scripts/extra-keys-kew.txt`), never a key matched by its name.
   */
  pageId?: string;
  /** The other GBIF key whose records the page reads. */
  key: number;
  /** GBIF's scientific name for it. */
  label: string;
  /** GBIF's status for it (ACCEPTED, DOUBTFUL, SYNONYM, ...). */
  status: string;
  /** Kew's row it reads to (plant_name_id), and that row's name, author and status, and the entry it is filed under. */
  kew: string;
  kewLabel: string;
  /** How the row is the page's plant: Kew's entry itself, a name filed under it, a taxon below it, an autonym of one, or read by the abbreviation. */
  how: string;
  /** The page's address when this key was another page here, merged into this one by the owner's decision (the old slug). */
  merged?: string;
  /** The keys GBIF files under this one whose records are not read: names Kew holds as another plant, pro parte synonyms, and what GBIF files under those. */
  except?: number[];
  /** Round 382: the keys GBIF files under this one whose names Kew's file does not hold, or that could not be matched to it (`scripts/most-recorded.json`), their records counted, and left out where `out`. */
  unplaced?: { keys: number[]; out?: boolean };
  /**
   * Round eighty-six (review D's D6; `infraFromHolder`): the reference page's GBIF key under which GBIF files this key, a
   * variety or subspecies (or, round ninety-three's `speciesFromHolder`, a species GBIF holds as a synonym) Kew's synonymy
   * places in this page's plant. That page leaves out the records of this key and of
   * `with`, the keys GBIF files under it that this page reads too; this page reads them.
   */
  from?: number;
  with?: number[];
}
/** A key that the rule did not take for a page, and why: listed for the report, never read. */
export interface Refused { page: number; pageId?: string; key: number; label: string; why: string }

/** A page the rule is run for: its GBIF key, or (round seventy-nine) none, with its id; and its Kew entry. */
export interface PageIn { key: number | null; entry: string; id?: string }
export interface Backbone {
  /** The usages of some words, as Kew writes them (`kewForm`). */
  usagesOf(kewWords: string): Usage[];
  /** One usage by key. */
  usage(key: number): Usage | undefined;
  /** The keys whose records GBIF also files under this one when asked by `taxonKey`: the key, the accepted usage of a synonym, and the taxa above it to species. */
  lineage(key: number): number[];
  /** The usages GBIF files under this key (its synonyms, the taxa below it and theirs), when known. */
  under?(key: number): Usage[];
}

const label = (r: KewRow) => `${r.name}${r.authors ? ` ${r.authors}` : ''}`;
const statusWord = (r: KewRow) => (r.status === 'Accepted' ? 'accepted' : r.status.toLowerCase());

/**
 * The extra keys of one page, and the keys considered and refused. `reference` is the set of the reference's page keys
 * (a page merged away is not one), `holders` maps a key to the reference pages GBIF files under it, `merged` a merged
 * page's key to its old address and `into` to the page it joins.
 */
export function extraKeysFor(page: PageIn, idx: Pick<KewNamesIndex, 'byId' | 'children' | 'under' | 'rowsOf'>, bb: Backbone, reference: ReadonlySet<number>, holders: ReadonlyMap<number, number[]>, merged: ReadonlyMap<number, string> = new Map(), into: ReadonlyMap<number, number | string> = new Map(), opts: { infraFromHolder?: boolean; speciesFromHolder?: boolean } = {}): { keys: ExtraKey[]; refused: Refused[] } {
  const keys: ExtraKey[] = [], refused: Refused[] = [];
  if (!page.entry) return { keys, refused };
  const plant = plantOf(page.entry, idx);
  // The plant's names, as Kew writes them: its accepted taxa and every name filed under them.
  const names = new Set<string>();
  for (const id of plant) { const r = idx.byId.get(id); if (r) names.add(words(r.name)); for (const s of idx.under.get(id) ?? []) if (s.status !== 'Misapplied') names.add(words(s.name)); }
  // The autonyms of its species names ("ficaria verna subsp. verna"): Kew writes no row of them, GBIF may file records under one.
  for (const n of [...names]) { const w = n.split(' '); if (w.length === 2) for (const m of ['subsp.', 'var.', 'f.']) names.add(`${w[0]} ${w[1]} ${m} ${w[1]}`); }
  // Round ninety-three: and each in another gender (`genderForms`), which `kewReading` reads back to Kew's row by its author.
  for (const n of [...names]) for (const g of genderForms(n)) names.add(g);
  const seen = new Set<number>(page.key != null ? [page.key] : []);
  const pageOf = { page: page.key ?? 0, ...(page.key == null && page.id ? { pageId: page.id } : {}) };
  const entry = idx.byId.get(page.entry);
  for (const n of [...names].sort()) {
    for (const u of bb.usagesOf(n)) {
      if (seen.has(u.key)) continue;
      seen.add(u.key);
      const take = judge(u);
      if (take && 'why' in take) refused.push({ ...pageOf, key: u.key, label: u.label, why: take.why });
      else if (take) keys.push(take);
    }
  }
  // A key GBIF files under another key taken here is in that key's records already (Myrica cerifera L. under Morella cerifera).
  const taken = new Set(keys.map((k) => k.key));
  const exceptOf = new Map(keys.map((k) => [k.key, new Set(k.except ?? [])]));
  return { keys: keys.filter((k) => !bb.lineage(k.key).slice(1).some((a) => taken.has(a) && !exceptOf.get(a)!.has(k.key))).sort((a, b) => a.key - b.key), refused };

  function judge(u: Usage): ExtraKey | { why: string } | null {
    const read = kewReading(u, idx, (k) => bb.usage(k));
    if (!read.rows.length) return null; // Kew does not hold this usage as any name of the words: not this plant's by the rule, and nothing to say
    const mine = read.rows.filter((r) => ofPlant(r, plant)), others = read.rows.filter((r) => elsewhere(r, plant));
    if (!mine.length) return null; // another plant's name by the same words
    if (others.length) return { why: `its author reads to Kew's ${mine.map(label).join('; ')} and to ${others.map(label).join('; ')}, another plant's` };
    const up = bb.lineage(u.key);
    if (page.key != null && up.includes(page.key)) return null; // GBIF already files its records under the page's key
    if (proParte(u)) return { why: `GBIF holds it as a pro parte synonym (of ${u.parent ?? 'another key'}): partly another taxon's name, so no one plant's` };
    const at = up.find((k) => k !== page.key && reference.has(k));
    // Round eighty-six (review D's D6; the owner decides on its count): a variety or subspecies GBIF files under another
    // page's key, which Kew's synonymy places in this page's plant (by the type rule below), is this page's key, and that
    // page leaves its records out (`from`): San Pedro's Trichocereus macrogonus var. pachanoi (11093098), GBIF's key under
    // Echinopsis macrogona (3952140), Kew's homotypic synonym of Echinopsis pachanoi. Matched by identifier, as every extra
    // key is; a species only by round ninety-three's `speciesFromHolder`, below; never a key that is itself a page.
    // Round ninety-three (`speciesFromHolder`; round ninety-two's record, the pages sharply apart): a species too, where GBIF
    // holds it as a synonym of the other page's plant. iNaturalist files its observations under the species' own name, so
    // round eighty-six's varieties alone left most of them on the other page: Oxalis smalliana R.Knuth (3626515), GBIF's
    // synonym of Oxalis oregana, Kew's species of its own, held 7,996 observations annotated flowering, counted on Oxalis
    // oregana; the page of Oxalis smalliana read only GBIF's Oxalis oregana var. smalliana. Never a species GBIF accepts
    // (that is no other page's to give), and never by the words alone: the type rule below holds as it does for a variety.
    const byRank = u.rank !== 'SPECIES' ? opts.infraFromHolder : opts.speciesFromHolder && isSynonym(u.status);
    const fromHolder = byRank && at !== undefined && at !== u.key && up.slice(1).filter((k) => reference.has(k)).length === 1 ? at : undefined;
    if (at !== undefined && fromHolder === undefined) return { why: at === u.key ? 'it is another page of this reference' : `GBIF files it under key ${at}, another page of this reference` };
    const holds = (holders.get(u.key) ?? []).filter((k) => k !== page.key);
    if (holds.length) return { why: `GBIF files another page of this reference under it (${holds.join(', ')})` };
    // The key of a page merged into this one (`into`, scripts/merged-pages.txt) is read whatever its type: the merge is the
    // owner's taxonomic claim that the two are one plant (round seventy-eight: six of the seven pairs that held one Kew entry
    // are Kew's heterotypic synonyms of it). What GBIF files under it is still judged name by name, below.
    // The page joined is named by its GBIF key, or (round eighty) by its id where it has none.
    const joins = into.get(u.key);
    const isMerge = joins !== undefined && (joins === page.key || joins === page.id);
    const other = isMerge ? null : mine.map((r) => typeWhy(r, page.entry, idx)).find(Boolean);
    if (other) return { why: other };
    // What GBIF files under it that is another plant's (or a pro parte synonym), and what GBIF files under those: left out.
    // Round ninety-five (docs/PLAN-95.md, 2): under a key merged into the page, only those, as `mergedExcept` leaves them
    // out of a merge the rule gives no line. The merge is the owner's claim that the merged name is this plant, so a name
    // GBIF files under it that Kew holds as this plant is this plant's too, whatever its type: Ceropegia nubica (9592399),
    // merged into Echidnopsis cereiformis, reads its basionym Echidnopsis nubica (3577904, Kew's 505128); before, the type
    // rule left it out as heterotypic to the entry, which the merged key itself is.
    const below = bb.under?.(u.key) ?? [];
    const out = new Set<number>();
    for (const c of below) {
      if (proParte(c)) { out.add(c.key); continue; }
      const r = kewReading(c, idx, (k) => bb.usage(k));
      if (r.rows.some((x) => elsewhere(x, plant) || (!isMerge && ofPlant(x, plant) && typeWhy(x, page.entry, idx)))) out.add(c.key);
    }
    for (const c of below) if (!out.has(c.key) && bb.lineage(c.key).slice(1).some((a) => out.has(a))) out.add(c.key);
    const except = [...out].sort((a, b) => a - b);
    const row = mine[0];
    const how = 'how' in read && read.how !== 'author' ? read.how : plant.has(row.id) ? (row.id === page.entry ? 'entry' : 'below') : 'filed';
    const filedUnder = plant.has(row.id) ? '' : ` under ${entry ? label(entry) : page.entry}`;
    const along = fromHolder !== undefined ? below.map((c) => c.key).filter((k) => !out.has(k)).sort((a, b) => a - b) : [];
    return { ...pageOf, key: u.key, label: u.label, status: u.status, kew: row.id, kewLabel: `${label(row)} (${statusWord(row)}${filedUnder})`, how, ...(merged.has(u.key) ? { merged: merged.get(u.key) } : {}), ...(except.length ? { except } : {}), ...(fromHolder !== undefined ? { from: fromHolder, ...(along.length ? { with: along } : {}) } : {}) };
  }
}

/**
 * What GBIF files under a merged key that Kew's file holds as another plant than the page joined, or as a pro parte
 * synonym, and what GBIF files under those (round eighty, A): left out of the page's reading of the key, record by record,
 * as `extraKeysFor` leaves them out of any key it takes.
 */
export function mergedExcept(key: number, entry: string, idx: Pick<KewNamesIndex, 'byId' | 'children' | 'rowsOf'>, bb: Backbone): number[] {
  const plant = plantOf(entry, idx);
  const below = bb.under?.(key) ?? [];
  const out = new Set<number>();
  for (const c of below) {
    if (proParte(c)) { out.add(c.key); continue; }
    const r = kewReading(c, idx, (k) => bb.usage(k));
    if (r.rows.some((x) => elsewhere(x, plant))) out.add(c.key);
  }
  for (const c of below) if (!out.has(c.key) && bb.lineage(c.key).slice(1).some((a) => out.has(a))) out.add(c.key);
  return [...out].sort((a, b) => a - b);
}

/**
 * Why a page without a GBIF key read no key (round eighty, R): what the backbone holds of the names Kew's file gives the
 * plant, and the rule's answer to each usage, read by the same steps as `extraKeysFor` and never another rule.
 *
 *   - `lumped`: GBIF files a usage the rule would read as this plant under another page of the reference (as its synonym,
 *     or a taxon below it), so its records are that page's already, by GBIF's lumping of what Kew splits; `under` names
 *     each such page by its GBIF key and the usages filed there, and `own` says one of them is of the entry's own type;
 *   - `other-type`: the only usages Kew's file holds as this plant are of another type (heterotypic, or a taxon below);
 *   - `pro-parte`: the only ones are pro parte synonyms, or read to this plant and another;
 *   - `other-author`: the backbone holds the plant's words only by another author, or with none;
 *   - `none`: the backbone holds no usage of any of the plant's names;
 *   - `other`: none of those (an autonym GBIF does not place, a rank Kew's rows are not read at).
 *
 * The first that applies, in that order, is the page's; where the usages had several of the last four, `parts` holds each,
 * so the page names every reason, never "only" one of them. `names` counts Kew's names of the plant (autonyms aside), and
 * `usages` gives GBIF's names of the usages the answer rests on (at most six). Null when the rule gives the page a key.
 */
export type NoKeyKind = 'lumped' | 'other-type' | 'pro-parte' | 'other-author' | 'none' | 'other';
export interface NoKeyReading {
  pageId: string;
  kind: NoKeyKind;
  names: number;
  usages: string[];
  under?: Array<{ key: number; names: string[] }>;
  own?: boolean;
  /** When the usages had more than one of the other reasons: each, with its usages (the first is `kind`'s). */
  parts?: Array<{ kind: Exclude<NoKeyKind, 'lumped' | 'none'>; usages: string[] }>;
}
export function noKeyFor(page: PageIn & { id: string }, idx: Pick<KewNamesIndex, 'byId' | 'children' | 'under' | 'rowsOf'>, bb: Backbone, reference: ReadonlySet<number>, holders: ReadonlyMap<number, number[]>, merged: ReadonlyMap<number, string> = new Map(), into: ReadonlyMap<number, number | string> = new Map()): NoKeyReading | null {
  const r = extraKeysFor(page, idx, bb, reference, holders, merged, into);
  if (r.keys.length || !page.entry) return null;
  const refused = new Map(r.refused.map((x) => [x.key, x.why]));
  const plant = plantOf(page.entry, idx);
  const own = new Set<string>();
  for (const id of plant) { const x = idx.byId.get(id); if (x) own.add(words(x.name)); for (const s of idx.under.get(id) ?? []) if (s.status !== 'Misapplied') own.add(words(s.name)); }
  const names = new Set(own);
  for (const n of [...own]) { const w = n.split(' '); if (w.length === 2) for (const m of ['subsp.', 'var.', 'f.']) names.add(`${w[0]} ${w[1]} ${m} ${w[1]}`); }
  for (const n of [...names]) for (const g of genderForms(n)) names.add(g); // as `extraKeysFor` reads them (round ninety-three)
  const seen = new Set<number>(page.key != null ? [page.key] : []);
  const lumped: Array<{ u: Usage; at: number; own: boolean }> = [], otherType: Usage[] = [], proParte: Usage[] = [], author: Usage[] = [], other: Usage[] = [];
  let any = false;
  for (const n of [...names].sort()) for (const u of bb.usagesOf(n)) {
    if (seen.has(u.key)) continue;
    seen.add(u.key);
    any = true;
    const why = refused.get(u.key);
    if (why === undefined) {
      const read = kewReading(u, idx, (k) => bb.usage(k));
      if (!read.rows.length && 'why' in read && /another author|no author/.test(read.why)) author.push(u);
      else if (!read.rows.length && 'why' in read && /^an autonym|^a rank/.test(read.why)) other.push(u);
      continue; // another plant's name by the same words: nothing of this plant's
    }
    if (/another page of this reference$/.test(why)) {
      const at = why.startsWith('it is') ? u.key : bb.lineage(u.key).find((k) => k !== page.key && reference.has(k))!;
      const row = kewReading(u, idx, (k) => bb.usage(k)).rows.find((x) => ofPlant(x, plant));
      lumped.push({ u, at, own: !!row && !typeWhy(row, page.entry, idx) });
    } else if (/^heterotypic|^another type below/.test(why)) otherType.push(u);
    else if (/pro parte|another plant's$/.test(why)) proParte.push(u);
    else other.push(u);
  }
  const labels = (us: Usage[]) => us.slice(0, 6).map((u) => u.label);
  const base = { pageId: page.id, names: own.size };
  if (lumped.length) {
    const ordered = [...lumped.filter((x) => x.own), ...lumped.filter((x) => !x.own)];
    const keys = [...new Set(ordered.map((x) => x.at))];
    return { ...base, kind: 'lumped', usages: labels(ordered.map((x) => x.u)), under: keys.map((key) => ({ key, names: ordered.filter((x) => x.at === key).slice(0, 6).map((x) => x.u.label) })), own: lumped.some((x) => x.own) };
  }
  if (!any) return { ...base, kind: 'none', usages: [] };
  // Otherwise each reason the usages had, in that order; the first is the page's kind, and the words name every one.
  const parts = ([['other-type', otherType], ['pro-parte', proParte], ['other-author', author], ['other', other]] as const).filter(([, us]) => us.length).map(([kind, us]) => ({ kind, usages: labels(us) }));
  if (!parts.length) return { ...base, kind: 'other', usages: [] };
  return { ...base, kind: parts[0].kind, usages: parts[0].usages, ...(parts.length > 1 ? { parts } : {}) };
}

/** `scripts/extra-keys-kew-none.txt`: a line a page that reads no key, "<page id>\t<kind>\t<JSON of the rest>", the holders named. */
export interface NoKeyLine extends NoKeyReading {
  /** Each holder's name as the reference holds it, and whether Kew's file accepts it as a species (a list line with a Kew id). */
  under?: Array<{ key: number; names: string[]; name?: string; kew?: boolean }>;
}
export function formatNoKeys(lines: readonly NoKeyLine[], head: string[] = []): string {
  return [...head.map((h) => `# ${h}`), ...lines.map((l) => { const { pageId, kind, ...rest } = l; return [pageId, kind, JSON.stringify(rest)].join('\t'); })].join('\n') + '\n';
}
const NO_KEY_KINDS = new Set<string>(['lumped', 'other-type', 'pro-parte', 'other-author', 'none', 'other']);
export function parseNoKeys(text: string): Map<string, NoKeyLine> {
  const out = new Map<string, NoKeyLine>();
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim() || line.startsWith('#')) continue;
    const [pageId, kind, json] = line.split('\t');
    if (!/^k[1-9]\d*$/.test(pageId ?? '') || !NO_KEY_KINDS.has(kind ?? '')) continue;
    try {
      const rest = JSON.parse(json ?? '{}') as Omit<NoKeyLine, 'pageId' | 'kind'>;
      if (typeof rest.names !== 'number' || !Array.isArray(rest.usages)) continue;
      out.set(pageId, { pageId, kind: kind as NoKeyKind, ...rest });
    } catch { /* a line that is not the file's is not read */ }
  }
  return out;
}

/**
 * The plant a key's Kew reading names, for the words of the page that leaves its records out: the entry a name is filed
 * under ("Echinopsis pachanoi (Britton & Rose) H.Friedrich & G.D.Rowley" of "… (synonym under Echinopsis pachanoi …)"),
 * or the name itself where Kew accepts it (round ninety-three: a species read from another page's, "Oxalis smalliana
 * R.Knuth (accepted)", which the old words cut to "Oxalis smalliana R.Knuth (accepted").
 */
export function kewPlantWords(kewLabel: string): string {
  if (/ \(accepted\)$/.test(kewLabel)) return kewLabel.replace(/ \(accepted\)$/, '');
  return kewLabel.replace(/^.*\((?:[a-z]+) under /, '').replace(/\)$/, '');
}

/** The words the build and the page say of an extra key's Kew reading. */
export function extraWhy(x: Pick<ExtraKey, 'kewLabel' | 'how'>): string {
  // A key read because the owner merged its page here (round eighty, A), not because Kew's file reads it so.
  // Said to a reader of the page, with no file of the repository in it (round eighty-four; A6e, S7): the list is named in
  // the build's own log and in /about/how, not on a species page.
  if (x.how === 'merged') return 'the key of a page merged into this one';
  // Round 192 (67.8): a key the hand list gives a page, matched by hand and not by the rule (rule 3: the record says which).
  if (x.how === 'hand') return `matched by hand, not by the rule: ${x.kewLabel}`;
  const how = x.how === 'abbreviation' ? ', its author read as an abbreviation of Kew\'s' : x.how === 'autonym' ? ', an autonym of that name' : x.how === 'gender' ? ', the same name with its epithet spelt in another gender' : '';
  return `Kew's file holds it as ${x.kewLabel}${how}`;
}

/* ------------------------------------------------------------------ the list file */

/** `scripts/extra-keys.txt`: a line a key, tab-separated: page key, key, GBIF's name, GBIF's status, Kew's row, Kew's reading, how, the merged page's old slug or "-", the keys left out (comma-separated) or "-". */
export function formatExtraKeys(keys: readonly ExtraKey[], head: string[] = []): string {
  // Round eighty-six (D6): a key taken from a holder adds two columns, the holder's key and the keys that come with it.
  return [...head.map((h) => `# ${h}`), ...keys.map((k) => [k.pageId ?? k.page, k.key, k.label, k.status, k.kew, k.kewLabel, k.how, k.merged ?? '-', k.except?.length ? k.except.join(',') : '-', ...(k.from !== undefined ? [k.from, k.with?.length ? k.with.join(',') : '-'] : [])].join('\t'))].join('\n') + '\n';
}
export function parseExtraKeys(text: string): ExtraKey[] {
  const out: ExtraKey[] = [];
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim() || line.startsWith('#')) continue;
    const c = line.split('\t');
    // A page without a GBIF key is named by its id (round seventy-nine, `scripts/extra-keys-kew.txt`).
    const pageId = /^k[1-9]\d*$/.test(c[0] ?? '') ? c[0] : undefined;
    const page = pageId ? 0 : Number(c[0]), key = Number(c[1]);
    if (!Number.isInteger(page) || !Number.isInteger(key) || c.length < 7) continue;
    const except = c[8] && c[8] !== '-' ? c[8].split(',').map(Number).filter((x) => Number.isInteger(x)) : [];
    const from = c[9] && /^\d+$/.test(c[9]) ? Number(c[9]) : undefined;
    const along = c[10] && c[10] !== '-' ? c[10].split(',').map(Number).filter((x) => Number.isInteger(x)) : [];
    out.push({ page, ...(pageId ? { pageId } : {}), key, label: c[2], status: c[3], kew: c[4], kewLabel: c[5], how: c[6], ...(c[7] && c[7] !== '-' ? { merged: c[7] } : {}), ...(except.length ? { except } : {}), ...(from !== undefined ? { from, ...(along.length ? { with: along } : {}) } : {}) });
  }
  return out;
}
/** The keys of the pages without a GBIF key (round seventy-nine), by page id. */
export function byPageId(keys: readonly ExtraKey[]): Map<string, ExtraKey[]> {
  const m = new Map<string, ExtraKey[]>();
  for (const k of keys) if (k.pageId) m.set(k.pageId, [...(m.get(k.pageId) ?? []), k]);
  return m;
}
/**
 * The keys that come with a key read from another page's species (`with`, D6), by the key they come with (round
 * eighty-six, final review M1): the download reads a record of one under that key too (`OccIndex`'s `under`), as GBIF's
 * search by that key answers with it. Lines without `with` give none.
 */
export function withKeysUnder(keys: readonly ExtraKey[]): Map<number, number[]> {
  const m = new Map<number, number[]>();
  for (const k of keys) for (const w of k.with ?? []) if (!(m.get(w) ?? []).includes(k.key)) m.set(w, [...(m.get(w) ?? []), k.key]);
  return m;
}
/** The list by page key. */
export function byPage(keys: readonly ExtraKey[]): Map<number, ExtraKey[]> {
  const m = new Map<number, ExtraKey[]>();
  for (const k of keys) m.set(k.page, [...(m.get(k.page) ?? []), k]);
  return m;
}

/* ------------------------------------------------------------------ pages merged by the owner */

/**
 * One merge (`scripts/merged-pages.txt`): the page that leaves the reference, the page it joins, and the old page's name.
 * The page joined is a GBIF key, or (round eighty, A; the owner's decision on the duplicate pages: "each into the page
 * under Kew's accepted name") a page without a GBIF key, by its id: Ceropegia cereiformis and Ceropegia nubica into
 * Echidnopsis cereiformis, `k505095`. Then `into` is 0 and `intoPage` the id.
 */
export interface Merge {
  from: number;
  into: number;
  name: string;
  intoPage?: string;
  /** The keys GBIF files under the leaving key whose records are not read (a fourth column, "except:<key>,<key>"; round eighty, A). */
  except?: number[];
}
/** The page a merge joins, as a page reads it: its GBIF key, or its id where it has none. */
export const mergeTarget = (m: Pick<Merge, 'into' | 'intoPage'>): number | string => m.intoPage ?? m.into;
/** "<from key>\t<into key or k<plant_name_id>>\t<from name>" a line; "#" starts a comment. */
export function parseMerges(text: string): Merge[] {
  const out: Merge[] = [];
  for (const line of text.split(/\r?\n/)) {
    const l = line.replace(/#.*$/, '').trim();
    if (!l) continue;
    const [a, b, ...rest] = l.split('\t');
    const exceptCol = rest.find((x) => /^except:/.test(x.trim()));
    const n = rest.filter((x) => x !== exceptCol);
    const except = exceptCol ? exceptCol.trim().slice(7).split(',').map(Number).filter((x) => Number.isInteger(x) && x > 0) : [];
    if (!/^\d+$/.test(a ?? '') || !n.join(' ').trim()) continue;
    const ex = except.length ? { except } : {};
    if (/^\d+$/.test(b ?? '')) out.push({ from: Number(a), into: Number(b), name: n.join(' ').trim(), ...ex });
    else if (/^k[1-9]\d*$/.test(b ?? '')) out.push({ from: Number(a), into: 0, intoPage: b, name: n.join(' ').trim(), ...ex });
  }
  return out;
}

/**
 * Which merged pages' dossiers may go: the page that leaves is on disk and the page it joins records its key with its old
 * address. A page is found by its GBIF key, or (round eighty) by its id where it has none.
 */
export function mergedToPrune(all: Array<{ key: number | null; id?: string; occurrences?: { keys?: Array<{ key: number; slug?: string }> } }>, list: readonly Merge[]): { prune: number[]; waiting: string[] } {
  const byKey = new Map(all.flatMap((d) => (d.key != null ? [[d.key, d] as const] : [])));
  const byId = new Map(all.flatMap((d) => (d.id ? [[d.id, d] as const] : [])));
  const prune: number[] = [], waiting: string[] = [];
  for (const m of list) {
    if (!byKey.has(m.from)) continue;
    const into = m.intoPage ? byId.get(m.intoPage) : byKey.get(m.into);
    if (into?.occurrences?.keys?.some((x) => x.key === m.from && !!x.slug)) prune.push(m.from);
    else waiting.push(`${m.name} [${m.from}] into ${mergeTarget(m)}`);
  }
  return { prune, waiting };
}

/**
 * The merged keys the rule gave no line (round eighty, A; agent X's need): a merge is the owner's claim that the two pages
 * are one plant, so the page joined reads the leaving page's key whether or not Kew's file reads GBIF's name and author
 * for it as that plant (Echeveria peacockii: GBIF's author "Croucher", Kew's "Croucher ex T.Moore & Mast.", which the
 * author rule does not read as one, so 7530398 was never read by Dudleya pulverulenta and its page could never go). Each
 * is a line of the list as the rule writes one, "merged here by the owner's decision", with what GBIF files under it that
 * Kew holds as another plant left out (`except`, given by the caller from the backbone where it has one).
 */
export function mergeKeys(merges: readonly Merge[], have: readonly ExtraKey[], slugOf: (name: string) => string, usage?: (key: number) => Pick<Usage, 'label' | 'status'> | undefined, except?: (m: Merge) => number[]): ExtraKey[] {
  const read = new Set(have.map((k) => `${k.pageId ?? k.page}:${k.key}`));
  const out: ExtraKey[] = [];
  for (const m of merges) {
    if (read.has(`${mergeTarget(m)}:${m.from}`)) continue;
    const u = usage?.(m.from);
    const ex = [...new Set([...(except?.(m) ?? []), ...(m.except ?? [])])].sort((a, b) => a - b);
    out.push({ page: m.intoPage ? 0 : m.into, ...(m.intoPage ? { pageId: m.intoPage } : {}), key: m.from, label: u?.label ?? m.name, status: u?.status ?? 'ACCEPTED', kew: '-', kewLabel: 'the page merged into this one', how: 'merged', merged: slugOf(m.name), ...(ex.length ? { except: ex } : {}) });
  }
  return out;
}

/**
 * A merged key's line with its merge's own `except:` (scripts/merged-pages.txt) joined to the line's, whichever line it is
 * (round ninety-five, docs/PLAN-95.md, 3). A list's line for a merged key takes the place of the line `mergeKeys` makes, so
 * before, a list line made without the merge's own exceptions read what the owner left out: Ceropegia nubica (9592399)
 * into k505095 leaves out Echidnopsis uraiqatiana (3577721), which GBIF's API files under it and the backbone export
 * does not, so the rule's line for it lists no exception (round ninety-four held it for that).
 */
export function withMergeExcept(keys: readonly ExtraKey[], merges: readonly Merge[]): ExtraKey[] {
  const own = new Map(merges.filter((m) => m.except?.length).map((m) => [`${mergeTarget(m)}:${m.from}`, m.except!] as const));
  return keys.map((k) => {
    const ex = own.get(`${k.pageId ?? k.page}:${k.key}`);
    if (!ex) return k;
    const all = [...new Set([...(k.except ?? []), ...ex])].sort((a, b) => a - b);
    return all.length === (k.except?.length ?? 0) ? k : { ...k, except: all };
  });
}

/**
 * The pages whose stored records do not come from the keys the list gives them (`--list-extra-keys`): the `--keys` list of
 * a rebuild, "<key> <name>" a line. A page the list gives keys it does not read, or that reads keys the list no longer
 * gives; never a page merged away.
 */
export function extraRebuild(pages: ReadonlyArray<{ key: number; name: { scientific: string }; occurrences?: { keys?: Array<{ key: number }> } }>, list: readonly ExtraKey[], gone: readonly Merge[] = []): string[] {
  const want = byPage(list);
  const away = new Set(gone.map((m) => m.from));
  const out: string[] = [];
  for (const d of pages) {
    if (away.has(d.key)) continue;
    const a = [...new Set((want.get(d.key) ?? []).map((x) => x.key))].sort((x, y) => x - y).join(',');
    const b = [...new Set((d.occurrences?.keys ?? []).map((x) => x.key))].sort((x, y) => x - y).join(',');
    if (a !== b) out.push(`${d.key} ${d.name.scientific}`);
  }
  return out;
}
