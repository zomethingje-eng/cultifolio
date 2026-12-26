/**
 * The `Secure` attribute for the two cookies the pages write (the units, and the hemisphere for the species
 * pages): sent over HTTPS only, as the whole site is (round eighty-two; the independent review's 33). Left off on a page
 * served over plain HTTP, which is only a local server (the browser suite's, `vite dev`): Safari's engine does not keep
 * a `Secure` cookie written there, and the units would not stick.
 */
export const secureAttr = (protocol: string = typeof location !== 'undefined' ? location.protocol : 'https:'): string => (protocol === 'https:' ? '; secure' : '');

/**
 * The hemisphere cookie's values: the reader's side, and on a species page, with an "h", that they last chose each
 * habitat's own months (round 409), so the server draws those from the first paint. Anything else is no answer. The held
 * pages are keyed by the same values, one copy for each (hooks.server.ts).
 */
export const HEMI_VALUES = ['n', 's', 'nh', 'sh'] as const;
export function readHemi(v: string | undefined): { lat: 1 | -1 | null; own: boolean; key: string } {
  const ok = (HEMI_VALUES as readonly string[]).includes(v ?? '');
  return { lat: !ok ? null : v![0] === 's' ? -1 : 1, own: ok && v!.length === 2, key: ok ? v! : '' };
}
