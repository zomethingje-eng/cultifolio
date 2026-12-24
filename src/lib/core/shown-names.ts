/**
 * The record's older names that are the page's own (the merge, round eighty-five; the owner's decision 6, N's
 * `name.kew.elsewhere`): GBIF's names stored on the page that Kew's file places only in another plant are not this
 * page's names. The index already leaves them out of the search and the addresses; the page leaves them out of what it
 * shows as older names, so Echinopsis macrogona no longer lists Trichocereus pachanoi, Kew's synonym of Echinopsis
 * pachanoi. Compared as stored, exact string for string, as the fill wrote them. A dossier written before (no
 * `elsewhere`) keeps every name, as before.
 */
export function ownSynonyms(name: { synonyms?: readonly string[] | null; kew?: { elsewhere?: readonly string[] | null } | null }): string[] {
  const away = new Set(name.kew?.elsewhere ?? []);
  return (name.synonyms ?? []).filter((s) => !away.has(s));
}

/**
 * An autonym, written as Kew writes it ("Stapelia hirsuta var. hirsuta"): below species, its last epithet the species'.
 * The Code of nomenclature gives an autonym no author of its own (Art. 22.1, 26.1), so its page says that rather than
 * that the backbone did not state one (the merge, round eighty-five; outside review A9b).
 */
export function isAutonymName(name: string): boolean {
  const w = name.replace(/×\s*/g, '').trim().split(/\s+/);
  return w.length === 4 && /^(subsp\.|var\.|f\.|subvar\.|subf\.)$/.test(w[2]) && w[1] === w[3];
}

/**
 * The species' own parts, apart from its other names (round 381; the reviewer's reply 91, 5): Euphorbia obesa was "Also
 * called Euphorbia obesa subsp. obesa", a subspecies Kew accepts within it, beside subsp. symmetrica. By Kew's hierarchy,
 * the record's `infra` (the rows Kew accepts under the page's own entry), such a name is a part and is never listed as
 * another name; a name Kew does not accept there stays the synonym it was.
 * `typical`: a name that repeats the species' own epithet (an autonym) and that Kew does not accept within it, as GBIF's
 * record holds one on 5,680 pages: said on a line of its own as what was found (the reviewer's reply 97): in GBIF's Backbone, not accepted by Kew.
 */
export type Part = { name: string };
type PartsOf = { of: readonly Part[]; file?: string } | null | undefined;
const bare = (x: string) => x.replace(/×\s*/g, '').replace(/\s+/g, ' ').trim().toLowerCase();

export function namesAndParts(names: readonly string[], accepted: string, infra: PartsOf): { names: string[]; typical: string[] } {
  const parts = new Set((infra?.of ?? []).map((x) => bare(x.name)));
  const typical = (x: string) => ownTypicalPart(x, accepted);
  const rest = names.filter((x) => !parts.has(bare(x)));
  return { names: rest.filter((x) => !typical(x)), typical: rest.filter(typical) };
}

/** Whether a name is the species' own autonym: its own two words, a rank, and its epithet again. */
export const ownTypicalPart = (name: string, accepted: string): boolean => isAutonymName(name) && bare(name).startsWith(`${bare(accepted)} `);

/** Whether a name is one below the page's own species: its words, a rank word and one more. A part, or a synonym; the name alone does not say which. */
export const belowOwn = (name: string, accepted: string): boolean => bare(name).startsWith(`${bare(accepted)} `);

/** The record's part a name is, compared without its rank word where the name has none (GBIF's "Rubia peregrina requienii"); null for any other name. */
export function partOf(name: string, infra: PartsOf): Part | null {
  const same = (a: string, b: string) => a === b || a.split(' ').filter((_, i) => i !== 2).join(' ') === b;
  return (infra?.of ?? []).find((x) => same(bare(x.name), bare(name))) ?? null;
}

/** A part as the page's own line names it, its species' words left off: "subsp. obesa". A name of other words stays whole. */
export const partShort = (name: string, accepted: string): string => (belowOwn(name, accepted) ? name.trim().replace(/×\s+/g, '×').split(/\s+/).slice(-2).join(' ') : name);

const KINDS: ReadonlyArray<[RegExp, string, string]> = [[/^(?:notho)?subsp\.$/, 'subspecies', 'subspecies'], [/^(?:notho)?var\.$/, 'variety', 'varieties'], [/^(?:notho)?f\.$/, 'form', 'forms']];
const rankOf = (name: string) => name.replace(/×\s*/g, '').trim().split(/\s+/)[2] ?? '';
/** What a part is, by its rank word: "subspecies", "variety", "form"; any other rank "part". */
export const partKind = (name: string): string => KINDS.find(([r]) => r.test(rankOf(name)))?.[1] ?? 'part';
/** How many parts the line under the name shows: all of up to three, else the first two and the number left. */
export function partsShown(infra: PartsOf, accepted: string): { shown: string[]; more: number } {
  const xs = (infra?.of ?? []).map((x) => partShort(x.name, accepted));
  return xs.length <= 3 ? { shown: xs, more: 0 } : { shown: xs.slice(0, 2), more: xs.length - 2 };
}
