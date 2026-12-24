/**
 * Round sixty-seven, the harness (triage-66 H5; R45-27, IND's single-click note): the disclosures the suite opens through
 * `openDisclosure`, opened here with ONE press each, as a person taps them, and what that press did is checked: the
 * summary did not move between the press and the release, one click and one toggle followed, and it is open. The helper
 * presses again when a first press misses (and now records it); this check never does, so a missed tap fails here.
 *
 * And the move a missed tap is blamed on (S-E2, E's finding 2): the add form's "Use my own number" and Add stay where
 * they are while the name check answers late, read frame by frame (tests/e2e/helpers/positions.ts), which works in
 * every engine. That one passes once P's P10 (the name check's line reserved) is merged; on the base the summary moves
 * by up to 120 px.
 *
 * No Chromium-only feature is used: these run in WebKit and Firefox when they are named, and the add form's on the
 * phones (`@phone`).
 */
import { test, expect, type Page } from '@playwright/test';
import { goneQuiet } from './helpers/settled';
import { pressOnce, expectOneTap } from './helpers/disclosure';
import { startPositions, positionMoves } from './helpers/positions';

// No service worker: in Safari's engine a page the worker controls sends its requests past `page.route`, and the late
// name check below is a route.
test.use({ serviceWorkers: 'block' });

async function ready(p: Page) { await p.locator('html[data-ready]').waitFor({ state: 'attached' }); }

// One press, one click, one toggle, the summary still (helpers/disclosure.ts `expectOneTap`; a release the engine lost
// is told apart from a missed tap there, helpers/press-kind.ts).
const oneTap = expectOneTap;

test('r67h disclosure 1: the import\'s "paste the sheet\'s text" opens on one press', async ({ page }) => {
  await page.goto('/plants/import'); await ready(page);
  await page.click('#imp-mode-csv');
  oneTap(await pressOnce(page, '#imp-csv-paste-box'));
  await expect(page.locator('#imp-csv-text')).toBeVisible();
});

test('r67h disclosure 2: the add form\'s "Use my own number" opens on one press after the name is typed and left (smoke 901\'s steps) @phone', async ({ page }) => {
  await page.goto('/plants/new'); await ready(page);
  await page.fill('#species-name', 'Copiapoa cinerea');
  await page.locator('#species-name').blur();
  oneTap(await pressOnce(page, 'details.own'));
  await expect(page.locator('#f-own')).toBeVisible();
});

test('r67h disclosure 3: the add form\'s "More details" opens on one press (r60-grow\'s price) @phone', async ({ page }) => {
  await page.goto('/plants/new?species=Copiapoa%20cinerea&key=5384013'); await ready(page);
  // The link's key is checked against the reference after the page is drawn, and its answer redraws the name's line: in
  // WebKit on the owner's PC the summary moved between the press and the release (round seventy-seven). The answer is
  // waited for first; a late answer is disclosure 4's subject.
  await expect(page.locator('.picker .pill.ok')).toContainText('matched to the reference', { timeout: 15_000 });
  oneTap(await pressOnce(page, 'details.moredetails'));
  await expect(page.locator('#f-price')).toBeVisible();
});

test('r67h disclosure 4: "Use my own number" and Add stay put while the name check answers late, on the phone\'s page (S-E2; passes with P10) @phone', async ({ page }) => {
  // The reference's search and the name service held back as E's probe held them (1.2 s and 1.5 s): the answer lands
  // after the field is left, which is when a person reaches for the summary.
  await page.route('**/api/names**', async (r) => { await new Promise((res) => setTimeout(res, 1500)); await r.continue(); });
  await page.route('**/api/search**', async (r) => { await new Promise((res) => setTimeout(res, 1200)); await r.continue(); });
  await page.setViewportSize({ width: 390, height: 664 });
  await page.goto('/plants/new'); await ready(page);
  await page.fill('#species-name', 'Copiapoa cinerea');
  // The page's typefaces in before the recording starts (round seventy; triage-69 P3, R47-20: flaky in phone-WebKit). The
  // move this test is about is the name check's; a face landing in the window moves every line by its own metrics, and
  // that is r63u-fonts' to judge. Measured in Chromium at 390 px, with the two answers in all four orders, nothing moved;
  // what the WebKit failure was is recorded below for the owner's run.
  const fontsAtStart = await page.evaluate(async () => { const before = document.fonts.status; await document.fonts.ready; return before; });
  await startPositions(page, ['details.own > summary', 'form button[type="submit"]']);
  // Where they stand before the answers is read, then the answers' own words are waited for, then the page quiet with two
  // frames more. Round 390: `goneQuiet` counts the requests begun after it is called, so with the checks already out it could
  // end before their answers; and how many frames were drawn by then (four, on a busy runner in WebKit) said how fast the
  // machine was, not that the answer had been seen.
  const framesRead = () => page.evaluate(() => (window as unknown as { __pos: { frames: number } }).__pos.frames);
  await expect.poll(framesRead, { message: 'a frame was read before the answers' }).toBeGreaterThan(0);
  await expect(page.locator('.picker .pill.ok')).toHaveCount(0);
  await page.locator('#species-name').blur();
  await expect(page.locator('.picker .pill.ok')).toContainText('matched to the reference', { timeout: 15_000 });
  const atAnswer = await framesRead();
  await goneQuiet(page);
  const { moves, frames } = await positionMoves(page);
  expect(frames, 'frames were read after the answer was drawn').toBeGreaterThan(atAnswer);
  // What a failure needs to be read where only WebKit fails: the words under the field, the room kept for them and the
  // room they took, and the fonts' state when the recording began.
  const room = await page.evaluate(() => { const st = document.querySelector('.picker .status') as HTMLElement | null; return st ? { words: st.innerText.replace(/\s+/g, ' ').trim(), height: Math.round(st.getBoundingClientRect().height), kept: getComputedStyle(st).minHeight } : null; });
  if (moves.length) test.info().annotations.push({ type: 'moves', description: JSON.stringify({ moves, room, fontsAtStart }) });
  expect(moves, JSON.stringify({ room, fontsAtStart })).toEqual([]);
  // and a press now still opens it
  oneTap(await pressOnce(page, 'details.own'));
});
