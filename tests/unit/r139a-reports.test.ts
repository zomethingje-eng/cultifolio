/**
 * Round 139 (GROWERS round 33): a grower's report's format, a guide's files, matching a report to a page, and the counts.
 * Nothing on any page changes; rounds 36 on draw them.
 *
 * - A document with one extra field is refused, naming the field; each field out of its shape is refused by name.
 * - A report made from a plant with a town, a source, a price and notes holds none of them, nor the plant's number.
 * - A photograph with a metadata block is refused; one without is taken.
 * - A report under a synonym shows on the accepted name's page, "written as" the synonym; one matching nothing is on none.
 * - A species guide wins over a genus guide, which wins over a family guide.
 * - Each tile at zero, one and many reports holding its field, and at a tie.
 * - A guide's HTML is shown as text, not run; its links are not followed by crawlers; a guide without "Where I depart from
 *   the habitat, and why" is warned of and kept.
 *
 * On ab59c84: FAILED (no $lib/growers).
 */
import { describe, it, expect } from 'vitest';
import { checkReport, ALLOWED, type Report } from '$lib/growers/report';
import { fromRecord, settingOf } from '$lib/growers/from-record';
import { matcher } from '$lib/growers/match';
import { counts, SHOW_FROM } from '$lib/growers/counts';
import { readGuide, guideFor, renderBody, DEPART } from '$lib/growers/guide';
import { photoCheck } from '$lib/growers/photo';
import type { Accession, PlantEvent } from '$lib/db/types';

const base = (o: Partial<Report> = {}): Report => ({ format: 1, draft: 'dbppppppppp', kind: 'growing', basis: 'record', subject: 'plant', species: { key: 'k339841', name: 'Welwitschia mirabilis' }, written: '2026-11-29', setting: 'greenhouse', hemisphere: 'north', status: { state: 'alive', ageMonths: 30 }, licence: 'CC-BY-4.0', ...o });

describe('the report\'s format', () => {
  it('a document as built is taken', () => {
    expect(checkReport(base({ medium: { step: 'all', parts: ['pumice'] }, words: 'Pure pumice, watered often.' })).ok).toBe(true);
  });
  it('one extra field is refused, naming it', () => {
    const r = checkReport({ ...base(), town: 'Pittsburgh' });
    expect(r).toMatchObject({ ok: false, field: 'town' });
    expect(checkReport({ ...base(), medium: { step: 'all', price: '£3' } })).toMatchObject({ ok: false, field: 'medium' });
  });
  it('each field out of shape is refused by name', () => {
    expect(checkReport(base({ words: 'x'.repeat(1501) }))).toMatchObject({ ok: false, field: 'words' });
    expect(checkReport(base({ setting: 'windowsill', climate: { koppen: 'Cfa' } }))).toMatchObject({ ok: false, field: 'climate' });
    expect(checkReport(base({ kind: 'loss' }))).toMatchObject({ ok: false, field: 'status' });
    expect(checkReport(base({ cause: 'rot' }))).toMatchObject({ ok: false, field: 'cause' });
    expect(checkReport(base({ count: {} }))).toMatchObject({ ok: false, field: 'count' });
    expect(checkReport(base({ licence: 'CC0' as never }))).toMatchObject({ ok: false, field: 'licence' });
  });
  it('the allow-list is the fields the type holds', () => {
    expect([...ALLOWED].sort()).toEqual(['basis', 'climate', 'cold', 'count', 'cause', 'draft', 'evidence', 'flowered', 'format', 'hemisphere', 'kind', 'licence', 'light', 'medium', 'photo', 'raised', 'setting', 'since', 'species', 'status', 'subject', 'watered', 'words', 'written', /* round 187, format 3 */ 'waterings', 'dryMonths', 'germination', 'fed', 'size', 'form', 'mounted', 'water', 'sun', /* round 406, format 4 */ 'wrong', 'stoodMonths', /* round 411, format 5 */ 'waterWords', 'lightWords', 'asked', 'entry', /* round 458, format 6 */ 'winterWords', 'tips', 'plants', 'genusOthers'].sort());
  });
});

