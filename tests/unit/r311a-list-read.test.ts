/**
 * Round 311 (the owner's D52; the coordinator's conditions C1 to C5 of 17 December): every list page that shows habitat
 * figures says, in one line, their sources by name, the span of days its rows were read, and "each species page says its
 * own day". This file proves:
 *
 * 1. C1: an entry's `rd` is the days the species' own source line prints (`sourceLineOf(sixPropsOf(d).src)`), for every
 *    fixture dossier; a pair [first, last] where its sources were read on different days; days since 1 January 2026.
 * 2. C2: a page with no ok habitat climate has no `rd` and is in no span; a list with no habitat figure has no line.
 * 3. C4: a list whose rows include a habitat climate with no `rd` (an index of before) says the day read is not held for
 *    its rows, and gives no span.
 * 4. The line's words, one day and a span.
 * 5. The products: the browse table's column (a pair kept), a card's figures, the index's change check counting the new
 *    field apart (not 73,000 moved pages).
 * 6. HABITAT_PAGES holds every page 'held' but the share card. Each page's line is held as served: browse, the family,
 *    genus and search pages, the genus sheet, the species page's strips, Today, Frost and the labels by r311b; the
 *    growers' tiles by r161a.
 *
 * Before round 311 no list said when its figures were read: `rd`, `spanOf` and `listReadLine` did not exist, and
 * HABITAT_PAGES held eight pages 'not yet' (r309b 3).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { rdOf, rdOfSrc, rdIso, rdDays, rdFaults, spanOf, joinSpans, sheetReadRow, RD_EPOCH } from '$dossier/read-day';
import { sourceLineOf, listReadLine, LIST_SOURCES, NOT_HELD, EACH_PAGE } from '$lib/ui/ref/source-line';
import { sixPropsOf } from '$lib/ui/ref/six-props';
import { HABITAT_PAGES } from '$lib/ui/ref/habitat-pages';
import { browseTableOf, readRowAt } from '$lib/browse/table';
import { figuresOf } from '$dossier/lookups';
import { compareFigures, movesWords } from '../../scripts/index-moves';
import { parseDossier } from '$dossier/schema';
import type { IndexEntry } from '$dossier/index-entry';

const ROOT = resolve('.');
/** The builder as r79f runs it: in a scratch folder, by this checkout's tsx. */
const builder = (cwd: string, ...args: string[]) => spawnSync(process.execPath, ['--import', pathToFileURL(join(ROOT, 'node_modules/tsx/dist/loader.mjs')).href, join(ROOT, 'scripts/build-dossiers.ts'), ...args], { cwd, encoding: 'utf8', env: { ...process.env, TSX_TSCONFIG_PATH: join(ROOT, 'tsconfig.json') } });

const DIR = 'fixtures/dossiers/s/v3';
const dossiers = readdirSync(DIR).filter((f) => /^k\d+\.json$/.test(f)).map((f) => parseDossier(JSON.parse(readFileSync(`${DIR}/${f}`, 'utf8'))));
const day = (iso: string) => iso.slice(0, 10);

describe('r311a 1: rd is the days of the species\' own source line (C1)', () => {
  it('the epoch is 1 January 2026', () => {
    expect(RD_EPOCH).toBe(Date.UTC(2026, 0, 1) / 86_400_000);
    expect(rdIso(0)).toBe('2026-01-01');
    expect(rdIso(353)).toBe('2026-12-20');
  });
  it('for every fixture dossier, rd decodes to the days its line prints', () => {
    let withClimate = 0;
    for (const d of dossiers) {
      const line = sourceLineOf(sixPropsOf(d)?.src);
      const days = [...new Set((line?.parts ?? []).flatMap((p) => (p.day ? [day(p.day)] : [])))].sort();
      const rd = rdOf(d);
      if (!days.length) { expect(rd, d.key).toBeUndefined(); continue; }
      withClimate++;
      const got = Array.isArray(rd) ? [rdIso(rd[0]), rdIso(rd[1])] : [rdIso(rd!)];
      expect(got, d.key).toEqual(days.length === 1 ? days : [days[0], days.at(-1)]);
    }
    expect(withClimate).toBeGreaterThan(0);
  });
  it('a pair where the sources were read on different days', () => {
    const src = { normals: 'CHELSA V2.1 1981–2010', extremes: 'NASA POWER (MERRA-2) daily', climateDay: '2026-10-19T08:00:00Z', extremesDay: '2026-12-17T08:00:00Z' };
    const rd = rdOfSrc(src);
    expect(Array.isArray(rd)).toBe(true);
    expect((rd as number[]).map(rdIso)).toEqual(['2026-10-19', '2026-12-17']);
    expect(rdOfSrc({ ...src, extremesDay: src.climateDay })).toBe(291);
  });
});

