// Round 265 (UX-3's round 109): a species page's sections fold on a phone. The page is served with every section open;
// under the phone width each closes before it is drawn, unless the reader opened it before on this device or the address
// points into it. This file is the rule; app.html's inline line holds the same rule for the first paint (FOLD_INLINE, a
// test compares them), and `foldSection` applies it when Svelte draws a page on a navigation inside the site.

/** The page's phone width, as its CSS has it (`@media (max-width: 700px)`). */
export const PHONE_QUERY = '(max-width: 700px)';
/** Round 270 (UX-5 4.3): from 900 px the sections after "Where it grows wild" are rows that open in place (`data-row`). */
export const ROW_QUERY = '(min-width: 900px)';
/** Whether a section folds at this width: every section on a phone, a row section from 900 px. */
export const foldsHere = (row: boolean): boolean => matchMedia(PHONE_QUERY).matches || (row && matchMedia(ROW_QUERY).matches);
/** The device's own record of the sections a reader opened (item 9): a JSON list of section ids. Never synced or backed up. */
export const OPEN_KEY = 'cultifolio.openSections';
/** Round 358: "Full", every section open on every species page, kept on the device; absent is "Brief", the folds as each
 * width has them. While it is Full a section closed by hand is closed on that page only, and no choice is kept. */
export const VIEW_KEY = 'cultifolio.view';
export const fullView = (store: Pick<Storage, 'getItem'> | null): boolean => { try { return store?.getItem(VIEW_KEY) === 'full'; } catch { return false; } };
/** The one inline line in every folding section; its text is hashed into the CSP, so it never varies. */
export const FOLD_SCRIPT = 'cfFold(document.currentScript)';

/** The rule for the first paint, as app.html's inline line holds it (a unit test checks the line holds this text, and
 * runs it against `startsOpen`). `d.dataset.anchors` lists the ids a link may name inside the section, since the
 * section's content is not yet parsed when the line runs; after the page is parsed, a section holding the address's
 * target is opened whatever the list says. */
export const FOLD_INLINE =
  "try{window.cfFold=function(s){try{var d=s.parentNode,h=decodeURIComponent(location.hash.slice(1)),o=JSON.parse(localStorage.getItem('cultifolio.openSections')||'[]');d.dataset.folded=1;if((matchMedia('(max-width: 700px)').matches||d.dataset.row&&matchMedia('(min-width: 900px)').matches)&&localStorage.getItem('cultifolio.view')!=='full'&&o.indexOf(d.dataset.fold)<0&&(' '+d.dataset.anchors+' ').indexOf(' '+h+' ')<0)d.open=false}catch(e){/*left open*/}};addEventListener('DOMContentLoaded',function(){try{var h=decodeURIComponent(location.hash.slice(1)),t=h&&document.getElementById(h),d=t&&t.closest('details[data-fold]');if(d&&!d.open){d.open=true;t.scrollIntoView()}}catch(e){/*left as it was*/}})}catch(e){/*every section open*/}";

/** The sections the reader opened, as kept on the device; none where the store cannot be read. */
export function openedSections(store: Pick<Storage, 'getItem'> | null): string[] {
  try {
    const v = JSON.parse(store?.getItem(OPEN_KEY) ?? '[]');
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

/** Whether a section starts open: always where it does not fold (`phone`: it folds at this width, the phone's or, for a
 * row, from 900 px); where it folds, only if opened before or the anchor is inside it. */
export function startsOpen(phone: boolean, id: string, opened: string[], anchorInside: boolean, full = false): boolean {
  return !phone || full || anchorInside || opened.includes(id);
}

/** Keep the reader's choice for one section (item 9): open adds it, closed takes it out. */
export function keepChoice(store: Pick<Storage, 'getItem' | 'setItem'> | null, id: string, open: boolean): void {
  if (!store) return;
  const now = openedSections(store).filter((x) => x !== id);
  if (open) now.push(id);
  try {
    store.setItem(OPEN_KEY, JSON.stringify(now));
  } catch {
    /* a full or refused store keeps nothing; the section still opens */
  }
}

/** Whether the address's anchor names this element or something inside it. */
export function anchorIn(el: Element, hash: string): boolean {
  if (!hash || hash.length < 2) return false;
  let id = hash.slice(1);
  try {
    id = decodeURIComponent(id);
  } catch {
    /* as written */
  }
  // The section's own list too: the record's heading stands outside its fold (item 7).
  return el.id === id || ((el as HTMLElement).dataset?.anchors ?? '').split(' ').includes(id) || !!el.querySelector(`[id="${id.replace(/["\\]/g, '\\$&')}"]`);
}

/** A Svelte action for a folding section: the rule on a navigation inside the site (the inline line has done it on a
 * served page, and doing it again changes nothing), then the reader's toggles kept. */
export function foldSection(node: HTMLDetailsElement, id: string) {
  const store = typeof localStorage === 'undefined' ? null : localStorage;
  const phone = foldsHere(!!node.dataset.row);
  /** The page itself opened or closed the section, and its toggle is still to come (round 422): taken for a reader's, it was kept as
   *  a choice, and a section closed above the window was scrolled to, so Back in the lower half of a page landed far from its place. */
  let own = false;
  // A served page's line has ruled already and marked the section; a tap before hydration then stands.
  const ruled = startsOpen(phone, id, openedSections(store), anchorIn(node, location.hash), fullView(store));
  if (!node.dataset.folded) {
    if (node.open !== ruled) { node.open = ruled; own = true; }
  } else if (phone && node.open !== ruled && !fullView(store)) keepChoice(store, id, node.open); // a tap before hydration, kept as any other
  node.dataset.folded = '1';
  let settling = true;
  queueMicrotask(() => (settling = false));
  const onToggle = () => {
    if (own) { own = false; return; } // the page's own, heard a task later than `settling` lasts (round 422)
    // Only a reader's toggle under the phone width is kept; the page's own opening (an anchor, printing) is not.
    if (settling || node.dataset.printing || node.dataset.byview || !foldsHere(!!node.dataset.row) || fullView(store)) return;
    keepChoice(store, id, node.open);
    // Closed from its heading while it stood under the top bar (item 5): the reader lands on the closed row, not on
    // whatever came after the section.
    if (!node.open && node.getBoundingClientRect().top < 0) node.scrollIntoView({ block: 'start' });
  };
  // A link to a section, or to something inside one, opens it and lands on it.
  const onHash = () => {
    if (!node.open && anchorIn(node, location.hash)) {
      node.open = true;
      document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
    }
  };
  // A tap on an in-page link into the section opens it before the browser scrolls, even where the address already holds
  // that anchor (a second tap on the compare row fires no hashchange).
  const onClick = (e: MouseEvent) => {
    const a = (e.target as Element | null)?.closest?.('a[href^="#"]');
    if (a && !node.open && anchorIn(node, a.getAttribute('href') ?? '')) node.open = true;
  };
  node.addEventListener('toggle', onToggle);
  addEventListener('hashchange', onHash);
  document.addEventListener('click', onClick, true);
  return {
    destroy: () => {
      node.removeEventListener('toggle', onToggle);
      removeEventListener('hashchange', onHash);
      document.removeEventListener('click', onClick, true);
    }
  };
}
