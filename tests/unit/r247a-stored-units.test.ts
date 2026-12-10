/**
 * r247a: the sentences a dossier stores print with each figure joined to its unit (round 247, round 246's leftover).
 * The builder writes its source lines with a plain space ("lapse-corrected -109 m at 6.5 °C", "the 17 cells within
 * 0.5 °C"); round 246 joined them at render only in the range's sentence. The habitat's source lines under its tiles and
 * the hardiness panel's "Lows from" printed them as stored, so on a narrow screen "6.5" could end a line with "°C" on
 * the next (8 such on the live copiapoa-cinerea after round 246). They pass through srcWords now.
 *
 * On 27ab0b7e: FAILED (both panels printed "6.5 °C" and "-109 m" with the plain space).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { render } from 'svelte/server';
import HabitatLine from '$lib/ui/ref/HabitatLine.svelte';
import Hardiness from '$lib/ui/ref/Hardiness.svelte';
import { sixPropsOf } from '$lib/ui/ref/six-props';

/** The live page's own stored lines (copiapoa-cinerea, corpus of 10 December 2026). */
const LOWS = 'NASA POWER (MERRA-2) daily 1981–2024, cell -26.00_-70.625, lapse-corrected -109 m at 6.5 °C/km';
const NORMALS = 'CHELSA V2.1 1981–2010 climatology; extremes and elevation at the typical cell (the 17 cells within 0.5 °C of the nearest)';
const plainJoin = /\d (°C|m|km|mm)(?![\p{L}\d/²])/u;
// The tiles' large figures keep a plain space before their unit on purpose (round 246), so they are left out.
const text = (html: string) => html.replace(/<b class="fig[^>]*>[\s\S]*?<\/b>/g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, '');

const d = JSON.parse(readFileSync('fixtures/dossiers/s/v3/k2735933.json', 'utf8'));
d.climate.src = { ...d.climate.src, normals: NORMALS, extremes: LOWS, elevation: 'ETOPO 2022, 2013 m (cell mean)' };

describe('r247a: stored source lines joined as the page prints them', () => {
  it('the habitat\'s source lines under its tiles', () => {
    const t = text(render(HabitatLine, { props: { ...sixPropsOf(d)!, units: 'metric' } as never }).body);
    expect(t).toContain('6.5\u00a0°C');
    expect(t).toContain('0.5\u00a0°C');
    const m = t.match(plainJoin);
    expect(m ? t.slice(Math.max(0, m.index! - 60), m.index! + 10) : null).toBeNull();
  });
  it('the hardiness panel\'s "Lows from"', () => {
    expect(d.hardiness, 'the fixture holds a hardiness').toBeTruthy();
    const t = text(render(Hardiness, { props: { hardiness: { ...d.hardiness, src: LOWS }, extremesShown: true, units: 'metric', extremes: d.climate.extremes } as never }).body);
    expect(t).toContain('Lows from NASA POWER');
    expect(t).toContain('-109\u00a0m at 6.5\u00a0°C');
  });
});