describe('r311a 2: no climate, no rd, no line (C2)', () => {
  it('a dossier with no ok climate has no rd', () => {
    for (const d of dossiers.filter((x) => x.climate.status !== 'ok')) expect(rdOf(d), d.key).toBeUndefined();
  });
  it('rows with no habitat climate are in no span; a list of only those draws no line', () => {
    const s = spanOf([{ climate: 'none' }, { climate: 'pending', rd: 5 }, { climate: 'ok', rd: 300 }]);
    expect(s).toEqual({ any: true, held: true, span: { from: '2026-10-28', to: '2026-10-28' } });
    const none = spanOf([{ climate: 'none' }, { climate: 'refused' }]);
    expect(none.any).toBe(false);
    expect(listReadLine(LIST_SOURCES, none)).toBeNull();
    expect(listReadLine(LIST_SOURCES, spanOf([]))).toBeNull();
  });
});

describe('r311a 3a: a row with a climate and no rd is a fault in the index step (condition 1)', () => {
  it('rdFaults names it; a row with no climate, or with rd, is no fault', () => {
    expect(rdFaults([{ key: 'k1', climate: 'ok', rd: 3 }, { key: 'k2', climate: 'ok' }, { key: 'k3', climate: 'none' }, { key: 'k4', climate: 'ok', rd: [1, 2] }])).toEqual(['k2']);
  });
  it('the index step writes rd from rdOf; over a fault it writes nothing and says the count (the builder, run)', () => {
    // The builder's index step over a fixture corpus in a scratch folder (`--fixtures --index`: no lock, nothing read
    // outside the folder). First the fixture's Copiapoa cinerea as committed: the index carries its rd. Then the same page
    // with no day for its climate: the step fails, names it, and the index written before is left as it was.
    const dir = mkdtempSync(join(tmpdir(), 'r311a-fault-'));
    const v3 = join(dir, 'fixtures/dossiers/s/v3');
    mkdirSync(v3, { recursive: true });
    const page = JSON.parse(readFileSync('fixtures/dossiers/s/v3/k2735933.json', 'utf8'));
    writeFileSync(join(v3, 'k2735933.json'), JSON.stringify(page));
    const ok = builder(dir, '--fixtures', '--index');
    expect(ok.status, ok.stderr).toBe(0);
    const index = readFileSync(join(v3, 'index.json'), 'utf8');
    expect((JSON.parse(index) as IndexEntry[]).map((e) => [e.key, e.rd])).toEqual([['k2735933', rdOf(parseDossier(page))]]);
    writeFileSync(join(v3, 'k2735933.json'), JSON.stringify({ ...page, upstream: { ...page.upstream, climate: { status: 'ok' } } }));
    const bad = builder(dir, '--fixtures', '--index');
    expect(bad.status).not.toBe(0);
    expect(bad.stderr).toContain('1 entry has a habitat climate and no day read (rd): k2735933');
    expect(readFileSync(join(v3, 'index.json'), 'utf8')).toBe(index);
  }, 120_000);
  it('no fixture dossier with an ok climate lacks a day, so the fixture\'s index step passes', () => {
    expect(dossiers.filter((d) => d.climate.status === 'ok' && rdOf(d) === undefined).map((d) => d.key)).toEqual([]);
  });
  it('one reader decodes rd (condition 2)', () => {
    expect(rdDays(291)).toEqual({ from: '2026-10-19', to: '2026-10-19' });
    expect(rdDays([291, 350])).toEqual({ from: '2026-10-19', to: '2026-12-17' });
  });
});

describe('r311a 3: an index of before is "not held" (C4)', () => {
  it('one row with a climate and no rd makes the list not held: no span, the interim words', () => {
    const s = spanOf([{ climate: 'ok', rd: 300 }, { climate: 'ok' }]);
    expect(s).toEqual({ any: true, held: false, span: null });
    expect(listReadLine(LIST_SOURCES, s)).toBe(`Habitat figures: CHELSA · NASA POWER · ${NOT_HELD} · ${EACH_PAGE}.`);
    expect(joinSpans([{ from: '2026-10-01', to: '2026-10-02' }, null])).toBeNull();
  });
  it('a sheet written before its src is not held', () => {
    expect(spanOf([sheetReadRow({ climate: { status: 'ok' } })]).held).toBe(false);
  });
});

describe('r311a 4: the line\'s words', () => {
  it('one day, and a span', () => {
    expect(listReadLine(LIST_SOURCES, spanOf([{ climate: 'ok', rd: 291 }]))).toBe('Habitat figures: CHELSA · NASA POWER · read 19 October 2026 · each species page says its own day.');
    expect(listReadLine(LIST_SOURCES, spanOf([{ climate: 'ok', rd: 291 }, { climate: 'ok', rd: [300, 350] }]))).toBe('Habitat figures: CHELSA · NASA POWER · read between 19 October and 17 December 2026 · each species page says its own day.');
  });
});

