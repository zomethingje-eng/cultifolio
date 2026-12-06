/**
 * What a print leaves out (round 208; the review hand-off's 78.6, on the coordinator's terms of 5 December 2026).
 *
 * A browser's print does not wait for a map's files or a photograph asked for when the print begins (round 86's U1), so
 * a map not yet drawn printed as sea and a photograph not yet loaded as an empty frame. Since a phone no longer fetches
 * them at idle, a print taken there with nothing scrolled to would print exactly that. So, as a print begins, every map
 * not drawn and every photograph not loaded on this device is left out of the print, and one short line says so where
 * it was, with the page's address, where they are. Nothing changes on the screen: the marks and the lines are for print
 * alone, and `afterprint` takes them away. Returns the undo.
 */
export const UNPRINTED = 'data-unprinted';
const LINE = 'unprinted';

/**
 * A map is drawn once every shape of it has its file: none still waits to be named (`use[data-href]`, $lib/map/near),
 * and none named has nothing to show yet. The map row names every file as a print begins (its own `beforeprint`), and a
 * file named then has not come by the time the page is printed: such a shape has no box yet.
 */
const undrawn = (box: HTMLElement) => [...box.querySelectorAll('use')].some((u) => {
  if (u.hasAttribute('data-href')) return true;
  try {
    const b = (u as SVGGraphicsElement).getBBox();
    return b.width === 0 && b.height === 0;
  } catch {
    return false; // a shape not laid out (its map hidden) prints nothing either way
  }
});
/** A photograph has loaded when the browser has it whole; one never asked for, or broken, has not. */
const unloaded = (im: HTMLImageElement) => !(im.complete && im.naturalWidth > 0);

export function mapLine(address: string): string {
  return `This map was not drawn on this device before printing. It is on the page at ${address}`;
}
export function photosLine(n: number, address: string): string {
  return `${n === 1 ? 'One photograph here was' : `${n} photographs here were`} not loaded on this device before printing. ${n === 1 ? 'It is' : 'They are'} on the page at ${address}`;
}

export function markUnprinted(root: HTMLElement, address: string, doc: Document = document): () => void {
  const marked: HTMLElement[] = [];
  const lines: HTMLElement[] = [];
  const line = (after: HTMLElement, text: string) => {
    const p = doc.createElement('p');
    p.className = LINE;
    p.textContent = text;
    after.insertAdjacentElement('afterend', p); // not `after()`: the Workers types' Element shadows the DOM's there
    lines.push(p);
  };
  for (const box of root.querySelectorAll<HTMLElement>('.mapbox')) {
    if (!undrawn(box)) continue;
    box.setAttribute(UNPRINTED, '');
    marked.push(box);
    line(box, mapLine(address));
  }
  // Photographs, by the list they are in: each left out, and one line under the list for those of it.
  const byList = new Map<HTMLElement, number>();
  for (const im of root.querySelectorAll<HTMLImageElement>('img')) {
    if (!unloaded(im as HTMLImageElement) || im.closest(`[${UNPRINTED}]`) || !(im as HTMLElement).getClientRects().length) continue;
    const tile = im.closest<HTMLElement>('a, li, figure') ?? im; // a photograph's tile: its link, its list item or its figure
    tile.setAttribute(UNPRINTED, '');
    marked.push(tile);
    const list = tile.parentElement ?? tile;
    byList.set(list, (byList.get(list) ?? 0) + 1);
  }
  for (const [list, n] of byList) line(list, photosLine(n, address));
  return () => {
    for (const e of marked) e.removeAttribute(UNPRINTED);
    for (const p of lines) p.remove();
  };
}
