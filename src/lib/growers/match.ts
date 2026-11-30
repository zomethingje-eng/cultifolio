/**
 * Matching a grower's report to a species page (round 139; GROWERS round 33 c), by rule (rule 3), never a guess:
 *
 *   1. by the species key, where it still leads to a page;
 *   2. else by the exact accepted name, or a synonym the site holds (`syn`, `older`, `kew`), of one page alone;
 *   3. else the report is on no species page: it stays on its grower's page, and the editor's desk lists it.
 *
 * A report whose name is not the page's accepted name shows there "written as" the name it was written under. Pure.
 */
import type { IndexEntry } from '$lib/dossier/index-entry';

export type Match = { page: Pick<IndexEntry, 'key' | 'slug' | 'name'>; by: 'key' | 'name' | 'synonym'; writtenAs: string | null } | { page: null; by: 'none'; writtenAs: null };

type Entry = Pick<IndexEntry, 'key' | 'slug' | 'name'> & Partial<Pick<IndexEntry, 'syn' | 'older' | 'kew'>>;

const norm = (s: string) => s.normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase();

/** The lookups over the index, built once for many reports. */
export function matcher(index: readonly Entry[]) {
  const byKey = new Map(index.map((e) => [e.key as string, e]));
  const byName = new Map<string, Entry[]>();
  const bySyn = new Map<string, Entry[]>();
  for (const e of index) {
    const n = norm(e.name);
    (byName.get(n) ?? byName.set(n, []).get(n)!).push(e);
    for (const s of [...(e.syn ?? []), ...(e.older ?? []), ...(e.kew ?? [])]) {
      const k = norm(s);
      const l = bySyn.get(k) ?? bySyn.set(k, []).get(k)!;
      if (!l.includes(e)) l.push(e);
    }
  }
  const pick = (e: Entry) => ({ key: e.key, slug: e.slug, name: e.name });
  return (species: { key: string; name: string }): Match => {
    const k = byKey.get(species.key);
    if (k) return { page: pick(k), by: 'key', writtenAs: norm(k.name) === norm(species.name) ? null : species.name };
    const n = byName.get(norm(species.name));
    if (n?.length === 1) return { page: pick(n[0]), by: 'name', writtenAs: null };
    const s = bySyn.get(norm(species.name));
    // A synonym two pages hold says nothing about which plant it was: on no page, as a name nothing holds.
    if (!n?.length && s?.length === 1) return { page: pick(s[0]), by: 'synonym', writtenAs: species.name };
    return { page: null, by: 'none', writtenAs: null };
  };
}
