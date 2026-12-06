/**
 * Where a space's page goes back to after Save, when a species page opened it to set a figure (round 210; the review
 * hand-off's 80.4): a species page of this site, at most with an anchor, and nothing else, so an address in a link can
 * never send the reader to another site or another kind of page.
 */
const BACK_OK = /^\/species\/[a-z0-9-]+(#[a-z0-9-]+)?$/;
export function backTo(v: string | null | undefined): string | null {
  return v && BACK_OK.test(v) ? v : null;
}
