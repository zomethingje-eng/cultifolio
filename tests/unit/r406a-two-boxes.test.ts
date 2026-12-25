/**
 * Round 406 (Design's reply 22, items 1 and 2; docs/REVIEW-ROUND-406.md): a report's two texts, how long the plant has
 * stood in its setting, and the title that joins the two only where the grower said so.
 *
 * 1. What is stored: format 4 holds `wrong` beside `words`, and `stoodMonths`; each is optional and checked; a report of
 *    formats 1 to 3, as stored or as an older page still posts it, is accepted unchanged and may hold neither.
 * 2. The title: "11 years on a windowsill" only with `stoodMonths`; else when it was got and where it stands, apart; a
 *    loss is never said to stand anywhere now; an older memory report's month stays "since", which is all it was asked.
 * 3. The years a plant was held are no longer on the state chip or in the title; they are a fact in their own words.
 * 4. The two texts under their questions, a loss's second first; an older report's one text under none; the row, the
 *    shared description and the copied text read either.
 * 5. The form as served: what shows first in its order, one fold, closed, and every other field in it.
 *
 * On a0e3518d, read from its code and not run there: 1 fails (no such fields), 2 and 3 fail ("windowsill, eleven years",
 * "Alive at 11 years"), 4 fails (no wordParts), 5 fails (no fold).
 */
import { describe, it, expect, vi } from 'vitest';
import { checkReport, type Report } from '$lib/growers/report';
import { cardTitle, factsLine, heldWords, leadWords, reportText, shareTitle, shareWords, stateChip, wordParts } from '$lib/growers/card';
import { latestRow } from '$lib/growers/latest-rows';

vi.mock('$app/navigation', () => ({ beforeNavigate: () => {}, goto: async () => {}, invalidateAll: async () => {} }));

const r = (o: Partial<Report> = {}): Report => ({ format: 4, draft: 'dabcdefghjkm', kind: 'growing', basis: 'record', subject: 'plant', species: { key: 'k1', name: 'Copiapoa cinerea' }, written: '2026-12-25', setting: 'windowsill', hemisphere: 'north', since: '2015-09', status: { state: 'alive', ageMonths: 135 }, licence: 'CC-BY-4.0', ...o });
const loss = (o: Partial<Report> = {}) => r({ kind: 'loss', status: { state: 'lost', ageMonths: 135 }, ...o });
const t = (c: number) => `${c} °C`;

describe('1. what is stored', () => {
  it('either text alone, both, or neither is a report; so is how long it has stood there', () => {
    for (const o of [{ words: 'Weekly in summer.' }, { wrong: 'Two to rot.' }, { words: 'Weekly.', wrong: 'Two to rot.' }, { stoodMonths: 132 }, {}]) expect(checkReport(r(o)).ok).toBe(true);
  });
  it('each is checked, and named where refused', () => {
    expect(checkReport(r({ wrong: ' ' }))).toMatchObject({ ok: false, field: 'wrong' });
    expect(checkReport(r({ wrong: 'x'.repeat(1501) }))).toMatchObject({ ok: false, field: 'wrong' });
    for (const n of [0, 1201, 1.5]) expect(checkReport(r({ stoodMonths: n }))).toMatchObject({ ok: false, field: 'stoodMonths' });
  });
  it('a report of formats 1 to 3 is taken as it was, and holds neither', () => {
    for (const format of [1, 2, 3] as const) {
      expect(checkReport(r({ format, words: 'One text.' })).ok).toBe(true);
      expect(checkReport(r({ format, wrong: 'x' }))).toMatchObject({ ok: false, field: 'wrong' });
      expect(checkReport(r({ format, stoodMonths: 12 }))).toMatchObject({ ok: false, field: 'stoodMonths' });
    }
  });
});

describe('2. the title', () => {
  it('joins the time and the place only where the grower said how long', () => {
    expect(cardTitle(r({ stoodMonths: 132 })).rest).toBe('11 years on a windowsill');
    expect(shareTitle(r({ stoodMonths: 7, raised: 'seed', setting: 'outdoors' }))).toBe('Copiapoa cinerea, from seed, 7 months outdoors');
  });
  it('else says each apart, and only what is known', () => {
    expect(cardTitle(r()).rest).toBe('acquired Sep 2015 · on a windowsill now');
    expect(cardTitle(r({ since: undefined })).rest).toBe('on a windowsill now');
    expect(cardTitle(r({ raised: 'bought', setting: 'greenhouse' })).rest).toBe('bought as a plant, acquired Sep 2015 · in a greenhouse now');
    expect(cardTitle(r({ subject: 'batch', raised: 'seed' })).rest).toBe('from seed, sown Sep 2015 · on a windowsill now');
    expect(cardTitle(r({ subject: 'batch', raised: 'cutting' })).rest).toBe('from a cutting, started Sep 2015 · on a windowsill now');
  });
  it('a plant raised from seed is said as acquired, not sown: a seedling may have been bought', () => {
    expect(cardTitle(r({ raised: 'seed' })).rest).toContain('acquired Sep 2015');
  });
  it('a lost plant stands nowhere now', () => {
    expect(cardTitle(loss()).rest).toBe('acquired Sep 2015 · on a windowsill');
    expect(cardTitle(loss({ stoodMonths: 24 })).rest).toBe('2 years on a windowsill');
  });
  it('an older report from memory was asked "Since", and is said so', () => {
    expect(cardTitle(r({ format: 3, basis: 'memory' })).rest).toBe('since Sep 2015 · on a windowsill now');
  });
});

