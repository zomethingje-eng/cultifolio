/**
 * r332c, round 332 (the coordinator's list of 18 December, item 3): the species page's "Published in" line says the day
 * BHL's resolver was asked for the citation. Until now the day was only in the species file (round 333's footer row
 * pointed there).
 * 1. With BHL's page: the day that page was given, after the resolver's words.
 * 2. Asked and no one page: the line says BHL was asked that day and gave none; the citation stays text. Where IPNI's
 *    title was asked as well (the second ask), the later day.
 * 3. A citation changed since it was asked (`bhlAsk` refuses it now), or never asked: no day, as before.
 * Each of 1 and 2 fails on 463f080c, where the line has no day.
 */
import { describe, it, expect } from 'vitest';
import { elsewhereView } from '../../src/lib/ui/ref/links-words';
import { publishedHtml } from '../../src/lib/ui/ref/published-html';

const P = { place: 'Sp. Pl.', volPage: ' 1: 482', year: '(1753)', row: '1', file: '2026-06-04' };
const line = (published: Record<string, unknown>) => publishedHtml(elsewhereView({ ids: {}, links: {}, elsewhere: { published } } as never).published);

describe('r332c: the day BHL was asked, on the species page', () => {
  it('1: beside BHL\'s page, the day it was given', () => {
    const h = line({ ...P, bhl: { page: 358501, read: '2026-11-09' } });
    expect(h).toContain('<a href="https://www.biodiversitylibrary.org/page/358501" rel="noopener">Sp. Pl. 1: 482 (1753)</a>');
    expect(h).toContain('(WCVP, RBG Kew, file of 2026-06-04; page by BHL’s resolver for this citation, asked 9 November 2026)');
    // Found in IPNI's title: the day of the ask that gave the page.
    const i = line({ ...P, bhl: { page: 100001, read: '2026-11-20', ipni: { title: 40101, read: '2026-11-20' } } });
    expect(i).toContain('page by BHL’s resolver for this citation, in the BHL title IPNI links its publication to (IPNI, RBG Kew), asked 20 November 2026)');
  });
  it('2: asked and no one page: said, with the day, and the citation is text', () => {
    const h = line({ ...P, bhl: { none: "BHL's resolver gave 2 citations, not one", read: '2026-11-18' } });
    expect(h).toContain('<b>Published in</b> Sp. Pl. 1: 482 (1753) <span class="faint">(WCVP, RBG Kew, file of 2026-06-04; BHL’s resolver, asked 18 November 2026, gave no one page for this citation)</span>');
    expect(h).not.toContain('biodiversitylibrary');
    const two = line({ ...P, bhl: { none: 'x', read: '2026-11-18', ipni: { none: "IPNI links the name's publication to no BHL title", read: '2026-11-25' } } });
    expect(two).toContain('asked 25 November 2026, gave no one page');
  });
  it('3: a citation changed since, or never asked: no day', () => {
    const changed = line({ ...P, volPage: ' 5(9): 6', bhl: { page: 358501, read: '2026-11-09' } });
    expect(changed).not.toContain('asked');
    expect(changed).not.toContain('biodiversitylibrary');
    expect(line(P)).toBe('<p class="small muted names" id="first-published"><b>Published in</b> Sp. Pl. 1: 482 (1753) <span class="faint">(WCVP, RBG Kew, file of 2026-06-04)</span></p>');
  });
});