describe('a report built from the record', () => {
  const plant: Accession = { id: 'r1', acc: '2026-0011', taxonName: 'Welwitschia mirabilis', status: 'growing', acquired: '2024-05-14', sourceFrom: 'Mesa Garden', sourceForm: 'seedling', price: '$40', notes: 'keeps sulking', medStep: 'all', medParts: ['pumice'], medPot: '30 cm deep' } as Accession;
  const water = (d: string): PlantEvent => ({ id: d, acc: 'r1', d, t: 'water' });
  const events: PlantEvent[] = ['2026-10-01', '2026-10-05', '2026-10-09', '2026-10-13', '2026-10-18'].map(water);
  const r = fromRecord({ kind: 'growing', draft: 'dbppppppppp', written: '2026-11-29', species: { key: 'k339841', name: 'Welwitschia mirabilis' }, plant, events, space: { type: 'greenhouse', indoor: false, floorC: 5, lightHours: null, ppfd: null, dryMonths: null }, hemisphere: 'north', climate: { koppen: 'Dfa', usda: '6b' } });
  it('holds what the record says by rule, and passes the check', () => {
    expect(checkReport(r).ok).toBe(true);
    expect(r).toMatchObject({ raised: 'seed', since: '2024-05', setting: 'greenhouse', status: { state: 'alive', ageMonths: 30 }, waterings: { byMonth: [0, 0, 0, 0, 0, 0, 0, 0, 0, 5, 0, 0], from: '2026-10', to: '2026-10' } /* round 187: by month, not the middle gap */, cold: { floorC: 5 }, medium: { step: 'all', parts: ['pumice'], pot: '30 cm deep' }, climate: { koppen: 'Dfa', usda: '6b' } });
  });
  it('never the town, the number, the source, the price or the notes', () => {
    const text = JSON.stringify(r);
    for (const never of ['2026-0011', 'Mesa Garden', '$40', 'sulking', 'Pittsburgh', 'lat', 'lon']) expect(text).not.toContain(never);
  });
  it('a chip left out is absent, not empty', () => {
    const r2 = fromRecord({ kind: 'growing', draft: 'dbppppppppp', written: '2026-11-29', species: { key: 'k339841', name: 'Welwitschia mirabilis' }, plant, events, space: { type: 'greenhouse', floorC: 5 }, hemisphere: 'north', leaveOut: new Set(['medium', 'floor', 'watered']) });
    expect('medium' in r2 || 'cold' in r2 || 'watered' in r2).toBe(false);
    expect(checkReport(r2).ok).toBe(true);
  });
  it('the setting by the space\'s kind, never a guess', () => {
    expect(settingOf({ type: 'shelf', indoor: true, lightHours: 14 })).toBe('lights');
    expect(settingOf({ type: 'room' })).toBe('indoors');
    expect(settingOf({ type: 'other' })).toBeNull();
  });
});

