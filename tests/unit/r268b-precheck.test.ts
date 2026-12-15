/**
 * Round 268 (the owner's speed-up of 15 December 2026): the pre-check before a gate, scripts/precheck.mjs, picks the tests
 * that touch a round's changed files. It is never the gate. These cases say what it picks: a changed spec in every
 * engine; a spec that names a changed component as a file or visits a changed route; not a spec that only uses the
 * component's name as a word; the smoke tier for a file every page reads.
 *
 * On 251c569: scripts/precheck.mjs did not exist (FAILED at the import).
 */
import { describe, it, expect } from 'vitest';
import { pick, routePattern } from '../../scripts/precheck.mjs';

const specs = new Map([
  ['tests/e2e/a.spec.ts', "await page.goto('/compare'); // the tray"],
  ['tests/e2e/b.spec.ts', "await page.goto('/species/copiapoa-cinerea');"],
  ['tests/e2e/c.spec.ts', "// the label sheet prints; Lens.svelte draws the card"],
  ['tests/e2e/d.spec.ts', "the sheet of labels, the lens on your spaces"],
  ['tests/e2e/e.spec.ts', "await page.goto('/compare-old');"]
]);

describe('r268b: what the pre-check runs', () => {
  it('a route as an address, a [param] as any segment, a group left out', () => {
    expect(routePattern('src/routes/compare/+page.svelte')).not.toBeNull();
    expect(new RegExp(routePattern('src/routes/species/[slug]/+page.svelte')!).test("goto('/species/copiapoa-cinerea')")).toBe(true);
    expect(new RegExp(routePattern('src/routes/compare/+page.svelte')!).test("goto('/compare-old')")).toBe(false);
    expect(routePattern('src/lib/ui/kit/Sheet.svelte')).toBeNull();
  });
  it('picks the specs a change touches, and not one that only uses its name as a word', () => {
    const p = pick(['src/routes/compare/+page.svelte', 'src/lib/browse/Lens.svelte', 'src/lib/core/sheet.ts', 'tests/e2e/b.spec.ts', 'tests/unit/x.test.ts'], specs);
    expect([...p.touching.keys()].sort()).toEqual(['tests/e2e/a.spec.ts', 'tests/e2e/c.spec.ts']);
    expect(p.changedSpecs).toEqual(['tests/e2e/b.spec.ts']);
    expect(p.changedUnits).toEqual(['tests/unit/x.test.ts']);
    expect(p.global).toEqual([]);
  });
  it('a file every page reads adds the smoke tier', () => {
    expect(pick(['src/lib/ui/theme.css', 'src/app.html', 'src/routes/+layout.svelte'], specs).global).toHaveLength(3);
  });
});
