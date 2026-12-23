import type { BrowserContext } from '@playwright/test';

/**
 * A reader who has said which hemisphere they grow in, as Settings or a page's own question keeps it (round 380; the
 * reviewer's reply 91): until then a test that said nothing was read as northern, and the tests of moved months stood on
 * that. Set before the page's scripts run, once a tab, so a test that changes it is not overruled on its next page; the
 * cookie is the one those pages write, so a species page is drawn in the reader's months from the server.
 */
export async function growsIn(context: BrowserContext, side: 'n' | 's', baseURL?: string): Promise<void> {
  await context.addInitScript((s) => {
    try { if (!sessionStorage.getItem('test-hemi')) { sessionStorage.setItem('test-hemi', '1'); localStorage.setItem('cultifolio.hemisphere', s); } } catch { /* a page with no storage */ }
  }, side);
  if (baseURL) await context.addCookies([{ name: 'cultifolio.hemi', value: side, url: `${baseURL}/species` }]);
}
