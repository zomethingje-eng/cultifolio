/**
 * The site's own copy of a photograph (round 109; the first hand-off's round 6): the path a copy of a source's address is
 * kept at in the site's photograph bucket (cultifolio-img), served from img.cultifolio.com. One pure function, the same for the copy step
 * (scripts/img-copy.ts) and, from round 111, the pages, so a path is never worked out two ways.
 *
 * - iNaturalist (its open-data bucket and static.inaturalist.org, one photo id across both): `inat/<photo id>/<size>.<ext>`,
 *   the extension the source's own, lower-cased, `jpg` where it gives none (`medium.`).
 * - GBIF's image cache of an occurrence's media: `gbif/<width>/<occurrence>/<media hash>.jpg`; another address on the
 *   cache, `gbif/<width>/h/<hash of the address>.jpg`.
 * - Wikimedia Commons: `commons/<two hex>/<hash of the address>.<ext>`. A Commons file name can hold characters a Windows
 *   file name cannot and run past its 260-character path, so the copy's name is a hash of the whole address (FNV-1a,
 *   64 bits: at four million copies the chance of two sharing one is about one in a million million).
 *
 * - A picture from a paper (round 454): `paper/<its id>/<width>.jpg`, which is no copy of an address elsewhere: the site cut
 *   it from the paper's figure (scripts/paper-photos.ts), and its address is this one.
 *
 * Every path ends in an image's extension: Cloudflare's cache keeps a file by its extension, and a `.txt` came back
 * DYNAMIC when the bucket was checked (22 November 2026). An address of any other host, or of a kind of file a page does
 * not show as a photograph, has no copy (null), and a page keeps its source's address.
 */
export const IMG_ORIGIN = 'https://img.cultifolio.com';

