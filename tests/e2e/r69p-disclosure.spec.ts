/**
 * Round sixty-nine, agent P (triage-68 P5, R46-31): every `<details>` in the source opened with ONE press, as a person
 * taps it, and what the press did checked as r67h-disclosure checks its three (the summary did not move between the press
 * and the release, one click and one toggle followed, and it is open). The list is tests/e2e/helpers/disclosure-list.ts,
 * which a unit test holds to the source; each page and state is set up here, once per page, and its disclosures are
 * pressed in turn. On the base 22 of the 25 were pressed by no test (and the list did not exist).
 */
import { test, expect, type Page } from '@playwright/test';
import { pressOnce, expectOneTap } from './helpers/disclosure';
import { DISCLOSURES, type Disclosure } from './helpers/disclosure-list';
import { inject, injectChanges, type Row } from './helpers/inject';
import { fromAddress } from './helpers/address';
import { allOpen } from './helpers/folds';

// Round 265: this file reads the long species page; on a phone every section starts open (helpers/folds.ts).
test.beforeEach(async ({ context }) => allOpen(context));

test.use({ serviceWorkers: 'block' });
test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => { try { sessionStorage.setItem('cultifolio.backupNudgeHidden', '1'); } catch { /* fine */ } });
});

async function ready(p: Page) { await p.locator('html[data-ready]').waitFor({ state: 'attached' }); }
// One press, one click, one toggle, the summary still (helpers/disclosure.ts `expectOneTap`; a release the engine lost
// is told apart from a missed tap there, helpers/press-kind.ts).
const oneTap = expectOneTap;
const plant = (id: string, no: string, extra: Record<string, unknown> = {}): Row[] => [
  ['accession', id, 'acc', no], ['accession', id, 'taxonName', 'Copiapoa cinerea'], ['accession', id, 'taxonKey', 5384013], ['accession', id, 'status', 'growing'], ['accession', id, 'nameKind', 'species'],
  ...Object.entries(extra).map(([f, v]) => ['accession', id, f, v] as Row)
];
const HOUR = 3_600_000;
const days = [{ date: '2026-11-02', tmin: 8, tmax: 15, precipMm: 0, steps: 24 }, { date: '2026-11-03', tmin: 9, tmax: 14, precipMm: 0, steps: 24 }];
const forecast = (alertsStatus: string) => JSON.stringify({ lat: 40.38, lon: -80.05, forecast: { source: 'met.no', fetched: '2026-11-01T00:00:00Z', days, hoursCovered: 48, offsetH: -5 }, alerts: [], alertsStatus, risk: { level: 'none', text: 'No frost in the next 48 hours of forecast; coldest 8 °C (MET Norway).' }, attribution: ['Forecast data from MET Norway (CC BY 4.0)', 'Alerts: NOAA National Weather Service'] });

