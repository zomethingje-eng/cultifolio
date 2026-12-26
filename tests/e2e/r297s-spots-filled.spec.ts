/**
 * Round 297 (written in round 305's session on the branch spots-297, the coordinator's order of 17 December 2026): each
 * of the species page's spots filled by lists.ts's own markup, on a served page, in every engine. The fixture read
 * (fixtures/lists.json) gives Hesperocyparis lusitanica a fact of a test source for each spot: test-dormancy (what),
 * test-naturalised (wild), test-lifeform (life), test-storage (traits), test-soilcold (cold), test-grin-names (names),
 * test-substrate (ground); "Lists asked for this page" (asked) is lists.ts's list of what each gave.
 *
 * Round 327 carried it, for every spot but `cold`: this fixture page has no "How cold it gets" (its climate is
 * pending), and until the page and its loader read one rule for that section a cold fact would have been said
 * "taken" and drawn nowhere. Round 315 gave them the rule and turned the word, and 3 is the cold line's own proof: on
 * this page, which has no such section, the figure is drawn nowhere and the closed list says "not shown" with that
 * reason; on Astrophytum asterias, which has the section and a figure in the fixture read, the line stands in it, in
 * the reader's unit (the test that stood here as 3 on the branch round-297-turn, 6b13d053).
 *
 * This proves, at 390 and 1,280 px, on the page as sent and drawn:
 * 1. Every spot's markup is in the HTML the server sends (no script draws a source's row).
 * 2. Each is where the design puts it (round 305's record): life inside the Life form row's dd, after Kew's words;
 *    traits rows straight after Life form; the what row after Life form, Group and Ecoregion, before Your plants;
 *    the wild line last in "Where it grows wild"'s list, after "Introduced in"; the cold line under "How cold it gets"'s
 *    figures, in the wrapper carrying the reader's units; the names row in "Names & registers"; "Lists asked for this
 *    page" closed, after "Where this page came from", naming each source; "What it grows on" its own section straight
 *    after "Where it grows wild", with its index row and its tab, its closed line shown when closed on a phone.
 * 3. The cold line: nowhere on a page with no "How cold it gets", whose closed list says so; inside the section on a
 *    page that has it, °C before any script and °F for a reader who chose it.
 * 4. Nothing moves once drawn: no layout shift is recorded after the first paint inside or above any spot.
 *
 * Round 297 changed one line when it carried this file: the fixture page draws four rows in "Where it grows wild" (a
 * scale's figures, one source's two rows, then this test's), as a real page will (EIVE's figures and GloNAF's two
 * rows), so "after Introduced in" is asked of the first of the rows that end in this test's row, not of that row alone.
 * With one row, as on spots-297, it is the same question.
 *
 * A row is found by its id, `ls-<card id>`, as round 291's rows are (listRowHtml); round 297 keeps that, or changes the
 * selectors here with its markup. On 795f1490 (round 305, the six spots' words 'not yet drawn' and listSpots filling
 * only what and wild): every test here but the what and wild rows' FAILS, by design: round 297 carries it, and its strict
 * pass there is what turns each spot's word to 'drawn'.
 */
import { test, expect, type Page } from '@playwright/test';
import { chromiumOnly } from './helpers/engines';
import { NO_STATE } from './helpers/folds';

test.use({ serviceWorkers: 'block' });
async function ready(p: Page) { await p.locator('html[data-ready]').waitFor({ state: 'attached' }); }
const PATH = '/species/hesperocyparis-lusitanica';
const IDS = { what: 'ls-test-dormancy', wild: 'ls-test-naturalised', life: 'ls-test-lifeform', traits: 'ls-test-storage', names: 'ls-test-grin-names' };
const COLD = 'ls-test-soilcold';
/** A fixture page with a habitat climate, so with "How cold it gets", and a soil figure in the fixture read. */
const COLD_PATH = '/species/astrophytum-asterias';
const SHIFT_WHY = 'layout-shift entries are read, which only Chromium reports; every engine holds that each row is in the served page, where the design puts it (r297s 1 and 2), and r305c holds in a mounted page that a filled spot moves nothing above it';

