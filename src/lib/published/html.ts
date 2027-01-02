/**
 * "Published guides" as HTML (round 462; the reviewer's reply 156), drawn on the server alone: the page's script carries
 * none of it, since every guide is a `<details>`. The first is open; the rest are closed blocks that open in place, and past
 * the fourth one more opens the others. Everything from a card's file is escaped. Design's reply 43: the source and its year
 * head every guide, open or closed; a closed one gives its mix and its water whole, each on its own line.
 */
import { slugify } from '$core/names';
import { esc } from '$lib/ui/ref/server-markup';
import { aboutWords, briefOf, listedAs, OPEN_LICENCES, rowsOf, SOURCE_TERMS, whereOf, yearOf, type On, type PublishedGuide } from './guide';

export const SHOWN = 4;
/** A source's words, which may begin inside its sentence, begun with a capital. */
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const day = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

/** One guide: its source and year always; closed, whom it is about, its mix and its water; open, its author, its rows, the way to its page and the day it was read. */
export function guideHtml(g: PublishedGuide, on: On, open: boolean): string {
  const about = aboutWords(g, on), south = g.hemisphere === 'south';
  const line = (label: string, text: string, cls = '') => `<span class="glb${cls}"><b>${label}</b> ${esc(cap(text))}</span>`;
  const danger = g.rows.poison ? `${line('Poisonous', g.rows.poison, ' glp')} ` : '';
  const brief = briefOf(g).map((x) => line(x.label, x.text)).join(' ');
  const rows = rowsOf(g).map((r) => `<div data-row="${r.k}"><dt>${r.label}</dt><dd>${esc(cap(r.text))}</dd></div>`).join('');
  const original = g.original
    ? `<details class="porig"><summary>Read the original</summary>${g.oldProducts ? `<p class="small pold">${g.year ? `Written in ${g.year}. ` : ''}Products named here may no longer be allowed where you live.</p>` : ''}<div class="ptext">${esc(g.original)}</div></details>`
    : '';
  const licence = g.licence ? `<a class="hit" href="${OPEN_LICENCES[g.licence]}" rel="license noopener">${esc(g.licence)}</a> · ` : '';
  const terms = SOURCE_TERMS[g.source], credit = terms ? `${terms.credit ? `${esc(terms.credit)} · ` : ''}<a class="hit" href="${terms.url}" rel="license noopener">${esc(terms.name)}</a> · ` : '';
  return `<details class="gmore" data-guide="${esc(g.id)}"${open ? ' open' : ''}><summary><h3 class="glw"><b>${esc(g.source)}</b>${g.crop ? ` · ${esc(g.crop)}` : ''} · ${yearOf(g)}</h3><span class="glc">${danger}${about ? '<span class="glb">Written about the genus</span> ' : ''}${brief}${south ? ' <span class="glb">Southern hemisphere</span>' : ''}</span></summary>`
    + `<div class="pcard">${g.author ? `<p class="pwho">${esc(g.author)}</p>` : ''}${g.note ? `<p class="pwho">${esc(g.note)}</p>` : ''}${about ? `<p class="pmark">${about[0]}<i>${esc(g.about)}</i>${esc(about[1])}</p>` : ''}${listedAs(g) ? `<p class="pmark">Listed there as <i>${esc(g.about)}</i>.</p>` : ''}${g.covers ? `<p class="pcov">Covers: ${esc(g.covers)}</p>` : ''}<dl class="prows">${rows}</dl>${original}`
    + `<p class="pfoot"><a class="hit" href="${esc(g.url)}" rel="noopener">Read it at ${esc(g.at)} ›</a></p><p class="pday">${licence}${credit}${esc(whereOf(g))}${g.hemisphere ? ` ${south ? 'Southern' : 'Northern'} hemisphere.` : ''} Cut short from its own words. Read on ${day(g.read)}.</p></div></details>`;
}

/** The section under its heading; `guides` in order (`inOrder`). Empty where there is none. */
export function publishedHtml(guides: readonly PublishedGuide[], on: On): string {
  if (!guides.length) return '';
  const all = guides.map((g, i) => guideHtml(g, on, i === 0)), more = all.slice(SHOWN);
  return `<div class="published"><p class="ghead">From botanic gardens, societies and experienced growers, each named and linked.</p><div class="plist">${all.slice(0, SHOWN).join('')}${more.length ? `<details class="pall"><summary>Show all ${guides.length}</summary><div class="plist">${more.join('')}</div></details>` : ''}</div></div>`;
}

/** On a species' page with no guide of its own, the way to its genus's; its heading is in it, so the page's script carries none. */
export const pointerHtml = (genus: string, n: number): string =>
  `<div class="published"><h2 class="sec" id="s-published">Published guides</h2><p>No published guide to this species yet. ${n === 1 ? 'There is one' : `There are ${n}`} to its genus, <a class="hit" href="/genus/${slugify(genus)}#s-published"><i>${esc(genus)}</i> ›</a></p><p class="pday">Written for the whole genus, so not all of it may suit this plant.</p></div>`;
