/**
 * The "Where you grow" sheet, mounted once on the page the first time a reader asks for it (round 272; UX-5 5.1). It is
 * its own chunk, loaded on demand by its host, Growing it's panels, when `lens-bus`'s `openWhere` asks, so nothing of it is
 * in a page's first download; it is mounted on the page's body, so it opens from anywhere on the page (the compare row,
 * Growing it's panels, the year panel), whichever section is closed.
 *
 * It opens once the collection is open (at most 2 s): the reader's own spaces are listed above the four kinds, and a
 * list drawn under a finger as the collection opened would move the row it was about to press (D15).
 */
import { mount } from 'svelte';
import { collection } from '$lib/db/open';
import WhereYouGrow from './WhereYouGrow.svelte';
import type { WhereKind } from './where-save';

const st = $state<{ open: boolean; kind: WhereKind | null; n: number }>({ open: false, kind: null, n: 0 });
let mounted = false;
export const OPEN_WAIT_MS = 2000;

// The host (Growing it's panels) reads the collection already; this waits for it to be open, as far as OPEN_WAIT_MS.
async function collectionOpen(): Promise<void> {
  for (let t = 0; !collection?.ready && t < OPEN_WAIT_MS; t += 50) await new Promise((r) => setTimeout(r, 50));
}

export async function show(kind: WhereKind | null): Promise<void> {
  await collectionOpen();
  if (!mounted) { mount(WhereYouGrow, { target: document.body, props: { st } }); mounted = true; }
  st.kind = kind;
  st.n++;
  st.open = true;
}