describe('r311a 5: the products carry rd', () => {
  const e = (key: string, climate: string, rd?: IndexEntry['rd']) => ({ key, slug: key, name: `Aloe ${key}`, family: 'Asphodelaceae', climate, ...(rd !== undefined ? { rd } : {}) }) as unknown as IndexEntry;
  it('the browse table keeps a day, a pair and none', () => {
    const t = browseTableOf([e('k1', 'ok', 291), e('k2', 'ok', [300, 350]), e('k3', 'none'), e('k4', 'ok')]);
    expect([0, 1, 2, 3].map((i) => readRowAt(t, i))).toEqual([{ climate: 'ok', rd: 291 }, { climate: 'ok', rd: [300, 350] }, { climate: 'none' }, { climate: 'ok' }]);
    expect(spanOf([0, 1, 2].map((i) => readRowAt(t, i))).span).toEqual({ from: '2026-10-19', to: '2026-12-17' });
  });
  it('a table written before holds no column: not held', () => {
    const t = browseTableOf([e('k1', 'ok', 291)]);
    delete t.rd; delete t.rdTo;
    expect(spanOf([readRowAt(t, 0)]).held).toBe(false);
  });
  it('a card\'s figures carry rd', () => {
    expect(figuresOf({ rd: [300, 350] } as IndexEntry)).toEqual({ rd: [300, 350] });
    expect(figuresOf({} as IndexEntry)).toEqual({});
  });
  it('the change check counts a field the index before held on no page apart, never as a move', () => {
    const m = compareFigures({ at: 'a', pages: { k1: { name: 'Aloe a' } } }, { at: 'b', pages: { k1: { name: 'Aloe a', rd: 300 } } }, new Set(), new Set());
    expect(m.moved).toEqual([]);
    expect(m.cross).toEqual({});
    expect(m.fresh).toEqual({ rd: 1 });
    const w = movesWords(m, 'a');
    expect(w[0]).toMatch(/^  the change check: 0 pages' own figures moved with no step writing them/);
    expect(w[3]).toBe('  the change check: rd: new to the index on 1 pages (counted, not stopped on)');
    expect(movesWords(compareFigures({ at: 'a', pages: { k1: { name: 'Aloe a' } } }, { at: 'b', pages: { k1: { name: 'Aloe a' } } }, new Set(), new Set()), 'a')).toHaveLength(3);
    const later = compareFigures({ at: 'b', pages: { k1: { name: 'Aloe a', rd: 300 } } }, { at: 'c', pages: { k1: { name: 'Aloe a', rd: 301 } } }, new Set(), new Set());
    expect(later.moved.map((x) => x.fields)).toEqual([['rd']]);
  });
  it('a page whose rd is new AND whose other figure moved is counted as moved (the coordinator\'s condition 3)', () => {
    const m = compareFigures({ at: 'a', pages: { k1: { name: 'Aloe a', low: -2 }, k2: { name: 'Aloe b', low: 1 } } }, { at: 'b', pages: { k1: { name: 'Aloe a', low: -3, rd: 300 }, k2: { name: 'Aloe b', low: 1, rd: 300 } } }, new Set(), new Set());
    expect(m.moved).toEqual([{ key: 'k1', name: 'Aloe a', fields: ['low'] }]);
    expect(m.fresh).toEqual({ rd: 2 });
  });
  it('a field one page of the index before held is not new: on another page it is a move', () => {
    const m = compareFigures({ at: 'a', pages: { k1: { name: 'Aloe a', rd: 300 }, k2: { name: 'Aloe b' } } }, { at: 'b', pages: { k1: { name: 'Aloe a', rd: 300 }, k2: { name: 'Aloe b', rd: 300 } } }, new Set(), new Set());
    expect(m.moved.map((x) => [x.key, x.fields])).toEqual([['k2', ['rd']]]);
    expect(m.fresh).toEqual({});
  });
  it('a field the code does not name as new is a move, however new to the index (a change stamp on a page no step wrote)', () => {
    const m = compareFigures({ at: 'a', pages: { k1: { name: 'Aloe a' } } }, { at: 'b', pages: { k1: { name: 'Aloe a', changed: 20799 } } }, new Set(), new Set());
    expect(m.moved.map((x) => [x.key, x.fields])).toEqual([['k1', ['changed']]]);
    expect(m.fresh).toEqual({});
  });
});

describe('r311a 6: the page list', () => {
  it('every page held but the share card', () => {
    for (const [k, v] of Object.entries(HABITAT_PAGES)) expect(v.state, k).toBe(k === 'share' ? 'no figure' : 'held');
  });
});
