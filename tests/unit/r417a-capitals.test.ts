/**
 * Round 417 (Design's hand-off of 26 December 2026, approved by the owner): capitals set by a style are for a label of one or
 * two words; and the old page colour is nowhere. Proves:
 * 1. every rule that sets capitals is one of this list, so a new one is a decision: the browser test (r417b) walks what the
 *    pages of its set draw, and this holds the rest;
 * 2. no file names the cream page or its sunk band.
 * On 82d33c8a: 1 FAILED (the forms, the section heads, the front page's first line), 2 FAILED (theme.css, app.html, the manifest).
 */
import { it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';

const files = (readdirSync('src', { recursive: true }) as string[]).map((f) => `src/${f.replaceAll('\\', '/')}`).filter((f) => /\.(svelte|css|html)$/.test(f));
const CAPITALS: Record<string, string> = {
  'src/lib/browse/MapPicker.svelte | .l1 h3': 'a continent',
  'src/lib/ui/Climograph.svelte | .quarterlab': 'cold quarter, on the chart', 'src/lib/ui/Climograph.svelte | .zerolab': 'frost, on the chart',
  'src/lib/ui/CompareTray.svelte | .lab': 'Compare', 'src/lib/ui/StateNote.svelte | .word': 'Waiting', 'src/lib/ui/grow/ExampleChip.svelte | .examplechip .pill': 'Example', 'src/lib/ui/grow/KeepSheet.svelte | .tag': 'recommended',
  'src/lib/ui/grow/Lineage.svelte | .lin thead th': 'Part, Plant, How', 'src/lib/ui/grow/Lineage.svelte | .lin tbody th': 'Offspring', 'src/lib/ui/grow/Lineage.svelte | .sub': 'Crosses',
  'src/lib/ui/kit/FigureTile.svelte | .nm': 'a figure\'s name', 'src/lib/ui/ref/HabitatLine.svelte | .open': 'Cold, Heat, Rain, Light, Air, Ground',
  'src/lib/ui/theme.css | .k': 'Spaces, Show', 'src/lib/ui/theme.css | table.data th': 'taken off below it', 'src/lib/ui/theme.css | .kick': 'taken over below it', 'src/lib/ui/theme.css | h2.sec': 'taken off below it', 'src/lib/ui/theme.css | .factgrid b': 'taken off below it',
  'src/lib/ui/theme.css | .toollab': 'a page\'s kicker', 'src/lib/ui/theme.css | .secrule h2, .secrule h4': 'taken off below it', 'src/lib/ui/theme.css | .tile .fam': 'taken off below it', 'src/lib/ui/theme.css | .azrow .fam': 'taken off below it', 'src/lib/ui/theme.css | table.wx th': 'taken off below it',
  'src/lib/ui/theme.css | .kick, .toollab': 'a page\'s kicker: Reference, My plants',
  'src/routes/guides/[name]/+page.svelte | .gfacts dt': 'Covers, Grown, Where, By', 'src/routes/plants/+page.svelte | .rowhead': 'Plant, Space, Watered, Number', 'src/routes/plants/flowering/+page.svelte | .fc thead th': 'the months',
  'src/routes/plants/[acc]/+page.svelte | .vern .kind': 'hybrid, cultivar', 'src/routes/plants/[acc]/+page.svelte | .phgrid .tag': 'cover', 'src/routes/plants/[acc]/+page.svelte | .mtiles span': 'Nights, Days, Rain',
  'src/routes/species/[slug]/+page.svelte | .reltile .rf': 'a family', 'src/routes/species/[slug]/+page.svelte | .acc > summary .pmw': 'open, close', 'src/routes/species/[slug]/+page.svelte | .sheet .rowk': 'Temperature, Humidity',
  'src/routes/sync/+page.svelte | .typeback input': 'a key as it is typed', 'src/routes/sync/+page.svelte | .keyin': 'a key as it is typed'
};
it('r417a 1: what sets capitals', () => {
  const found = files.flatMap((f) => readFileSync(f, 'utf8').split('\n').filter((l) => /text-transform: *uppercase|small-caps/.test(l) && l.includes('{')).map((l) => `${f} | ${l.trim().slice(0, l.trim().indexOf('{')).trim()}`));
  expect([...new Set(found)].sort()).toEqual(Object.keys(CAPITALS).sort());
});
it('r417a 2: the cream page is gone, the sheet, the phone\'s bar and the installed app\'s ground alike', () => {
  for (const f of [...files, 'static/app/manifest.webmanifest']) expect(readFileSync(f, 'utf8'), f).not.toMatch(/#faf8f3|#f1eee6|#faf6ee/i);
  const m = JSON.parse(readFileSync('static/app/manifest.webmanifest', 'utf8'));
  expect([m.background_color, m.theme_color]).toEqual(['#ffffff', '#ffffff']);
});
