/**
 * Round 412 (docs/REVIEW-ROUND-412.md; the reviewers' Back from Settings): a species page reached by Back draws its late
 * parts (Late.svelte) and its growing panels after the router has put the page where it was left. The browser's scroll
 * anchoring then moved the reader down by the height of each part drawn above what was in view: 910 px for the year
 * panel, on every Back, so the second landed two sections on. The page is held where it was left instead, while the parts
 * come: anchoring off, and the place set again as the page grows, where it was still too short for it. It lets go at the reader's first
 * touch, wheel, key or press, at any scroll that is not its own, when the page is left, and after three seconds.
 */
let letGo: (() => void) | null = null;
export const releaseScroll = (): void => letGo?.();

export function holdScroll(y: number): void {
  letGo?.();
  if (!(y > 0) || document.querySelector('.late-in')) return; // drawn by the server: every part is there already
  const root = document.documentElement;
  const put = () => { if (Math.abs(scrollY - y) > 1) scrollTo({ top: y, behavior: 'instant' }); };
  // A page still too short for the place is at its own end; any other scroll away is somebody's.
  const moved = () => { if (Math.abs(scrollY - y) > 1 && scrollY < root.scrollHeight - innerHeight - 2) stop(); };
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
