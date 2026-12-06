/**
 * Round 219 (docs/REVIEW-ROUND-219.md; the review hand-off's round 84, keys and screen readers). Proves:
 *
 * 1. No new literal text colour in a component's styles (84.5): a `color:` given as a hex figure, rgb() or a named
 *    colour stays in the files that hold one now, at their counts or fewer: the lightbox's dark sheet, the printed
 *    labels and report, and white text on a photograph. Everything else takes a theme token, so dark mode and the
 *    contrast checks reach it. The amber #9a5b12 four pages used for "due" in place of --warm-ink is gone.
 * 2. The "/" jump to the search can be turned off (84.25, WCAG 2.1.4): on by default, off once Settings stores it, and
 *    still off when the page is loaded again.
 * 3. The toast's way back is never an element that holds the toast (84.2): a toast raised after a page change took
 *    <main> as where focus was, and Tab past its last button went round Undo, Back and <main> for as long as it was
 *    pressed. An origin or entry that holds the toast is passed over.
 *
 * On 58b80db (in a worktree made for it): 1 FAILED (#9a5b12 for text on /places, /plants and /today, five times); 2
 * FAILED (no slashSearch: undefined, not true); 3 FAILED (no holdsToast; the way back was <main>).
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

vi.mock('$app/environment', () => ({ browser: true, dev: false, building: false, version: 'test' }));

const store = new Map<string, string>();
const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, String(v)), removeItem: (k: string) => void store.delete(k), key: (i: number) => [...store.keys()][i] ?? null, get length() { return store.size; }, clear: () => store.clear() };
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage });
Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: { ...storage, getItem: () => null, setItem: () => {} } });
Object.defineProperty(globalThis, 'window', { configurable: true, value: { addEventListener: () => {} } });

describe('1. no new literal text colour in component styles (84.5)', () => {
  const walk = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : p.endsWith('.svelte') ? [p] : []; });
  /** The files that hold one, and how many: the lightbox's own dark sheet, print, and white on a photograph. */
  const ALLOWED: Record<string, number> = {
    'src/lib/ui/Lightbox.svelte': 7,
    'src/routes/labels/+page.svelte': 5,
    'src/routes/species/[slug]/+page.svelte': 3,
    'src/routes/plants/report/+page.svelte': 3,
    'src/routes/plants/[acc]/+page.svelte': 2,
    'src/lib/ui/Photos.svelte': 2,
    'src/routes/propagation/[id]/+page.svelte': 1,
    'src/routes/plants/+page.svelte': 1,
    'src/routes/+layout.svelte': 1,
    'src/lib/ui/grow/PhotoTimeline.svelte': 1
  };
  const LITERAL = /(?<![-\w])color:\s*(?:#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\((?!var)|(?:black|white|red|green|blue|gr[ae]y|orange|brown)\b)/g;
  it('only the listed files hold one, at their counts or fewer', () => {
    const over: string[] = [];
    let seen = 0;
    for (const f of walk('src')) {
      const name = f.split(String.fromCharCode(92)).join('/');
      const styles = [...readFileSync(f, 'utf8').matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
      const n = [...styles.matchAll(LITERAL)].length;
      seen += n;
      if (n > (ALLOWED[name] ?? 0)) over.push(`${name}: ${n} (at most ${ALLOWED[name] ?? 0})`);
    }
    expect(over).toEqual([]);
    expect(seen).toBeGreaterThan(20); // the check reads the styles, not nothing
  });
  it('the amber that stood in for --warm-ink is gone from every page', () => {
    const left = walk('src').filter((f) => /#9a5b12/i.test(readFileSync(f, 'utf8')));
    expect(left).toEqual([]);
  });
});

describe('2. "/" to search can be turned off (84.25)', () => {
  beforeEach(() => { store.clear(); vi.resetModules(); });
  const fresh = async () => (await import('$lib/ui/prefs.svelte')).prefs;
  it('on by default', async () => {
    expect((await fresh()).slashSearch).toBe(true);
  });
  it('off once stored, and still off on the next page load', async () => {
    const p = await fresh();
    p.set({ noSlash: true });
    expect(p.slashSearch).toBe(false);
    vi.resetModules();
    expect((await fresh()).slashSearch).toBe(false);
    const q = await fresh();
    q.set({ noSlash: false });
    expect(q.slashSearch).toBe(true);
  });
});

describe('3. the toast\'s way back never holds the toast (84.2)', () => {
  let toast: typeof import('$lib/ui/toast.svelte').toast;
  let holdsToast: typeof import('$lib/ui/toast.svelte').holdsToast;
  beforeEach(async () => { ({ toast, holdsToast } = await import('$lib/ui/toast.svelte')); });
  afterEach(() => toast.hide());
  const el = (holds: boolean) => ({ isConnected: true, querySelector: (s: string) => (holds && s === '.toastregion' ? {} : null) }) as unknown as HTMLElement;
  it('an element with the toast inside it holds it; one without does not', () => {
    expect(holdsToast(el(true))).toBe(true);
    expect(holdsToast(el(false))).toBe(false);
  });
  it('an origin or entry that holds the toast is passed over', () => {
    toast.show('Added.', 8000, { label: 'Undo', run: () => {} });
    const main = el(true), button = el(false);
    toast.origin = main;
    toast.entry = button;
    expect(toast.wayBack()).toBe(button);
    toast.entry = el(true);
    expect(toast.wayBack()).toBeNull(); // Tab goes on down the page, and the toast times out
    toast.origin = button;
    expect(toast.wayBack()).toBe(button);
  });
});
