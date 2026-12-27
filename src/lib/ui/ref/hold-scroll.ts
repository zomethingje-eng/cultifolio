/**
 * Round 412 (docs/REVIEW-ROUND-412.md; the reviewers' Back from Settings): a species page reached by Back draws its late
 * parts (Late.svelte) and its growing panels after the router has put the page where it was left. The browser's scroll
 * anchoring then moved the reader down by the height of each part drawn above what was in view: 910 px for the year
 * panel, on every Back, so the second landed two sections on. The page is held where it was left instead, while the parts
 * come: anchoring off, and the place set again as the page grows, where it was still too short for it. It lets go at the reader's first
 * touch, wheel, key or press, at a scroll that is not its own, when the page is left, and after three seconds. Round 422: Safari's
 * engine still moves the page by itself as a part is drawn above, and the hold took that for the reader's and let go, 910 px too far down.
 * The two are told apart by what is in view: the browser's move keeps it where it stood, a reader's moves it.
 */
let letGo: (() => void) | null = null;
export const releaseScroll = (): void => letGo?.();

export function holdScroll(y: number): void {
  letGo?.();
  if (!(y > 0) || document.querySelector('.late-in')) return; // drawn by the server: every part is there already
  const root = document.documentElement;
  // What stood in the middle of the window when the page was last held, and where.
  let seen: Element | null = null, at = 0;
  const put = () => {
    if (Math.abs(scrollY - y) > 1) scrollTo({ top: y, behavior: 'instant' });
    seen = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
    at = seen?.getBoundingClientRect().top ?? 0;
  };
  // A page still too short for the place is at its own end; any other scroll away is somebody's, unless what is
  // in view did not move.
  const moved = () => {
    if (Math.abs(scrollY - y) <= 1 || scrollY >= root.scrollHeight - innerHeight - 2) return;
    if (seen?.isConnected && Math.abs(seen.getBoundingClientRect().top - at) <= 1) put();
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
