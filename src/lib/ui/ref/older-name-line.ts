/**
 * Where a page's English names came from when GBIF holds them under an older name of the plant (round 427; the reviewer's
 * reply 131, part 5: "Loquat, given under Mespilus japonica"): the name each was given under, linked to GBIF's entry for
 * it, once on the page, where its names' sources are given ("Names & registers"). Drawn by the server, so the page's
 * script carries nothing of it. '' where the page shows no such name and holds none.
 */
import { esc } from './server-markup';
import { askedDay } from './upstream';
import { OLDER_NAMES, fromOlderName } from '$dossier/older-names';
import type { VernacularName } from '$dossier/index-entry';

/** A name as the page may have mended it: its letters alone. */
const letters = (x: string) => x.toLowerCase().normalize('NFKD').replace(/[^a-z]+/g, '');
const and = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);

export function olderNameHtml(d: { name: { scientific?: string; vernacular: readonly VernacularName[] }; upstream: Record<string, { status?: string; at?: string; detail?: string } | undefined> }, shown: readonly string[]): string {
  const rows = d.name.vernacular.filter(fromOlderName);
  if (!rows.length) return '';
  const of = (x: string) => rows.find((v) => v.name.split(/[;,]/).some((p) => letters(p) === letters(x)))?.under;
  const seen = shown.filter(of);
  const by = new Map<number, { under: string; names: string[] }>();
  for (const x of seen.length ? seen : rows.map((v) => v.name)) { const u = of(x) ?? rows[0].under!; const g = by.get(u.gbif); if (g) g.names.push(x); else by.set(u.gbif, { under: u.name, names: [x] }); }
  const quoted = (x: string) => (seen.length ? esc(x) : `“${esc(x)}”`);
  const said = [...by].map(([k, g]) => {
    const names = and(g.names.map(quoted)), at = `<a href="https://www.gbif.org/species/${k}" rel="noopener">`;
    // The page's own name, which GBIF keeps the names under: said so, not as an older one (the reviewer's reply 132).
    return g.under === d.name.scientific ? `${names}, as ${at}GBIF gives ${g.names.length > 1 ? 'them' : 'it'}</a> for this name` : `${names}, given under ${at}<i>${esc(g.under)}</i></a>`;
  }).join('; ');
  const day = askedDay(d.upstream[OLDER_NAMES]);
  const head = seen.length ? `English name${seen.length > 1 ? 's' : ''}` : 'Found by search as';
  return `<p class="small muted names" id="names-under"><b>${head}</b> ${said}.${seen.length ? '' : ' It is not among the English names under the heading, which are chosen by rule.'} <span class="faint">(GBIF Backbone${day ? `, read ${day}` : ''}, CC BY 4.0)</span></p>`;
}
