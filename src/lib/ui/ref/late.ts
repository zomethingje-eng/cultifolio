/**
 * Round 299 (the species page split; the coordinator's approval of 17 December 2026 with four conditions): parts of a
 * page whose code arrives after the first download. The server draws them as it always did, into the page's HTML; the
 * page keeps that HTML (`{@html}`, adopted on hydration as it is), and the part's code is fetched at idle, or at once
 * on the first tap, focus or key inside it, and hydrates the server's nodes in place (Late.svelte).
 *
 * This module is in both builds and holds no part's code: the client's loaders are dynamic imports (their own chunk),
 * and the server's renderer is set by src/lib/server/late-ssr.ts, which only the page's server imports.
 */
import type { Component } from 'svelte';

/** A late part's name, and the module that holds its component. */
export type LateName = 'YearPanel' | 'Climograph' | 'Koppen';

/** The client's loaders: the year section's three components are one chunk (year-late.ts). */
export const LOADERS: Record<LateName, () => Promise<Component<Record<string, unknown>>>> = {
  YearPanel: () => import('./year-late').then((m) => m.YearPanel as unknown as Component<Record<string, unknown>>),
  Climograph: () => import('./year-late').then((m) => m.Climograph as unknown as Component<Record<string, unknown>>),
  Koppen: () => import('./year-late').then((m) => m.Koppen as unknown as Component<Record<string, unknown>>)
};

/** Set on the server by late-ssr.ts: a part drawn to HTML with its props, as the page drew it before the split. */
export const lateServer: { render: ((name: LateName, props: Record<string, unknown>) => string) | null } = { render: null };

export { lateBegin, lateEnd, whenLateDone, noteArrival, type LateArrival } from './late-ready';
