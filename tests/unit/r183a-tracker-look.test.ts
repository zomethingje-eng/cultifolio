/**
 * Round 183 (the review hand-off's 76, its page components; the theme's and the layout's parts are track B's): the
 * tracker's look as the boards draw it, read in the components' source, since each is a style or a piece of markup a
 * browser test reaches only at one width (tests/e2e/r183b-tracker-look.spec.ts reads them drawn).
 *
 * 1. The first-run card's "Add a plant" is filled with the ink, as every other primary action is (76.15).
 * 2. "Show the example collection" and the habitat card's Close are the site's buttons, not unstyled ones (76.4, 76.8).
 * 3. The example's bar has a one-line form, "Example collection. Nothing here is kept." and Leave, named "Leave the
 *    example", taken only by a move inside the app, so a page drawn from the server never changes height (76.6).
 * 4. A plant's menu is three groups with hairlines, Delete in the warning colour, a sheet above the tab bar on a phone
 *    (76.10, 76.19).
 * 5. The small chart has a key and the months (76.9, 76.11), in the measures' colours.
 * 6. My plants' spaces are a select beside the view switch (76.12); Select is at the list's foot since round 274.
 * 7. The small type: badges 12 px, the spaces list's count in the site's type, the report form's hints 13 px in sentence
 *    case, compare's row labels wrapping on a phone (76.17, 76.18, 76.20).
 *
 * On 54a2c29: 1 FAILED (.way.pri was var(--accent)); 2 FAILED (class 'linkish' on both); 3 FAILED (no folded form);
 * 4 FAILED (no separator, no warning colour, the menu absolute on a phone); 5 FAILED (no key, no month, both curves
 * var(--ink2)); 6 FAILED (.spacechips, a row of pills); 7 FAILED (10 px badges, "n mono", no hint rule, capitals cut).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const src = (p: string) => readFileSync(p, 'utf8');

describe('r183a: the tracker as the boards draw it', () => {
  it('1: the first-run row is ink, not the accent', () => {
    const s = src('src/lib/ui/grow/WayRows.svelte');
    expect(s).toMatch(/\.way\.pri \{ background: var\(--ink\); border-color: var\(--ink\); color: var\(--bg\); \}/);
    expect(s).not.toMatch(/\.way\.pri \{ background: var\(--accent\)/);
  });

  it("2: the example's button and the habitat card's Close are the site's buttons", () => {
    expect(src('src/lib/ui/grow/TrySample.svelte')).toMatch(/class=\{quiet \? 'btn' : 'btn pri'\}/);
    expect(src('src/lib/ui/grow/AddedPayoff.svelte')).toMatch(/<button class="btn small" type="button" onclick=\{onclose\}>Close<\/button>/);
  });

  it("3: the example's bar folds to one line after a move inside the app", () => {
    const s = src('src/lib/ui/grow/DemoBar.svelte');
    expect(s).toMatch(/\{:else if folded\}\s*<span><b>Example collection\.<\/b> Nothing here is kept\./);
    expect(s).toMatch(/aria-label=\{example\.leaving \? undefined : 'Leave the example'\}/);
    expect(s).toMatch(/afterNavigate\(\(n\) => \{ if \(n\.type !== 'enter'/);
    const chip = src('src/lib/ui/grow/ExampleChip.svelte');
    expect(chip).toMatch(/\.examplechip \.pill \{[^}]*height: 24px;[^}]*font-size: 12px;/);
    expect(chip).toMatch(/\.examplechip \{[^}]*min-height: var\(--tap\);/);
  });

  it("4: a plant's menu in three groups, Delete in the warning colour, a sheet on a phone", () => {
    const s = src('src/routes/plants/[acc]/+page.svelte');
    const menu = s.slice(s.indexOf('id="card-menu"'), s.indexOf('</div>', s.indexOf('id="card-menu"')));
    expect(menu.match(/<hr role="separator" \/>/g)).toHaveLength(2);
    const order = ['>Edit<', 'id="menu-move"', '>Label<', 'id="menu-report"', '>Propagate<', 'openSplit()', '?mother=', 'id="menu-archive"', 'id="menu-deacc"', 'id="menu-remove"'].map((k) => menu.indexOf(k));
    expect(order.every((x) => x > 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(menu).toMatch(/class="bad" id="menu-remove"/);
    expect(s).toMatch(/\.cardmenu \.menu > \.bad \{ color: var\(--bad\); \}/);
    expect(s).toMatch(/@media \(max-width: 640px\) \{\s*\.cardmenu \.menu \{ position: fixed;[^}]*bottom: calc\(var\(--tab-h, 57px\)/);
  });

  it('5: the small chart has a key and twelve months, days in the heat colour and nights dashed in the cold', () => {
    const s = src('src/lib/ui/grow/CompareCard.svelte');
    expect(s).toMatch(/<figcaption class="cmpkey" id="cmp-key">/);
    expect(s).toMatch(/habitat days, \{spanOf\(series\.a\)\}<\/span>/);
    expect(s).toMatch(/habitat nights, \{spanOf\(series\.b\)\}<\/span>/);
    expect(s).toMatch(/`this space, \$\{space\.floorHeld \? 'held at' : space\.floorRoom \? 'the room at night' : 'coldest'\}/); // the room's figure since round 359
    expect(s).toMatch(/const MI = \['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'\];/);
    expect(s).toMatch(/\.ca \{ fill: none; stroke: var\(--m-heat\);/);
    expect(s).toMatch(/\.cb \{ fill: none; stroke: var\(--m-cold\);[^}]*stroke-dasharray/);
  });

  it("6: My plants' spaces a select beside the view switch, and Select at the list's foot (round 274)", () => {
    const s = src('src/routes/plants/+page.svelte');
    expect(s).not.toMatch(/class="spacechips"/);
    const bar = s.slice(s.indexOf('<div class="listbar">'), s.indexOf('{/if}\n{/if}', s.indexOf('<div class="listbar">')));
    const sel = bar.indexOf('id="plants-space"'), view = bar.indexOf('class="viewsw"'), pick = bar.indexOf('id="select-toggle"');
    expect(sel).toBeGreaterThan(0);
    expect(view).toBeGreaterThan(sel);
    // Round 274 (UX-5 6.1): Select left the row for the list's foot, as "Select several" (r274b 2 sees it there).
    expect(pick).toBe(-1);
    expect(s.indexOf('id="select-toggle"')).toBeGreaterThan(s.indexOf('class="seccount listfoot"'));
    expect(s).toMatch(/sub=\{opened && collection\.accessions\.length \? undefined :/);
    expect(src('src/lib/ui/grow/SelectMode.svelte')).toMatch(/\{#if on\}\n<div class="selhead">/);
  });

  it('7: the small type', () => {
    expect(src('src/routes/plants/+page.svelte')).toMatch(/\.refmark \{[^}]*font-size: 12px;/);
    const places = src('src/routes/places/+page.svelte');
    expect(places).not.toMatch(/class="n mono"/);
    expect(places).toMatch(/\.line2 \.n \{ font-family: var\(--ui\); font-size: 13px;/);
    expect(src('src/lib/growers/ReportForm.svelte')).toMatch(/\.sechead \.faint \{ font-size: 13px;[^}]*text-transform: none;/);
    expect(src('src/routes/compare/+page.svelte')).toMatch(/\.rowlab \{ position: sticky;[^}]*text-transform: none;/);
  });
});