for (const width of [390, 1280]) {
  test.describe(`r297s at ${width} px`, () => {
    test.use({ viewport: { width, height: 900 } });

    test(`r297s 1: every spot in the HTML as sent @phone`, async ({ request }) => {
      const html = await (await request.get(PATH)).text();
      const sent = (mark: string) => html.includes(mark); // a boolean, so a failure names the mark, not the whole page
      for (const id of Object.values(IDS)) expect(sent(`id="${id}"`), id).toBe(true);
      for (const mark of ['id="lists-asked"', 'id="s-ground"', 'href="#s-ground"']) expect(sent(mark), mark).toBe(true);
    });

    test(`r297s 2: each spot where the design puts it @phone`, async ({ page }) => {
      await page.goto(PATH); await ready(page);
      for (const d of await page.locator('details:not(#lists-asked)').all()) await d.evaluate((e) => { (e as HTMLDetailsElement).open = true; });
      const at = await page.evaluate((IDS) => {
        const label = (el: Element | null) => (el?.id?.startsWith('ls-') ? el.id : el?.querySelector('dt')?.textContent?.trim() ?? el?.id ?? null);
        const q = (id: string) => document.getElementById(id)!;
        const life = q(IDS.life), lifeDd = life.closest('dd');
        const facts = [...q(IDS.what).parentElement!.children].map(label);
        const wild = q(IDS.wild), asked = document.querySelector<HTMLDetailsElement>('details#lists-asked')!;
        // The sources' rows of the list stand together at its end: the first of the run that ends in this row.
        let firstRow: Element = wild;
        while (firstRow.previousElementSibling?.id.startsWith('ls-')) firstRow = firstRow.previousElementSibling;
        const ground = document.querySelector('[data-fold="s-ground"]')!, groundSec = ground.closest('section')!;
        return {
          life: { dt: lifeDd?.previousElementSibling?.textContent, kewFirst: !!lifeDd?.textContent?.startsWith('“'), last: lifeDd?.lastElementChild === life || lifeDd?.lastElementChild?.contains(life) },
          facts,
          wild: { list: !!wild.closest('[data-fold="s-habitat"] .wglist'), last: wild.parentElement!.lastElementChild === wild, prev: firstRow.previousElementSibling?.id ?? null, introduced: !!document.getElementById('introduced') },
          names: q(IDS.names).closest('[data-fold]')?.getAttribute('data-fold') ?? null,
          asked: { open: asked.open, summary: asked.querySelector('summary')?.textContent, afterProvenance: !!asked.previousElementSibling?.textContent?.includes('Where this page came from') },
          ground: { afterHabitat: !!groundSec.previousElementSibling?.querySelector('[data-fold="s-habitat"]'), heading: ground.querySelector('summary, h2')?.textContent?.includes('What it grows on') ?? false, links: document.querySelectorAll('a[href="#s-ground"]').length }
        };
      }, IDS);
      expect(at.life).toEqual({ dt: 'Life form', kewFirst: true, last: true });
      const f = at.facts;
      expect(f.indexOf(IDS.traits), 'traits straight after Life form').toBe(f.indexOf('Life form') + 1);
      expect(f.indexOf(IDS.what)).toBeGreaterThan(f.indexOf(IDS.traits));
      for (const l of ['Group', 'Ecoregion']) if (f.includes(l)) expect(f.indexOf(IDS.what), `the what row after ${l}`).toBeGreaterThan(f.indexOf(l));
      expect(f.slice(f.indexOf(IDS.what) + 1).filter((l) => l !== 'Your plants')).toEqual([]);
      expect(at.wild.list && at.wild.last).toBe(true);
      if (at.wild.introduced) expect(at.wild.prev).toBe('introduced');
      expect(at.names).toBe('s-registers');
      expect(at.asked).toEqual({ open: false, summary: 'Lists asked for this page', afterProvenance: true });
      expect(at.ground).toEqual({ afterHabitat: true, heading: true, links: 2 });
      // "Lists asked for this page" names each source the page was asked of, once opened.
      await page.locator('details#lists-asked > summary').click();
      for (const label of ['Seed dormancy', 'Naturalised', 'Growth form', 'Storage organ', 'Common names in a test list', 'Substrate']) await expect(page.locator('details#lists-asked'), label).toContainText(label);
      // Nine lines say taken: each of those rows is on the page. The tenth is the soil's, which this page has no section for (3).
      await expect(page.locator('details#lists-asked tbody tr')).toHaveCount(11); // round 418 added test-flora
      await expect(page.locator('details#lists-asked tbody tr[data-ls="taken"]')).toHaveCount(9);
    });

    // Three tests where round 315's first draft had one, so that each names what it holds and a failure names its part.
    test(`r297s 3: the cold line is said "not shown" on a page that draws no "How cold it gets" @phone`, async ({ page, request }) => {
      // This page has no habitat climate, so no such section: the soil's figure is drawn nowhere, and the closed list says why.
      const html = await (await request.get(PATH)).text();
      for (const mark of [`id="${COLD}"`, 'spotcold', 'data-fold="s-cold"']) expect(html.includes(mark), mark).toBe(false);
      await page.goto(PATH); await ready(page);
      await expect(page.locator(`#${COLD}, .spotcold, [data-fold="s-cold"]`)).toHaveCount(0);
      await page.locator('details#lists-asked > summary').click();
      const lost = page.locator('details#lists-asked tbody tr[data-ls="not-shown"]');
      await expect(lost).toHaveCount(1);
      await expect(lost).toContainText('Soil, coldest month');
      await expect(lost).toContainText('not shown: this page has no "How cold it gets" section, where it would stand');
    });

    test(`r297s 3b: the cold line stands in "How cold it gets" where the page draws it @phone`, async ({ page, request }) => {
      // A page with the section: the line is in the HTML as sent, inside the section, after its figures, and its line of the closed list says taken.
      const sent = await (await request.get(COLD_PATH)).text();
      expect(sent).toContain(`id="${COLD}"`);
      await page.goto(COLD_PATH); await ready(page);
      const at = await page.evaluate((id) => {
        const line = document.getElementById(id)!, wrap = line.closest<HTMLElement>('.spotcold');
        const fold = line.closest('[data-fold="s-cold"]');
        return { ls: line.getAttribute('data-ls'), units: wrap?.dataset.units ?? null, inFold: !!fold, afterFigures: !!wrap?.previousElementSibling, text: (line.textContent ?? '').replace(/\u00a0/g, ' ') };
      }, COLD);
      expect({ ...at, text: '' }).toEqual({ ls: 'taken', units: 'metric', inFold: true, afterFigures: true, text: '' });
      expect(at.text).toContain('Soil, coldest month median 9.6 °C49.3 °F across its 31 places');
      await page.locator('details#lists-asked > summary').click();
      const taken = page.locator('details#lists-asked tbody tr[data-ls="taken"]');
      await expect(taken).toHaveCount(2); // the soil's line, and round 418's test-flora
      await expect(taken.first()).toContainText('Soil, coldest month');
    });

    test(`r297s 3c: the cold line in the reader's unit @phone`, async ({ browser }) => {
      // °C before any script, °F for a reader whose cookie says so.
      for (const [js, cookie, shown, hidden] of [[false, null, '.ls-c', '.ls-f'], [true, null, '.ls-c', '.ls-f'], [true, 'us', '.ls-f', '.ls-c']] as const) {
        // The context with no script takes no stored state: Firefox never returns from newContext when the config's
        // stored sections are set in one (helpers/folds.ts, NO_STATE; round 265). That was this test's 30 s in Firefox
        // on 18 December 2026, at both widths, while the other four engines passed. Without script the page is as
        // served, every section open, so nothing is opened by the test there.
        const ctx = await browser.newContext({ javaScriptEnabled: js, viewport: { width, height: 900 }, serviceWorkers: 'block', ...(js ? {} : { storageState: NO_STATE }) });
        if (cookie) await ctx.addCookies([{ name: 'cultifolio.units', value: cookie, url: test.info().project.use.baseURL ?? 'http://127.0.0.1' }]);
        const p = await ctx.newPage();
        await p.goto(COLD_PATH);
        if (js) await ready(p);
        const line = p.locator(`#${COLD}`);
        if (js) await line.evaluate((e) => { e.closest('details')?.setAttribute('open', ''); });
        await expect(line.locator(shown), `js ${js}, cookie ${cookie}`).toBeVisible();
        await expect(line.locator(hidden), `js ${js}, cookie ${cookie}`).toBeHidden();
        await ctx.close();
      }
    });

    test(`r297s 4: nothing moves once drawn @phone`, chromiumOnly(SHIFT_WHY), async ({ page }) => {
      await page.addInitScript(() => {
        (window as unknown as { __shifts: string[] }).__shifts = [];
        new PerformanceObserver((l) => {
          for (const e of l.getEntries() as unknown as Array<{ hadRecentInput: boolean; value: number; sources?: Array<{ node?: Node }> }>) {
            if (e.hadRecentInput) continue;
            for (const s of e.sources ?? []) { const n = s.node as Element | undefined; (window as unknown as { __shifts: string[] }).__shifts.push(n && 'closest' in n ? (n.closest('[id^="ls-"], #lists-asked, [data-fold="s-ground"], .spotcold')?.id || n.id || n.tagName) : 'text'); }
          }
        }).observe({ type: 'layout-shift', buffered: true });
      });
      await page.goto(PATH); await ready(page);
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); // the last frame's entries
      const shifts = await page.evaluate(() => (window as unknown as { __shifts: string[] }).__shifts);
      for (const id of [...Object.values(IDS), 'lists-asked', 's-ground']) expect(shifts, id).not.toContain(id);
    });

    // r69p's press of "Lists asked for this page" is tests/e2e/r69p-disclosure.spec.ts's, on this page (species-unchecked).
  });
}