describe('the photograph', () => {
  // Round 169: a JPEG needs its frame header (here 10 × 10 px) before its scan, as a real one has.
  const seg = (m: number, body: number[]) => [0xff, m, 0, body.length + 2, ...body];
  const sof = seg(0xc0, [8, 0, 10, 0, 10, 1, 1, 0x11, 0]);
  const jpeg = (...segs: number[][]) => new Uint8Array([0xff, 0xd8, ...segs.flat(), ...sof, 0xff, 0xda, 0, 2, 0xff, 0xd9]);
  it('a JPEG with EXIF is refused; one with only JFIF is taken', () => {
    expect(photoCheck(jpeg(seg(0xe0, [74, 70, 73, 70, 0]), seg(0xe1, [69, 120, 105, 102, 0, 0])))).toMatchObject({ ok: false, why: expect.stringContaining('APP1') });
    expect(photoCheck(jpeg(seg(0xe0, [74, 70, 73, 70, 0])))).toEqual({ ok: true, type: 'image/jpeg', width: 10, height: 10 });
    expect(photoCheck(new TextEncoder().encode('GIF89a....'))).toMatchObject({ ok: false });
  });
  it('a WebP with an EXIF chunk is refused', () => {
    // Round 169: RIFF's length is the file's, and the VP8 chunk a key frame's header (10 × 10 px), as a real file's are.
    const chunk = (id: string, body: number[]) => [...new TextEncoder().encode(id), body.length, 0, 0, 0, ...body, ...(body.length & 1 ? [0] : [])];
    const vp8 = [0, 0, 0, 0x9d, 0x01, 0x2a, 10, 0, 10, 0];
    const webp = (c: number[]) => { const n = c.length + 4; return new Uint8Array([...new TextEncoder().encode('RIFF'), n & 255, (n >> 8) & 255, 0, 0, ...new TextEncoder().encode('WEBP'), ...c]); };
    expect(photoCheck(webp([...chunk('VP8 ', vp8), ...chunk('EXIF', [0, 0])]))).toMatchObject({ ok: false });
    expect(photoCheck(webp(chunk('VP8 ', vp8)))).toEqual({ ok: true, type: 'image/webp', width: 10, height: 10 });
  });
});

describe('matching a report to a page', () => {
  const m = matcher([
    { key: 'k339841', slug: 'welwitschia-mirabilis', name: 'Welwitschia mirabilis', syn: ['Welwitschia bainesii'] },
    { key: 'k1', slug: 'aloe-vera', name: 'Aloe vera', syn: ['Aloe barbadensis'] },
    { key: 'k2', slug: 'aloe-other', name: 'Aloe other', syn: ['Aloe barbadensis'] }
  ]);
  it('by the key; by a synonym, written as it; nothing for a name nothing holds or two hold', () => {
    expect(m({ key: 'k339841', name: 'Welwitschia mirabilis' })).toMatchObject({ by: 'key', writtenAs: null });
    expect(m({ key: 'k999', name: 'Welwitschia bainesii' })).toMatchObject({ page: { slug: 'welwitschia-mirabilis' }, by: 'synonym', writtenAs: 'Welwitschia bainesii' });
    expect(m({ key: 'k999', name: 'Aloe vera' })).toMatchObject({ by: 'name', writtenAs: null });
    expect(m({ key: 'k999', name: 'Aloe barbadensis' })).toEqual({ page: null, by: 'none', writtenAs: null });
    expect(m({ key: 'k999', name: 'Nonesuch plant' })).toEqual({ page: null, by: 'none', writtenAs: null });
  });
});

const GUIDE = (covers: string, extra = '') => `---
title: Welwitschia in a cold climate
by: A. Grower
written: 2026-11-20
covers: ${covers}
setting: greenhouse
hemisphere: north
years: 6
licence: CC-BY-4.0
---
# What I grow, and where
Pure _pumice_, a **deep** pot. See [the society](https://example.org/a_b_c).
<script>alert(1)</script>
${extra}`;

