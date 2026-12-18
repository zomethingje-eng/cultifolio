/**
 * Round 278 (UX-4's 113): where the name was first published, the line above the type specimen's in Elsewhere, drawn by
 * the species page's server as markup (`server-markup.ts`, every word escaped), so the page's script carries neither its
 * words nor its markup (the reviewer's list of 15 December; the first download is held to a ceiling). The words are
 * `elsewhereView`'s (links-words.ts), as the component drew them.
 */
import type { ElsewhereView } from './links-words';
import { esc } from './server-markup';

export function publishedHtml(p: ElsewhereView['published']): string {
  if (!p) return '';
  const cite = p.bhl ? `<a href="${esc(p.bhl)}" rel="noopener">${esc(p.text)}</a> (the page on BHL)` : esc(p.text);
  // Round 332: the day BHL was asked, beside its page, or, where it gave none, that it was asked (the citation is then text).
  const day = p.asked ? `, asked ${esc(p.asked)}` : '';
  const bhl = p.bhl ? `; page by BHL’s resolver for this citation${p.byIpni != null ? ', in the BHL title IPNI links its publication to (IPNI, RBG Kew)' : ''}${day}` : p.asked ? `; BHL’s resolver${day}, gave no one page for this citation` : '';
  return `<p class="small muted names" id="first-published"><b>Published in</b> ${cite} <span class="faint">(WCVP, RBG Kew${p.file ? `, file of ${esc(p.file)}` : ''}${bhl})</span></p>`;
}