const INAT = /^https:\/\/(?:inaturalist-open-data\.s3\.amazonaws\.com|static\.inaturalist\.org)\/photos\/(\d+)\/(square|small|medium|large|original)\.(\w*)$/;
const GBIF_OCC = /^https:\/\/api\.gbif\.org\/v1\/image\/cache\/fit-in\/(\d+)x\/occurrence\/(\d+)\/media\/([0-9a-f]{32})$/;
const GBIF_ANY = /^https:\/\/api\.gbif\.org\/v1\/image\/cache\/fit-in\/(\d+)x\/(.+)$/;
const COMMONS = /^https:\/\/upload\.wikimedia\.org\/[^?#]+\.([A-Za-z]+)$/;
const PAPER = /^https:\/\/img\.cultifolio\.com\/(paper\/PMC\d+-f\d+-[a-z0-9]+\/\d+\.jpg)$/;
/** The kinds of file a copy is kept of: what the reference's photographs are (the corpus held jpg, jpeg, png, gif and one webp on 22 November 2026). */
const IMAGE_EXT = new Set(['jpg', 'jpeg', 'png', 'gif', 'webp']);

/** FNV-1a, 64 bits, of the address's UTF-8 bytes, as 16 hex digits: the same in the browser, the Worker and Node. */
export function fnv64(s: string): string {
  let h = 0xcbf29ce484222325n;
  for (const b of new TextEncoder().encode(s)) h = BigInt.asUintN(64, (h ^ BigInt(b)) * 0x100000001b3n);
  return h.toString(16).padStart(16, '0');
}

/** The copy's path in the bucket (no leading slash), or null where a photograph at this address is not copied. */
export function imgKey(url: string): string | null {
  let m = PAPER.exec(url);
  if (m) return m[1];
  m = INAT.exec(url);
  if (m) {
    const ext = (m[3] || 'jpg').toLowerCase();
    return IMAGE_EXT.has(ext) ? `inat/${m[1]}/${m[2]}.${ext}` : null;
  }
  m = GBIF_OCC.exec(url);
  if (m) return `gbif/${m[1]}/${m[2]}/${m[3]}.jpg`;
  m = GBIF_ANY.exec(url);
  if (m) return `gbif/${m[1]}/h/${fnv64(url)}.jpg`;
  m = COMMONS.exec(url);
  if (m) {
    const ext = m[1].toLowerCase();
    if (!IMAGE_EXT.has(ext)) return null;
    const h = fnv64(url);
    return `commons/${h.slice(0, 2)}/${h}.${ext}`;
  }
  return null;
}

/**
 * The copy's address on img.cultifolio.com, or the source's own where it has none. From round 111 every place a page
 * shows a reference photograph asks this of the address `photoAt`, `photoOf`, `srcsetOf` and `shownAt` give, which stay
 * the source's (the copy step reads the same functions for what to copy, `img-wanted.ts`); r111a reads src/ for a place
 * that does not.
 */
/**
 * The hosts whose copies the pages ask for: those whose copy is complete. On 23 November 2026 iNaturalist's (3,829,568)
 * and GBIF's (111,110) were; Wikimedia Commons' was about a third done, its thumbnails made on request at two at a time.
 * On 28 November 2026 the copy of every photograph the pages and the index ask (4,201,067) was done but for 252 gone at
 * their source (bulk/img/gone.txt) and 28 of iNaturalist's not answered, so round 134 adds `commons`: no page asks
 * upload.wikimedia.org now, and the site's image policy no longer names it.
 */
export const SERVED: ReadonlySet<string> = new Set(['inat', 'gbif', 'commons', 'paper']);
/** Whether the pages ask this copy (its path's first part is a served host's). */
export const servedKey = (k: string | null): k is string => !!k && SERVED.has(k.split('/')[0]);
export const imgUrl = (url: string): string => {
  const k = imgKey(url);
  return servedKey(k) ? `${IMG_ORIGIN}/${k}` : url;
};
/**
 * Round 164 (the look hand-off's 58, the owner's decision of 2 December 2026): the lead photograph's sizes a desktop can
 * take (`leadBig` in src/lib/dossier/img-wanted.ts) are served made again as JPEG at quality 80 (mozjpeg), the same
 * photograph at the same pixel size, under `q80/` beside the copy they are made from (scripts/img-lead.ts). Only a JPEG's:
 * a PNG or a GIF keeps its copy as it is. Where making it again saved less than a tenth, the copy's own bytes are kept
 * under the same path, so every lead the copy step reached has its `q80/` path.
 */
export const leadKey = (url: string): string | null => {
  const k = imgKey(url);
  // A paper's picture is made once, at the quality it is served at (round 454): there is no copy to make lighter.
  return k && /\.jpe?g$/.test(k) && !k.startsWith('paper/') ? `q80/${k}` : null;
};
/**
 * Whether the pages ask the `q80/` copies: once every lead's is made (the backlog's run; then each day's `img` step). On
 * 2 December 2026 the backlog made 48,086 of the 48,087 (18.5 GB of copies to 5.9 GB); the one left is a Commons
 * photograph gone at its source, whose copy is not up either (bulk/img/gone.txt; scripts/dev/r164-left.ts).
 */
export const LEAD_Q80 = true;
/** A lead's large size: its `q80/` copy once the pages ask them, else its copy (`imgUrl`). */
export const leadImgUrl = (url: string): string => {
  const k = leadKey(url);
  return LEAD_Q80 && k && servedKey(imgKey(url)) ? `${IMG_ORIGIN}/${k}` : imgUrl(url);
};
/**
 * Round 206 (the review hand-off's 78.1): whether the pages ask the `q80/` copies of the 500 px sizes a phone's lead and
 * the slots of that size show (`phoneWanted` and `rowPhone` in src/lib/dossier/img-wanted.ts). Off until the step that
 * makes them (scripts/img-lead.ts, the daily plan's `img` step or alone) has made every one: a page that asked a copy not
 * yet made would show no photograph. Turned on by the round that records that run.
 *
 * Round 239 (REVIEW-2's 86): on. The daily run of 7 December 2026 made every one (103,071 sizes wanted at quality 80, the
 * phone's among them; 0 left), and the bucket's own listing holds every `q80/` path the pages ask (docs/REVIEW-ROUND-239.md).
 * From here a `q80/` size the day's `img` step could not make holds the day's upload (scripts/img-copy.ts), so no page goes
 * up asking one that is not there.
 */
export const LEAD_PHONE_Q80 = true;
/** A 500 px lead or slot's photograph: its `q80/` copy once the pages ask them (`LEAD_PHONE_Q80`), else its copy. */
export const phoneImgUrl = (url: string): string => {
  const k = leadKey(url);
  return LEAD_PHONE_Q80 && k && servedKey(imgKey(url)) ? `${IMG_ORIGIN}/${k}` : imgUrl(url);
};
/** A `srcset` of sources' addresses (`srcsetOf`), each its copy's (round 111); those in `lead`, the lead's large sizes, at quality 80 (round 164). */
export const imgSrcset = (s: string | undefined, lead?: ReadonlySet<string>): string | undefined => (s ? s.split(', ').map((x) => { const m = /^(\S+)( \d+w)$/.exec(x); const at = (u: string) => (lead?.has(u) ? leadImgUrl(u) : imgUrl(u)); return m ? `${at(m[1])}${m[2]}` : at(x); }).join(', ') : undefined);
/** The origins a page's photographs come from, for a `preconnect`: the copies' one host, once (round 111; was `photoHosts`). */
export const imgHosts = (urls: Array<string | null | undefined>): string[] => (urls.some((u) => !!u && (u.startsWith(`${IMG_ORIGIN}/`) || servedKey(imgKey(u)))) ? [IMG_ORIGIN] : []);
