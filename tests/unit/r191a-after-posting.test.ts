/**
 * r191a: after posting, the rules beneath it (round 191; the review hand-off's 65.9, 65.11, 65.12, 65.17, 65.18, 65.19,
 * 65.21, 65.22, 65.27).
 *
 * 1. The growers' lists are paged at 50: `?page=` read as a whole number from 1, past the last read as the last.
 * 2. The all-reports page reads only the objects of the page's reports for newest and oldest, is counted under the
 *    `render` limit, counts the species it could not read and says so, and never says "No reports yet" when none
 *    answered (rule 2).
 * 3. A report copied as text carries the grower's name, the licence, the days and the address (rule 4, rule 7).
 * 4. A guide may name where it was first published (`source`), 200 characters at most, shown on its page.
 * 5. A report from memory is kept on the device with its species, so My reports lists it and it can be changed or
 *    withdrawn without a plant; /growers offers writing one from memory, and My reports is reached from it and Settings.
 *
 * On 91563a7 + e231f7e: 1 FAILED (src/lib/growers/paging.ts did not exist; every card on one page); 2 FAILED (every
 * species object read for every page, counted under no limit; a species not answering dropped without a word); 3 FAILED (no reportText); 4
 * FAILED ("source is not a field a guide's head holds"); 5 FAILED (a memory report was kept nowhere; no /growers/mine).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { PAGE_SIZE, pageOf, pageParam } from '../../src/lib/growers/paging';
import { reportText } from '../../src/lib/growers/card';
import { readGuide } from '../../src/lib/growers/guide';
import { REPORT_FORMAT, type Report } from '../../src/lib/growers/report';

const src = (p: string) => readFileSync(p, 'utf8');
const t = (c: number) => `${c} °C`;

describe('1. paged at 50', () => {
  it('reads ?page= as a whole number from 1', () => {
    expect(PAGE_SIZE).toBe(50);
    expect(pageParam(null)).toBe(1);
    expect(pageParam('3')).toBe(3);
    for (const v of ['0', '-2', '1.5', 'x', '', '1e9']) expect(pageParam(v)).toBe(1);
  });
  it('gives one page, the last past the end, and at least one page', () => {
    const items = Array.from({ length: 120 }, (_, i) => i);
    expect(pageOf(items, 1)).toMatchObject({ page: 1, pages: 3 });
    expect(pageOf(items, 1).items).toHaveLength(50);
    expect(pageOf(items, 3).items).toEqual(items.slice(100));
    expect(pageOf(items, 9).page).toBe(3);
    expect(pageOf([], 4)).toEqual({ items: [], page: 1, pages: 1 });
  });
});

describe('2. the all-reports page', () => {
  const s = src('src/routes/growers/reports/+page.server.ts');
  it("reads only the page's objects for newest and oldest", () => {
    expect(s).toMatch(/wholeList \? l\.reports : pageOf\(sortItems\(l\.reports, sort\), page\)\.items/);
  });
  it('is counted under the render limit, as the browse pages are', () => {
    expect(s).toMatch(/await countRender\(platform, getClientAddress\);/);
  });
  it('counts the species it could not read, and says none answered, not none', () => {
    expect(s).toContain('unread');
    const page = src('src/routes/growers/reports/+page.svelte');
    expect(page).toContain('reports-unread');
    expect(page).toContain('reports-unread-all');
    expect(page).toContain('reports-none');
  });
});

describe('3. a report copied as text', () => {
  const r = { format: REPORT_FORMAT, draft: 'dabcdefghjkm', kind: 'growing', basis: 'record', subject: 'plant', species: { key: 'g5384013', name: 'Copiapoa cinerea' },
    written: '2026-12-04', setting: 'greenhouse', hemisphere: 'north', status: { state: 'alive', ageMonths: 36 }, licence: 'CC-BY-4.0', cold: { floorC: 5 }, words: 'Dry from November.' } as unknown as Report;
  it('carries the name, the licence, the days, the words and the address', () => {
    const text = reportText(r, { name: 'A. Grower', posted: '2026-12-01T10:00:00Z', updated: '2026-12-03T09:00:00Z', url: 'https://cultifolio.com/growers/report/r1', temp: t });
    expect(text.split('\n')[0]).toContain('Copiapoa cinerea');
    expect(text).toContain('greenhouse, northern hemisphere');
    expect(text).toContain('Dry from November.');
    expect(text).toContain('© A. Grower, CC BY 4.0 · posted 2026-12-01, updated 2026-12-03 · Cultifolio');
    expect(text.trim().endsWith('https://cultifolio.com/growers/report/r1')).toBe(true);
  });
});

describe('4. a guide names where it was first published', () => {
  const G = (extra: string) => `---\ntitle: T\nby: A. Grower\nwritten: 2026-11-20\ncovers: genus Copiapoa\nsetting: greenhouse\nhemisphere: north\nyears: 6\nlicence: CC-BY-4.0\n${extra}---\n# Water\nLittle.\n`;
  it('takes a source of 200 characters at most', () => {
    const ok = readGuide('g', G('source: first published in the society journal, 2019\n'));
    expect(ok.ok && ok.guide.head.source).toBe('first published in the society journal, 2019');
    expect(readGuide('g', G(`source: ${'x'.repeat(201)}\n`)).ok).toBe(false);
    expect(readGuide('g', G('')).ok && (readGuide('g', G('')) as { guide: { head: { source?: string } } }).guide.head.source).toBeUndefined();
  });
  it('is shown on the guide page and documented for the editor', () => {
    expect(src('src/routes/guides/[name]/+page.svelte')).toContain('guide-source');
    expect(src('guides/README.md')).toContain('`source`');
  });
});

describe('5. a report from memory, kept and found again', () => {
  it('is kept on the device with its species, and My reports lists it', () => {
    const form = src('src/lib/growers/ReportForm.svelte');
    expect(form).toMatch(/report-mem-/);
    expect(existsSync('src/routes/growers/mine/+page.svelte')).toBe(true);
    expect(src('src/routes/growers/mine/+page.svelte')).toContain("settingsWith('report-')");
  });
  it('/growers offers writing one, and Settings reaches My reports', () => {
    const g = src('src/routes/growers/+page.svelte');
    expect(g).toContain('growers-write');
    expect(src('src/lib/growers/SpeciesForReport.svelte')).toContain('growers-memory'); // round 424: the box is its own component
    expect(src('src/routes/settings/+page.svelte')).toContain('settings-my-reports');
  });
});
