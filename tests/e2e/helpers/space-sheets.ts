import type { Page } from '@playwright/test';
import { bucketOf } from '../../../src/lib/core/bucket';

/** One made-up species' sheet (round 378): a year of nights with a coldest month, and the yearly lows and their span where given. */
export function sheet(name: string, o: { year?: number; month?: number; span?: [number, number]; dark?: number; land?: number; day?: string } = {}) {
  const slug = name.toLowerCase().replace(/ /g, '-'), month = o.month ?? 9, dark = o.dark ?? 20;
  return {
    key: `t-${slug}`, slug, name: { scientific: name, family: 'Testaceae' }, centroid: { lat: -25 }, habitatLat: -25,
    climate: {
      status: 'ok', cells: 3, records: 30, at: { lat: -25 },
      months: Array.from({ length: 12 }, (_, i) => ({ tmax: 24, tmin: i === 6 ? month : month + 4, tmean: 17, precipMm: 20, dli: i === 5 ? dark : dark + 12 })),
      p10: [], p90: [],
      ...(o.year != null ? { extremes: { years: 40, days: 14600, minAbs: o.year - 4, minP01: o.year, minP05: o.year + 1, maxAbs: 38, maxP99: 35, frostDaysPerYear: 0, frostNights: 0, lapseAppliedM: 0, lows: { from: 1984, t: Array(40).fill(o.year) } } } : {}),
      ...(o.span ? { alike: { squares: 6, read: 6, lo: o.span[0], hi: o.span[1] } } : {}), ...(o.land != null ? { landFraction: o.land } : {})
    },
    src: { normals: 'CHELSA V2.1 1981–2010 climatology', extremes: 'NASA POWER (MERRA-2) daily 1984–2024', climateDay: '2026-12-01', extremesDay: o.day ?? '2026-12-02' }
  };
}
/** The hash groups' sheets answered with these species added, each in its own group; `gate` holds every answer until it settles. */
export async function serveSheets(page: Page, sheets: Array<ReturnType<typeof sheet>>, gate: Promise<void> = Promise.resolve()) {
  await page.route('**/api/sheets**', async (route) => {
    const q = new URL(route.request().url()).searchParams;
    const r = await route.fetch();
    await gate;
    const had = (await r.json()) as Array<{ slug: string }>;
    const mine = sheets.filter((s) => bucketOf(s.slug, Number(q.get('n'))) === q.get('b'));
    await route.fulfill({ response: r, json: [...had.filter((s) => !mine.some((m) => m.slug === s.slug)), ...mine] }).catch(() => undefined);
  });
}
