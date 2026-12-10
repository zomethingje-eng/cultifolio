/**
 * r249a: the sources list prints a source's stored detail with each figure joined to its unit (round 249, round 247's
 * leftover). After round 247 the live copiapoa-cinerea held one visible plain join, in the list of sources at the foot of
 * the page: the daily extremes' detail, "lapse-corrected -109 m at 6.5 °C/km", printed as the builder stored it. The
 * detail passes through `unitJoin` now, which joins figures to units and changes nothing else (no count separators:
 * the list's other words stay as stored).
 *
 * On df83d55d: FAILED (no unitJoin; the detail printed "6.5 °C/km" with the plain space).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { render } from 'svelte/server';
import Provenance from '$lib/ui/Provenance.svelte';
import * as words from '$lib/ui/ref/src-words';

const LOWS = 'NASA POWER (MERRA-2) daily 1981–2024, cell -26.00_-70.625, lapse-corrected -109 m at 6.5 °C/km';
const d = JSON.parse(readFileSync('fixtures/dossiers/s/v3/k2735933.json', 'utf8'));
d.upstream['climate.extremes'] = { status: 'ok', at: '2026-11-30T18:11:39.398Z', detail: LOWS };
const text = (html: string) => html.replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, '');

describe('r249a: the sources list\'s details', () => {
  it('joins a stored detail\'s figures to their units', () => {
    const t = text(render(Provenance, { props: { dossier: d, datasets: 1 } as never }).body);
    expect(t).toContain('-109\u00a0m at 6.5\u00a0°C/km');
    expect(t).not.toMatch(/\d (°C|m|km|mm)(?![\p{L}\d])/u);
  });
  it('unitJoin changes nothing but the joins', () => {
    const join = (words as Record<string, unknown>).unitJoin as ((s: string) => string) | undefined;
    expect(typeof join).toBe('function');
    expect(join!('across the 1703 distinct grid cells, 2013 m (cell mean)')).toBe('across the 1703 distinct grid cells, 2013\u00a0m (cell mean)');
  });
});
