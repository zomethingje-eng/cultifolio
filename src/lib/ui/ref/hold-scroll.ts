/**
 * Round 412 (docs/REVIEW-ROUND-412.md; the reviewers' Back from Settings): a species page reached by Back draws its late
 * parts (Late.svelte) and its growing panels after the router has put the page where it was left. The browser's scroll
 * anchoring then moved the reader down by the height of each part drawn above what was in view: 910 px for the year
 * panel, on every Back, so the second landed two sections on. The page is held where it was left instead, while the parts
 * come: anchoring off, and the place set again as the page grows, where it was still too short for it. It lets go at the reader's first
 * touch, wheel, key or press, at a scroll that is not its own, when the page is left, and after three seconds. Round 422: Safari's
 * engine still moves the page by itself as a part is drawn above, and the hold took that for the reader's and let go, 910 px too far down.
 * The two are told apart by what is in view: the browser's move keeps it where it stood, a reader's moves it.
 * Round 432: a page the server drew is held too where a part of it is about to open again (`opens`). And three places are
 * looked at, not the middle alone: the panels' waiting box stood there, was replaced as they came, and the hold let go. Nor is what is in
 * view enough: all three were replaced at once in one Back of twenty in Safari's engine. A scroll down by no more than the page has grown since it
 * was last held is the browser's too, which is how far its anchoring moves a page.
 */
let letGo: (() => void) | null = null;
export const releaseScroll = (): void => letGo?.();

export function holdScroll(y: number, opens = false): void {
  letGo?.();
  if (!(y > 0) || (!opens && document.querySelector('.late-in'))) return; // drawn by the server: every part is there already
  const root = document.documentElement;
  // What stood at three heights of the window when the page was last held, and where.
  let seen: Array<[Element, number]> = [], tall = 0;
  const put = () => {
    if (Math.abs(scrollY - y) > 1) scrollTo({ top: y, behavior: 'instant' });
    tall = root.scrollHeight;
    seen = [0.3, 0.5, 0.8].flatMap((h) => { const e = document.elementFromPoint(innerWidth / 2, innerHeight * h); return e ? [[e, e.getBoundingClientRect().top] as [Element, number]] : []; });
  };
  // A page still too short for the place is at its own end; any other scroll away is somebody's, unless something
  // in view did not move.
  const moved = () => {
    if (Math.abs(scrollY - y) <= 1 || scrollY >= root.scrollHeight - innerHeight - 2) return;
    const down = scrollY - y;
    if ((down > 0 && down <= root.scrollHeight - tall + 1) || seen.some(([e, at]) => e.isConnected && Math.abs(e.getBoundingClientRect().top - at) <= 1)) put();
    else stop();
  };
  const kinds = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;
  const grown = new ResizeObserver(() => requestAnimationFrame(() => { if (letGo === stop) put(); }));
  const stop = () => {
    letGo = null;
    clearTimeout(timer);
    grown.disconnect();
    root.style.overflowAnchor = '';
    removeEventListener('scroll', moved);
    for (const k of kinds) removeEventListener(k, stop);
  };
  const timer = setTimeout(stop, 3000);
  letGo = stop;
  root.style.overflowAnchor = 'none';
  put();
  grown.observe(document.body);
  addEventListener('scroll', moved, { passive: true });
  for (const k of kinds) addEventListener(k, stop, { passive: true });
}
