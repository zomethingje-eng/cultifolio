/**
 * Round 229 (docs/REVIEW-ROUND-229.md; docs/GATE-FAILURES.md): the one wait for a plant's address after Add, the guard
 * for "Adding… held past 5 s", seen twice (merge6's whole gate, round 223's four; smoke-2 in round 225's run, Firefox).
 *
 * Measured (tests/e2e/r229m-add-time.spec.ts, scripts/dev/r229-add-time.mjs; 20 Adds an engine and case beside smoke-1
 * and smoke-3 at the gate's two workers, on main 6b516c2 and on merge7, 240 in all): Add waits for the reference to
 * confirm the link's key (the corpus, then the species' sheet: "Checking the name…"), then writes the plant (two
 * transactions) and opens its page. The worst from the press to the address was 3.4 s (WebKit, the reference cut; 3.1 s
 * in Chromium, 2.9 s in Firefox), mostly the check; the writes tens of ms in Chromium and Firefox and 1.3 s in this WebKit;
 * the push of the address under 0.7 s. Every step is honest, and a visitor sees which one it is in. What passed 5 s in
 * the gates was the sum under load, which Playwright's default of 5 s for an expect did not allow for.
 *
 * So every test that waits on the address after Add waits here. `ADD_WAIT` is 10 s, about three times the worst measured
 * (the coordinator's: it still catches a real slowing that a longer wait would hide). An Add that takes over 5 s is logged
 * ("r229 slow Add"), so a slowing shows in a gate's log before it fails. When the wait runs out, the failure says what
 * the form was doing: its status line, the button's words, any write error and the picker's line, so a next sighting names
 * its step, not a pattern that did not match.
 */
import { test, expect, type Page, type Locator } from '@playwright/test';

/** The wait for the plant's address after Add: about three times the worst measured under the gate's load, 3.4 s (above). */
export const ADD_WAIT = 10_000;
/** Over this, an Add that arrives is logged: Playwright's own default, which the two sightings passed. */
export const ADD_SLOW = 5_000;
const PLANT = /\/plants\/\d{4}-\d{4}$/;

/** Wait for the plant's page after an Add already pressed (at `since`, by default now); log it over 5 s, and on a timeout say what the form was doing. */
export async function waitAdded(p: Page, since = Date.now()): Promise<void> {
  try {
    await p.waitForURL(PLANT, { timeout: Math.max(1, ADD_WAIT - (Date.now() - since)) });
  } catch (e) {
    const form = await p.evaluate(() => ({
      at: location.pathname + location.search,
      status: document.querySelector('form [role=status]')?.textContent?.trim() || null,
      button: document.querySelector('form button.add')?.textContent?.trim() || null,
      error: document.querySelector('#write-error')?.textContent?.trim() || null,
      hint: document.querySelector('.picker .hint')?.textContent?.trim().slice(0, 160) || null
    })).catch(() => null);
    throw new Error(`No plant's address ${ADD_WAIT / 1000} s after Add; the form: ${JSON.stringify(form)}. ${e instanceof Error ? e.message.split('\n')[0] : ''}`);
  }
  const took = Date.now() - since;
  if (took > ADD_SLOW) {
    const t = test.info();
    console.log(`r229 slow Add: ${(took / 1000).toFixed(1)} s from the press to the plant's address, over ${ADD_SLOW / 1000} s, in "${t.title}" [${t.project.name}]`);
  }
  await expect(p).toHaveURL(PLANT); // already there: said in the report as the other waits are
}

/** Press Add (by default the form's own button) and wait for the plant's page (`waitAdded`), timed from the press. */
export async function addAndWait(p: Page, press?: (() => Promise<unknown>) | Locator): Promise<void> {
  const since = Date.now();
  if (!press) await p.locator('form button.add').click();
  else if (typeof press === 'function') await press();
  else await press.click();
  await waitAdded(p, since);
}
