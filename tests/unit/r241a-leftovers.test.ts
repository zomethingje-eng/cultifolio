/**
 * Round 241 (docs/REVIEW-ROUND-241.md; the second review's 88): five small leftovers, the parts a unit test can hold.
 *
 * 1. A space at the edge of a block. Svelte drops the whitespace at the start and end of an `{#if}`, `{:else}` or
 *    `{#each}` block's content, so "lowest.{#if extremes} The cold floor" rendered "lowest.The cold floor"
 *    (/species/hydrangea-macrophylla). The scan found 26 such spaces in 14 files (the guides' page, the genus sheet, the
 *    literature lead, the growers' tiles, the plant page's separators, ...). Each is now an explicit `{' '}`, and no
 *    `.svelte` file may hold another. The probe compiles both shapes to show the rule is Svelte's, not the scan's.
 * 2. The share image's size: `inatLargeSize`, the original's size fitted within 1024 px, rounded half up; none for
 *    another source or a photograph whose size is not on file.
 * The page's tags, the pill, the picker and /growers/write are r241b's, in the browser.
 *
 * On efc2527: the scan finds 26 and `inatLargeSize` does not exist: FAILED.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { compile } from 'svelte/compiler';
import { inatLargeSize } from '../../src/lib/dossier/photo-size';

const files: string[] = [];
const walk = (d: string) => { for (const e of readdirSync(d, { withFileTypes: true })) { const p = join(d, e.name); if (e.isDirectory()) walk(p); else if (p.endsWith('.svelte')) files.push(p); } };
walk('src');

/** Spaces Svelte drops: after an inline block opener and before a closer, with text on the other side. */
function edgeSpaces(src: string): string[] {
  const open = /(\S)(\{(?:#if|:else(?: if)?|#each|:then|#key)\b[^}]*\})( +)([^\s{<}])/g;
  const close = /([^\s}>])( +)(\{(?:\/if|:else(?: if)?|\/each|\/key)[^}]*\})/g;
  const out: string[] = [];
  let inScript = false;
  for (const l of src.split('\n')) {
    if (/<script\b/.test(l)) inScript = true;
    const skip = inScript || /^\s*(\/\/|\*|<!--)/.test(l);
    if (/<\/script>/.test(l)) inScript = false;
    if (skip) continue;
    for (const m of l.matchAll(open)) out.push(m[0]);
    for (const m of l.matchAll(close)) out.push(m[0]);
  }
  return out;
}

describe('r241a 1: no space at a block’s edge', () => {
  it('Svelte drops it, and keeps an explicit one', () => {
    const js = (s: string) => compile(`<script>let { a } = $props();</script><p>one.${s}</p>`, { generate: 'server' }).js.code;
    expect(js(`{#if a} Two{/if}`)).toContain('<!--[0-->Two');
    expect(js(`{#if a}{' '}Two{/if}`)).toContain('<!--[0--> Two');
    expect(js(`{#if a}Two · {/if}x`)).toContain('<!--[0-->Two ·`');
  });
  it('no .svelte file holds one', () => {
    const found = files.flatMap((f) => edgeSpaces(readFileSync(f, 'utf8')).map((m) => `${f}: ${m.slice(0, 60)}`));
    expect(found).toEqual([]);
  });
});

describe('r241a 2: the share image’s size', () => {
  it('fits an iNaturalist original within 1024 px, rounded half up', () => {
    expect(inatLargeSize({ src: 'inat', width: 2048, height: 1365 })).toEqual({ width: 1024, height: 683 }); // read from the file
    expect(inatLargeSize({ src: 'inat', width: 2048, height: 945 })).toEqual({ width: 1024, height: 473 }); // read from the file
    expect(inatLargeSize({ src: 'inat', width: 1365, height: 2048 })).toEqual({ width: 683, height: 1024 });
    expect(inatLargeSize({ src: 'inat', width: 800, height: 600 })).toEqual({ width: 800, height: 600 });
  });
  it('says none for another source or a size not on file', () => {
    expect(inatLargeSize({ src: 'commons', width: 2048, height: 1365 })).toBeNull();
    expect(inatLargeSize({ src: 'gbif' })).toBeNull();
    expect(inatLargeSize({ src: 'inat', width: 2048 })).toBeNull();
  });
});
