/**
 * Round 299: whether the page's late parts (late.ts, Late.svelte) have all hydrated, for the layout's ready mark, and what
 * each did as it landed. A module of its own, holding no loader: the root layout imports it, and a dynamic import named
 * in anything the layout imports makes Kit name that chunk's stylesheet on every page.
 */
import type { LateName } from './late';

/**
 * The parts still waiting for their code on this page. The layout's ready mark (`html[data-ready]`) turns only when none
 * waits (condition 2), so a test that waits on it meets every part hydrated.
 */
let pending = 0;
let waiters: Array<() => void> = [];
export function lateBegin(): void { pending++; }
export function lateEnd(): void {
  pending = Math.max(0, pending - 1);
  if (!pending) { const w = waiters; waiters = []; for (const f of w) f(); }
}
export function whenLateDone(): Promise<void> {
  return pending ? new Promise((r) => waiters.push(r)) : Promise.resolve();
}

/** What each part's arrival did, for the tests (condition 4): the DOM changes its hydration made (nought), those its first
 * effects made after (Late.svelte), when, how, and the presses kept for it and pressed again. */
export type LateArrival = { name: LateName; mutations: number; effects: number; at: number; how: 'hydrated' | 'mounted'; replayed: number };
export function noteArrival(a: LateArrival): void {
  const w = globalThis as unknown as { __late?: LateArrival[] };
  (w.__late ??= []).push(a);
}