describe('3. the years held', () => {
  it('are not on the chip, nor in a title that does not say how long it stood there', () => {
    expect(stateChip(r())).toBe('Alive when written');
    expect(stateChip(loss())).toBe('Lost');
    expect(shareTitle(r())).not.toMatch(/year/);
  });
  it('are a fact in their own words', () => {
    expect(heldWords(r())).toBe('held 11 years when written');
    expect(heldWords(loss())).toBe('lost after 11 years');
    expect(heldWords(r({ subject: 'batch', raised: 'seed', status: { state: 'alive', ageMonths: 6 } }))).toBe('6 months after it was sown');
    expect(heldWords(r({ status: { state: 'alive', ageMonths: 0 } }))).toBe('held under a month when written');
    expect(heldWords(r({ status: { state: 'alive' } }))).toBeNull();
  });
  it('and the month it was got is said once: in the title, or among the facts', () => {
    expect(factsLine(r(), t)).toEqual(['held 11 years when written']);
    expect(factsLine(r({ stoodMonths: 132 }), t)).toEqual(['acquired Sep 2015', 'held 11 years when written']);
  });
});

describe('4. the two texts', () => {
  const both = { words: 'Weekly in summer.', wrong: 'Two seedlings to rot.' };
  it('each under its question; a loss opens with what went wrong', () => {
    expect(wordParts(r(both))).toEqual([{ ask: "What they do that the habitat's figures would not suggest", text: both.words }, { ask: 'What went wrong, or what they lost', text: both.wrong }]);
    expect(wordParts(loss(both)).map((p) => p.text)).toEqual([both.wrong, both.words]);
  });
  it("an older report's one text answers no question it was not asked", () => {
    expect(wordParts(r({ format: 3, words: 'Pumice.' }))).toEqual([{ ask: null, text: 'Pumice.' }]);
  });
  it('the row, the shared description and the copied text read either', () => {
    const only = r({ wrong: both.wrong });
    expect(leadWords(only)).toBe(both.wrong);
    expect(latestRow({ rid: 'x', report: only, grower: { name: 'Sample Grower' }, posted: '2026-12-25T10:00:00Z', updated: null }).opening).toBe(both.wrong);
    expect(shareWords(only, 'Sample Grower')).toBe('Two seedlings to rot. © Sample Grower, CC BY 4.0.');
    const text = reportText(r(both), { name: 'Sample Grower', posted: '2026-12-25T10:00:00Z', url: 'https://cultifolio.com/growers/report/x', temp: t });
    expect(text).toContain("What they do that the habitat's figures would not suggest:\nWeekly in summer.\n\nWhat went wrong, or what they lost:\nTwo seedlings to rot.\n\n©");
  });
});

describe('5. the form as served', () => {
  it('asks first where, how long and the two questions; the rest is in one closed fold', async () => {
    const { render } = await import('svelte/server');
    const { default: ReportForm } = await import('$lib/growers/ReportForm.svelte');
    const h = render(ReportForm, { props: { species: { key: 'k1', name: 'Copiapoa cinerea' }, back: { href: '/', label: 'Back' } } as never }).body;
    const at = (id: string) => { const i = h.indexOf(`id="${id}"`); expect(i, id).toBeGreaterThan(0); return i; };
    const first = ['m-setting', 'r-stood', 'm-alive', 'r-words', 'r-wrong', 'r-hemi', 'r-figures'].map(at);
    expect(first).toEqual([...first].sort((a, b) => a - b));
    expect(h.match(/<details/g)).toHaveLength(1);
    expect(/<details[^>]*>/.exec(h)![0]).not.toContain('open');
    const end = h.indexOf('</details>');
    for (const id of ['m-raised', 'm-since', 'm-age', 'm-floor', 'm-cold', 'm-dry', 'm-flower', 'r-mounted', 'r-med', 'r-water', 'r-usda', 'r-koppen', 'r-zone-hint', 'm-photo']) { expect(at(id), id).toBeGreaterThan(at('r-figures')); expect(at(id), id).toBeLessThan(end); }
    expect(at('r-preview')).toBeGreaterThan(end);
  });
});
