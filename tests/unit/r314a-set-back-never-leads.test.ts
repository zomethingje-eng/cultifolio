/**
 * Round 314 (17 December 2026): a name the hand list sets back is never a species page's lead and never among the
 * three names shown first, however few other English names the page has.
 *
 * Round 312 set "Kaffir boxthorn" back, and after its deploy Lycium afrum's title and the line under its heading
 * still said it (read on the live site, 19:46 UTC). The name rule (`englishNames`) gave the page no `common`, as
 * r312a holds, but it returns a set-back name among `commons`, and the page's server made its list of names as
 * `[common, ...commons]` and led with the first: where the set-back name was the only English name it led, and where
 * a page had one or two others it stood second or third. Round 176's rule ("kept from heading a page and from the
 * first three names shown") held only on a page with three other names.
 *
 * What is held: `shownNames` (the list the page's server now sends) for a page whose only English name is set back
 * (nothing shown: the scientific name alone), with one other and with two others (the others only), with three or
 * more (three others, then the set-back name as the fourth, a tap away, as before); a page with no set-back name
 * is as before; and the species page's server sends that list and no other.
 * On 3f5bea0e the first three FAILED (no such function; by the page's own expression the lists were
 * ["Kaffir boxthorn"], ["Ice plant", "Kaffir Fig"] and ["Sour fig", "Kaffir Fig", "Ice plant"]: read, not run).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { englishNames, shownNames } from '$dossier/index-entry';

const v = (name: string, source = 'A', lang = 'eng') => ({ name, lang, source });
const of = (names: string[], sci: string) => englishNames(names.flatMap((n) => [v(n), v(n, 'B')]) as never, { genus: sci });

describe('r314a: a set-back name never leads a species page', () => {
  it('the only English name set back: no name by the heading', () => {
    const n = of(['Kaffir boxthorn'], 'Lycium afrum');
    expect(n.common).toBeUndefined();
    expect(n.commons).toEqual(['Kaffir boxthorn']); // the rule keeps it for the search, as round 176 says
    expect(shownNames(n, 'lycium-afrum')).toEqual([]);
  });
  it('one other name, or two: the others only', () => {
    expect(shownNames(of(['Kaffir Fig', 'Ice plant'], 'Carpobrotus edulis'))).toEqual(['Ice plant']);
    const two = shownNames(of(['Kaffir Fig', 'Ice plant', 'Sour fig'], 'Carpobrotus edulis'));
    expect(two).toHaveLength(2);
    expect(two).not.toContain('Kaffir Fig');
  });
  it('three others or more: three others first, the set-back name the fourth at the earliest', () => {
    const s = shownNames(of(['Kaffir Fig', 'Ice plant', 'Sour fig', 'Pigface', 'Sea fig'], 'Carpobrotus edulis'));
    expect(s).toHaveLength(4);
    expect(s.slice(0, 3)).not.toContain('Kaffir Fig');
    // whatever order the rule gives, a set-back name handed over second is still not among the first three
    expect(shownNames({ common: 'Ice plant', commons: ['Kaffir Fig', 'Sour fig', 'Pigface'] }).slice(0, 3)).toEqual(['Ice plant', 'Sour fig', 'Pigface']);
    expect(shownNames({ commons: ['Kaffir Fig', 'Hottentot-fig'] })).toEqual([]);
  });
  it('a page with no set-back name is as before: the lead, then up to three more', () => {
    expect(shownNames({ common: 'Fig', commons: ['Common fig', 'Edible fig', 'Higo', 'Figuier'] })).toEqual(['Fig', 'Common fig', 'Edible fig', 'Higo']);
    expect(shownNames({ common: 'Fig' })).toEqual(['Fig']);
    expect(shownNames({})).toEqual([]);
  });
  it('the species page sends that list, and makes no list of its own', () => {
    const src = readFileSync('src/routes/species/[slug]/+page.server.ts', 'utf8');
    expect(src).toContain('commonNames: shownNames(names, d.slug),');
    expect(src).not.toMatch(/commonNames:\s*\[names\.common/);
  });
});
