import type { Page } from '@playwright/test';
import { inject, type Row } from './inject';

/**
 * A watering rhythm set on every plant the page's collection holds, as a grower sets one on a plant's page (round 175;
 * the review hand-off's 66). Since round 175 the app sets none, and a plant with no rhythm is never due; the tests written
 * for Today's lists before then counted on the 21 days every plant had. They now set the rhythm they relied on, so each
 * still proves what it was written for. The rows go in as another device's changes (`inject`); the page is then loaded
 * again by the test.
 */
export async function rhythmForAll(page: Page, days = 21): Promise<number> {
  const ids = await page.evaluate(async () => {
    const d = await new Promise<IDBDatabase>((res, rej) => { const r = indexedDB.open('cultifolio'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const all = await new Promise<Array<{ kind: string; id: string }>>((res) => { const r = d.transaction('changes').objectStore('changes').getAll(); r.onsuccess = () => res(r.result as Array<{ kind: string; id: string }>); });
    d.close();
    return [...new Set(all.filter((c) => c.kind === 'accession').map((c) => c.id))];
  });
  const rows: Row[] = ids.map((id) => ['accession', id, 'waterDays', days]);
  if (rows.length) await inject(page, rows, Date.now(), 'r175rhythmaaaaaa');
  return rows.length;
}
