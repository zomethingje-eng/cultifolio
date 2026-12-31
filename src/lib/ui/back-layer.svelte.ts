/**
 * Back closes what is open on a page (round eighty-one; the phone review's 8): the photo viewer, the menu, the Record form.
 * On Android the back gesture is how a phone closes a full-screen photograph or a sheet, and it left the page instead,
 * with anything typed in the form. Opening one adds a history entry of the page itself (the framework's shallow routing,
 * `page.state.layers`, the open ones in the order opened, so the viewer opened over the Record form closes alone), so
 * Back takes that entry away and the layer closes; closing it by its own button takes the entry
 * away too, so the next Back leaves the page as before.
 *
 * A link to another page pressed while a layer is open (round 430): the layers' entries are taken away first and the press
 * goes on after, so the next page has its own place in the history and Back from it comes to this page. Until then the link
 * replaced the layer's entry, which the router counts as a step inside one page: Back put this page's address over the next
 * page's contents, and only a reload mended it. Where the reader is asked "Leave this page?" and stays, the layer is still
 * open and its entry is put back. A link within the page still replaces (`data-sveltekit-replacestate`).
 *
 * A layer that itself moves the page's address (round 455: a filter ticked in the filter sheet) does so with `underLayers`: the
 * entries are taken away, the move is made on the page's own entry, and they are put back, so Back closes the sheet and
 * keeps what was ticked.
 *
 * Called while a component starts. `open` says whether the layer is shown; `close` closes it as its own button does. It
 * returns `settle`, for code that closes the layer and then moves the app on by itself (the menu's "See the example
 * collection"): awaited after the close, the step back has landed, so it cannot land after the move and undo it.
 */
import { beforeNavigate, pushState } from '$app/navigation';
import { navigating, page } from '$app/state';
import { onMount, tick, untrack } from 'svelte';

const shown = new Set<string>();
const mark = () => {
  if (typeof document === 'undefined') return;
  if (shown.size) document.body.setAttribute('data-sveltekit-replacestate', '');
  else document.body.removeAttribute('data-sveltekit-replacestate');
};

/** The open layers' own way to put their entry back, in the order opened. */
const again = new Map<string, () => void>();
/** The entries are being taken away for a link: no layer closes for it, and none steps back by itself. */
let leaving = false;
let listeners = 0;
/** Set by the router's question while a held press goes on: the move was begun, and settles to whether it was made. */
let begun: Promise<boolean> | null = null;

/** The link a plain press goes to another page of the site by, else null: the presses the router takes as a move. */
function linkAway(e: MouseEvent): HTMLAnchorElement | null {
  if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.defaultPrevented) return null;
  const a = (e.target as Element | null)?.closest?.('a[href]');
  if (!(a instanceof HTMLAnchorElement) || (a.target && a.target !== '_self') || a.hasAttribute('download')) return null;
  if (a.origin !== location.origin || a.pathname + a.search === location.pathname + location.search) return null;
  return a;
}
/** Every layer's entry taken away, the page held where it stands. */
async function takeAway(layers: number) {
  const x = scrollX, y = scrollY;
  await new Promise<void>((done) => {
    addEventListener('popstate', () => { scrollTo(x, y); done(); }, { once: true });
    setTimeout(done, 1000);
    history.go(-layers);
  });
  shown.clear();
  mark();
}

/** Moves under way, one after another: two filters ticked quickly are two moves in their order. */
let moves: Promise<void> = Promise.resolve();
/** A move of the page's address made while its layers stay open (round 455). */
export function underLayers(move: () => Promise<unknown>): Promise<void> {
  return (moves = moves.then(async () => {
    const layers = (page.state.layers ?? []).length;
    if (leaving || !shown.size || !layers) { await move(); return; }
    leaving = true;
    try {
      await takeAway(layers);
      await move();
    } finally {
      leaving = false;
      for (const put of [...again.values()]) put();
    }
  }));
}

async function pressed(e: MouseEvent) {
  const layers = (page.state.layers ?? []).length;
  if (leaving || !shown.size || !layers || navigating.type) return;
  const a = linkAway(e);
  if (!a) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  leaving = true;
  await takeAway(layers);
  begun = null;
  a.click();
  // The router waits for a frame before it moves; a link that does something else of its own never begins a move.
  for (let i = 0; i < 20 && !begun; i++) await new Promise((f) => setTimeout(f, 25));
  const gone = await (begun ?? Promise.resolve(false));
  leaving = false;
  if (!gone) for (const put of [...again.values()]) put();
}

export function backLayer(name: string, open: () => boolean, close: () => void): { settle: () => Promise<void> } {
  /** This layer's entry is the one the history stands at. */
  let mine = false;
  /** The last step back, landed (its popstate, or a second at most). */
  let landed: Promise<void> = Promise.resolve();
  const top = () => (page.state.layers ?? []).at(-1) === name;
  const drop = () => {
    again.delete(name);
    if (!mine) return;
    mine = false;
    shown.delete(name);
    mark();
    if (leaving) return; // the entry is gone already, for the link
    // Not when Back took it already, or the app has moved to another page, or one opened over it is still open; not while
    // a move is under way, which a step back would land after and undo.
    if (!top() || navigating.type) return;
    // At once, in the same turn as the close: a step back taken later could land on a reload or a move begun meanwhile.
    // The router puts the page back where it was when the layer opened; a page scrolled since (a form filled in) stays put.
    const x = scrollX, y = scrollY;
    landed = new Promise<void>((done) => {
      addEventListener('popstate', () => { scrollTo(x, y); done(); }, { once: true });
      setTimeout(done, 1000);
    });
    history.back();
  };
  const put = () => {
    if (mine && !leaving && (page.state.layers ?? []).includes(name)) return;
    try {
      // With the address's own place on the page: '' alone drops it, and /browse#map was /browse while its map was open (round 455).
      pushState(location.hash, { ...page.state, layers: [...(page.state.layers ?? []), name] });
    } catch {
      return; // before the router has started: the layer works without the entry
    }
    mine = true;
    shown.add(name);
    again.set(name, put);
    mark();
  };
  beforeNavigate((nav) => { if (leaving) begun ??= nav.complete.then(() => true, () => false); });
  onMount(() => {
    if (!listeners++) addEventListener('click', pressed, true);
    return () => { if (!--listeners) removeEventListener('click', pressed, true); };
  });
  $effect(() => {
    if (open()) untrack(put);
    else untrack(drop);
  });
  $effect(() => {
    const listed = (page.state.layers ?? []).includes(name);
    untrack(() => {
      if (!mine || listed || leaving) return;
      // Back (or the app's own move) took the entry away: the layer closes as its own button closes it.
      mine = false;
      shown.delete(name);
      mark();
      if (open()) close();
    });
  });
  $effect(() => () => untrack(drop));
  return {
    settle: async () => {
      await tick(); // the close's effect has run, and taken the step back
      await landed;
    }
  };
}