describe('guides', () => {
  it('the most exact covers a species: species, then genus, then family', () => {
    const g = (name: string, covers: string) => { const r = readGuide(name, GUIDE(covers)); if (!r.ok) throw new Error(r.why); return r.guide; };
    const fam = g('fam', 'family Welwitschiaceae'), gen = g('gen', 'genus Welwitschia'), sp = g('sp', 'species Welwitschia mirabilis');
    const plant = { name: 'Welwitschia mirabilis', family: 'Welwitschiaceae' };
    expect(guideFor([fam, gen, sp], plant)?.name).toBe('sp');
    expect(guideFor([fam, gen], plant)?.name).toBe('gen');
    expect(guideFor([fam], plant)?.name).toBe('fam');
    expect(guideFor([], plant)).toBeNull();
  });
  it('HTML is shown as text; a link is not followed by crawlers; emphasis never reads inside an address', () => {
    const r = readGuide('sp', GUIDE('species Welwitschia mirabilis'));
    if (!r.ok) throw new Error(r.why);
    const html = renderBody(r.guide.body, '/guides/sp');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).not.toContain('<script>');
    expect(html).toContain('href="https://example.org/a_b_c" rel="nofollow ugc noopener noreferrer"');
    expect(html).toContain('<em>pumice</em>');
    expect(html).toContain('<strong>deep</strong>');
  });
  it('without the depart heading: kept, warned of; with it: set apart, linking the species page', () => {
    const without = readGuide('sp', GUIDE('species Welwitschia mirabilis'));
    expect(without.ok && without.guide.warnings).toEqual([expect.stringContaining(DEPART)]);
    const withIt = readGuide('sp', GUIDE('species Welwitschia mirabilis', `## ${DEPART}\nMore water than the Namib gives.`));
    if (!withIt.ok) throw new Error(withIt.why);
    expect(withIt.guide.warnings).toEqual([]);
    expect(renderBody(withIt.guide.body, '/guides/sp', '/species/welwitschia-mirabilis')).toMatch(/<section class="depart">[\s\S]*href="\/species\/welwitschia-mirabilis"/);
  });
  it('a head field it does not hold is refused, named', () => {
    expect(readGuide('x', GUIDE('species Welwitschia mirabilis').replace('years: 6', 'years: 6\nemail: a@b.c'))).toEqual({ ok: false, why: 'x: email is not a field a guide\'s head holds' });
  });
});

describe('the counts', () => {
  const posted = (g: string, o: Partial<Report>) => ({ grower: g, report: base(o) });
  it('at zero', () => {
    const c = counts([]);
    expect(c).toMatchObject({ reports: 0, growers: 0 });
    expect(c.tiles.find((t) => t.name === 'Medium')).toMatchObject({ value: null, holding: 0 });
  });
  it('at one, and the tiles shown only from the third', () => {
    const c = counts([posted('g1', { medium: { step: 'all', parts: ['pumice'] } })]);
    // Round 187 (65.9): a value held by one report alone is never the headline.
    expect(c.tiles.find((t) => t.name === 'Medium')).toMatchObject({ value: null, note: 'recorded by one grower' /* round 413 */, holding: 1, of: 1 });
    expect(SHOW_FROM).toBe(3);
  });
  it('at many, each tile counting only the reports holding its field; a tie shows both', () => {
    const c = counts([
      posted('g1', { setting: 'greenhouse', watered: { medianDays: 4, gaps: 3 }, cold: { cameThrough: { lowC: -2 } } }),
      posted('g1', { setting: 'windowsill', watered: { medianDays: 10, gaps: 5 } }),
      posted('g2', { setting: 'greenhouse', watered: { medianDays: 1, gaps: 3 }, status: { state: 'alive', ageMonths: 132 } }),
      posted('g3', { setting: 'windowsill', kind: 'loss', status: { state: 'lost', ageMonths: 14 }, cause: 'rot' })
    ]);
    expect(c).toMatchObject({ reports: 4, growers: 3 });
    const t = (n: string) => c.tiles.find((x) => x.name === n)!;
    // Round 187 (65.9): a tie is said as one, never headlined; Watered counts living plants, in waterings a year.
    expect(t('Setting')).toMatchObject({ value: null, note: 'no one setting from more growers than another' });
    expect(t('Watered')).toMatchObject({ value: '37 to 365 times a year' /* round 411: no middle */, holding: 3, of: 3, extra: { min: 37, max: 365 } });
    expect(t('Longest held')).toMatchObject({ value: 132, holding: 4 });
    expect(t('Coldest nights come through')).toMatchObject({ holding: 1, nights: [], note: 'recorded by one grower' }); // round 413: one grower's is no count across growers
    expect(t('Lost')).toMatchObject({ value: 1, under: [] }); // the reviewer's reply 127: a cause one grower gave is in no count
    expect(JSON.stringify(c)).not.toMatch(/helpful/i); // Helpful marks are in no tile
  });
});