/** Each page and the state its disclosures need; the page they are pressed on is returned. */
const setups: Record<string, (page: Page) => Promise<Page>> = {
  settings: async (page) => { await page.goto('/settings'); await ready(page); return page; },
  changes: async (page) => { await page.goto('/changes'); await ready(page); return page; }, // round 405
  menu: async (page) => { await page.goto('/about/how'); await ready(page); await page.getByRole('button', { name: 'More menu' }).click(); await expect(page.locator('#menu')).toBeVisible(); return page; }, // round 450
  front: async (page) => { await page.goto('/'); await ready(page); return page; }, // round 450
  'species-phone': async (page) => { await page.setViewportSize({ width: 390, height: 844 }); await page.goto('/species/copiapoa-cinerea'); await ready(page); await page.locator('#set-beside details').evaluate((d) => { (d as HTMLDetailsElement).open = false; }); return page; }, // round 450: the comparison's button, drawn at 700 px and under
  how: async (page) => { await page.goto('/about/how'); await ready(page); return page; },
  privacy: async (page) => { await page.goto('/about/privacy'); await ready(page); return page; }, // round 260
  species: async (page) => { await page.goto('/species/copiapoa-cinerea'); await ready(page); return page; },
  'browse-phone': async (page) => { await page.setViewportSize({ width: 390, height: 844 }); await page.goto('/browse'); await ready(page); return page; }, // round 332: the order's fold is drawn under 900 px
  // Round 210: the rule-read cards inside their fold, opened first.
  'species-byrule': async (page) => { await page.goto('/species/copiapoa-cinerea'); await ready(page); await page.locator('details#year-by-rule > summary').click(); await expect(page.locator('details#year-by-rule')).toHaveAttribute('open', ''); return page; },
  // The folded names line is the phone's: drawn at 640 px and under (round eighty-five, E), so the desktop project narrows to 390.
  compare: async (page) => { await page.goto('/compare?s=copiapoa-cinerea,copiapoa-humilis'); await ready(page); return page; }, // round 370
  write: async (page) => { await page.goto('/growers/write?species=copiapoa-cinerea'); await ready(page); return page; }, // round 406
  formats: async (page) => { await page.goto('/about/formats'); await ready(page); return page; },
  // A page without GBIF's records: the reason under the name behind "Why" (round eighty-four, E; the merge adds it here).
  'species-unchecked': async (page) => { await page.goto('/species/hesperocyparis-lusitanica'); await ready(page); return page; },
  add: async (page) => { await page.goto('/plants/new?species=Copiapoa%20cinerea&key=5384013'); await ready(page); return page; },
  'batch-new': async (page) => { await page.goto('/propagation/new'); await ready(page); return page; },
  import: async (page) => { await page.goto('/plants/import'); await ready(page); await page.click('#imp-mode-csv'); return page; },
  'import-sheet': async (page) => { // round 393: a sheet read, and reviewed
    await page.goto('/plants/import'); await ready(page); await page.click('#imp-mode-csv');
    await page.locator('#imp-file').setInputFiles({ name: 'p.csv', mimeType: 'text/csv', buffer: Buffer.from('Name,Pot\nCopiapoa cinerea,9 cm\nCopiapoa humilis,\n') });
    await page.click('#imp-check'); await expect(page.locator('#imp-columns')).toBeVisible();
    return page;
  },
  regions: async (page) => { await page.goto('/region'); await ready(page); return page; },
  'regions-list': async (page) => {
    await setups.regions(page);
    await page.locator('details.wherelist').evaluate((d) => { (d as HTMLDetailsElement).open = true; });
    return page;
  },
  // Round 204: a genus page's lens, for a collection with a plant growing.
  lens: async (page) => {
    await page.goto('/plants'); await ready(page);
    await inject(page, [['accession', 'dl1', 'acc', '2026-0001'], ['accession', 'dl1', 'taxonName', 'Copiapoa cinerea'], ['accession', 'dl1', 'status', 'growing']], Date.now() - HOUR);
    await page.goto('/genus/copiapoa'); await ready(page);
    await page.locator('section.lens:not([aria-busy])').waitFor();
    return page;
  },
  plant: async (page) => {
    await page.goto('/plants'); await ready(page);
    await inject(page, [['location', 'dlg', 'name', 'Greenhouse'], ['location', 'dlg', 'type', 'greenhouse'], ...plant('dp1', '2026-0001', { notes: 'Repotted in spring.', locationId: 'dlg' })], Date.now() - 2 * HOUR, 'abcdefabcdef0000');
    // Another device's edit made without seeing that text: the earlier one is "replaced".
    await inject(page, [['accession', 'dp1', 'notes', 'Moved to the top shelf.']], Date.now() - HOUR, 'fedcbafedcba0000');
    await page.goto('/plants/dp1'); await ready(page);
    return page;
  },
  // Round 136: the notes folded to one line, opened to reach the replaced note inside them.
  'plant-notes': async (page) => {
    await setups.plant(page);
    await page.locator('details#plant-notes').evaluate((d) => { (d as HTMLDetailsElement).open = true; });
    return page;
  },
  'plant-habitat': async (page) => {
    await setups.plant(page);
    await page.locator('#habitat').evaluate((d) => { (d as HTMLDetailsElement).open = true; });
    return page;
  },
  // Round 181 (75.12): the Edit form's Collector's record, folded while none of its fields is filled.
  'plant-edit': async (page) => {
    await setups.plant(page);
    await page.locator('.idcard .cardmenu > button').click();
    await page.locator('#card-menu').getByRole('menuitem', { name: 'Edit', exact: true }).click();
    return page;
  },
  plants: async (page) => {
    await page.goto('/plants'); await ready(page);
    await inject(page, plant('dp2', '2026-0002', { price: '£12', acquired: `${new Date().getFullYear()}-03-01` }), Date.now() - HOUR);
    await page.goto('/plants'); await ready(page);
    return page;
  },
  // Round 209: My plants with two plants, in the table: the filters' fold and the table's columns.
  'plants-table': async (page) => {
    await page.goto('/plants'); await ready(page);
    await inject(page, [...plant('dp3', '2026-0003', {}), ...plant('dp4', '2026-0004', {})], Date.now() - HOUR);
    await page.goto('/plants'); await ready(page);
    await page.getByRole('button', { name: 'Table' }).click();
    return page;
  },
  parked: async (page) => {
    // A record whose missing fields are all parked (as r62l's clock 3): its page says "Parked", with Why?.
    await page.goto('/plants'); await ready(page);
    const W = 'abcdefabcdef0000';
    const far = Date.now() + 365 * 86_400_000;
    const at = (i: number) => `${String(far).padStart(13, '0')}-${i.toString(16).padStart(4, '0')}-${W}`;
    const made = [['acc', '2026-0003'], ['taxonName', 'Copiapoa cinerea'], ['status', 'growing']].map(([field, value], i) => ({ t: at(i), kind: 'accession', id: 'dp3', field, value }));
    // An edit placed past the creation's stamp (marked), made after the clock was put right: the record is there, its fields parked.
    const edit = { t: `${String(far).padStart(13, '0')}-800003-${W}`, kind: 'accession', id: 'dp3', field: 'notes', value: 'repotted' };
    await injectChanges(page, [...made, edit], made.map((c) => c.t));
    await page.goto('/plants/dp3'); await ready(page);
    return page;
  },
  today: async (page) => {
    // The NWS did not answer: the nights, folded, hold the alerts' "not checked".
    await page.context().route(/\/api\/forecast/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: forecast('unanswered') }));
    await page.goto('/plants'); await ready(page);
    await page.evaluate(() => localStorage.setItem('cultifolio.frost.site', JSON.stringify({ lat: 40.38, lon: -80.05 })));
    // A rhythm set: since round 175 the calendar is offered only for rhythms the grower set.
    await inject(page, plant('dp4', '2026-0004', { acquired: '2026-01-01', waterDays: 7 }), Date.now() - 40 * 86_400_000);
    await page.goto('/today'); await ready(page);
    await expect(page.locator('#frost details.nights')).toBeVisible({ timeout: 15_000 });
    return page;
  },
  backup: async (page) => {
    // A backup made on one device, opened on another that holds a different plant: the file adds a plant here, and
    // "What's in the file" lists it.
    await page.goto('/plants'); await ready(page);
    await inject(page, [...plant('dp5', '2026-0005'), ['taxon', 'copiapoa-cinerea', 'name', 'Copiapoa cinerea'], ['taxon', 'copiapoa-cinerea', 'myNotes', 'Flowers in March here.']], Date.now() - HOUR);
    await page.goto('/backup'); await ready(page);
    const dl = page.waitForEvent('download');
    await page.click('#bk-export');
    const path = await (await dl).path();
    const other = await page.context().browser()!.newContext({ serviceWorkers: 'block' });
    const b = await other.newPage();
    await b.goto('/plants'); await ready(b);
    await inject(b, [['accession', 'dq1', 'acc', '2026-0001'], ['accession', 'dq1', 'taxonName', 'Aloe vera'], ['accession', 'dq1', 'status', 'growing']], Date.now() - HOUR, 'fedcbafedcba0000');
    await b.goto('/backup'); await ready(b);
    await b.locator('#bk-file').setInputFiles(path!);
    await expect(b.locator('#bk-preview')).toBeVisible({ timeout: 15_000 });
    return b;
  },
  sync: async (page) => {
    // A vault made here, then a listing the server fails: the card says so, and the engine's words are one tap away.
    await fromAddress(page);
    await page.goto('/sync'); await ready(page);
    await page.click('#sync-start');
    const key = (await page.locator('#vault-key').textContent())!.trim();
    await page.fill('#key-typeback', key.slice(-5).toLowerCase());
    await page.click('#sync-create');
    await expect(page.locator('.card', { hasText: 'Status' })).toContainText('Synced', { timeout: 20_000 });
    await page.route(/\/api\/sync\/log\?vault=[^&]+&/, (r) => (r.request().method() === 'GET' ? r.fulfill({ status: 500, contentType: 'application/json', body: '{"message":"Internal Error"}' }) : r.fallback()));
    await page.reload(); await ready(page);
    await expect(page.locator('#sync-error-detail')).toBeVisible({ timeout: 20_000 });
    return page;
  }
};

const byPage: Record<string, Disclosure[]> = {};
for (const d of DISCLOSURES) if (!d.unreached) (byPage[d.at] ??= []).push(d);

for (const [at, list] of Object.entries(byPage)) {
  test(`r69p P5: on ${at}, each disclosure opens on one press (${list.map((d) => d.sel).join(', ')}) @phone`, async ({ page }) => {
    test.setTimeout(90_000);
    const p = await setups[at](page);
    for (const d of list) {
      await expect(p.locator(d.sel), `${d.file} ${d.cls}`).toBeVisible({ timeout: 15_000 });
      oneTap(await pressOnce(p, d.sel));
    }
  });
}
