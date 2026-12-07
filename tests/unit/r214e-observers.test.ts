/**
 * Round 214, fixed after merge7's gates b and c (docs/REVIEW-ROUND-214.md). WebKit throws "ResizeObserver loop completed
 * with undelivered notifications" when an observer's call changes the page's layout so that an observed box at or above
 * the depth just delivered changes again. Gate b found Climograph watching the page's root (r86m); gate c found the
 * layout's tab bar fit and bar heights writing to the page inside their calls (r62l clock 3).
 *
 * Proves, over every file under src/:
 * 1. Every ResizeObserver writes in the next frame (its call schedules a requestAnimationFrame), or is named below with
 *    the reason its writes cannot move an observed box.
 * 2. Nothing observes the page's root, whose box changes whenever anything is laid out again; the body only from an
 *    observer that writes in the next frame (SelectMode's, for rows that move its bar without resizing it).
 * 3. The size bindings (Svelte's bind:clientWidth and its kin, which set state inside the observer's call) are the four
 *    charts' figures, whose width is their column's. A new one is read and named here first.
 *
 * On 5b83552: 1 FAILED (the layout's bar heights and tab bar fit, SelectMode's bar, Add's bar written inside the call).
 * On 64be07a: 2 FAILED too (Climograph observing document.documentElement).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const walk = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : /\.(svelte|ts)$/.test(f) ? [p] : []; });
const files = walk('src').map((f) => ({ f: f.split('\\').join('/'), s: readFileSync(f, 'utf8') }));

/** Observers whose writes, made inside the call, cannot move an observed box. */
const NAMED: Record<string, string> = {
  'src/lib/ui/Climograph.svelte': 'sets the labels\' size from the text size; it observes a probe one rem wide and no height, which only the text moves',
  'src/routes/propagation/+page.svelte': 'flips the fade\'s class; the fade is an absolutely placed gradient, so the observed scroller keeps its box'
};
const BINDS = ['src/lib/ui/Climograph.svelte', 'src/lib/ui/ref/WalterLieth.svelte', 'src/lib/ui/ref/YearLows.svelte', 'src/lib/ui/ref/YearPanel.svelte'];

/** The observer's argument, from `new ResizeObserver(` to its closing parenthesis. */
function arg(s: string, at: number): string {
  let depth = 0;
  for (let i = at; i < s.length; i++) {
    if (s[i] === '(') depth++;
    else if (s[i] === ')' && --depth === 0) return s.slice(at + 1, i);
  }
  return s.slice(at);
}
/** Whether a call schedules its work: it asks for a frame itself, or names a function of this file that does. */
function deferred(a: string, s: string): boolean {
  if (/requestAnimationFrame/.test(a)) return true;
  const id = /^\s*([A-Za-z_$][\w$]*)\s*$/.exec(a)?.[1];
  if (!id) return false;
  const def = new RegExp(`(const|let|function)\\s+${id.replace(/\$/g, '\\$')}\\b[^\\n]*requestAnimationFrame`).exec(s);
  return !!def;
}

describe('r214e: no observer changes the page inside its call', () => {
  it('1. every ResizeObserver writes in the next frame, or is named with its reason', () => {
    const bare: string[] = [];
    for (const { f, s } of files) {
      for (const m of s.matchAll(/new ResizeObserver\(/g)) {
        const a = arg(s, m.index! + 'new ResizeObserver'.length);
        if (!deferred(a, s) && !NAMED[f]) bare.push(`${f}: new ResizeObserver(${a.slice(0, 60)})`);
      }
    }
    expect(bare).toEqual([]);
  });
  it('2. nothing observes the page\'s root; the body only from an observer that writes in the next frame', () => {
    const root = files.filter(({ s }) => /\.observe\(\s*document\.documentElement\s*[,)]/.test(s)).map(({ f }) => f);
    expect(root).toEqual([]);
    const body = files.filter(({ s }) => /\.observe\(\s*document\.body\s*[,)]/.test(s) && [...s.matchAll(/new ResizeObserver\(/g)].some((m) => !deferred(arg(s, m.index! + 'new ResizeObserver'.length), s))).map(({ f }) => f);
    expect(body).toEqual([]);
  });
  it('3. the size bindings are the four charts\' figures', () => {
    const at = files.filter(({ f, s }) => f.endsWith('.svelte') && /bind:(client|offset)(Width|Height)|bind:(contentRect|contentBoxSize|borderBoxSize|devicePixelContentBoxSize)/.test(s)).map(({ f }) => f).sort();
    expect(at).toEqual([...BINDS].sort());
  });
});
