// Round 265 (UX-3's round 109): a species page's sections fold on a phone. A test written for the long page records every
// section as opened on the device before the page loads, so the page is drawn as it was; the folds themselves are r265b's.
import type { BrowserContext, Page } from '@playwright/test';

export const ALL_SECTIONS = ['s-summary', 's-cold', 's-climate', 's-habitat', 's-cultivation', 's-growers', 's-published', 's-photos', 's-related', 's-registers', 's-research', 's-facts', 'set-beside']; // round 450: the comparison's box folds on a phone too

export async function allOpen(target: Page | BrowserContext): Promise<void> {
  await target.addInitScript((ids) => {
    try {
      localStorage.setItem('cultifolio.openSections', JSON.stringify(ids));
    } catch {
      /* a page with no storage: nothing to keep */
    }
  }, ALL_SECTIONS);
}

/** A context with JavaScript off keeps nothing: the folds are a script's and do not close, and Firefox times out setting
 * the config's stored sections in such a context (round 265, the third gate's r208b 8 and r77c). */
export const NO_STATE = { cookies: [], origins: [] };
