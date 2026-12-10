/**
 * Still habitat pictures. No tile server is ever contacted: Natural Earth
 * coastlines (public domain) drawn as SVG, one world view with the native
 * range and one regional crop with the open occurrence points. Round
 * eighty-four (G; review W1): the native regions are drawn by their shapes,
 * the range test's own (`regions-drawn.ts`, `scripts/dev/r84g-region-maps.py`),
 * from two static files referenced with <use> as the coastline is, so the sea
 * and the neighbouring countries are no longer painted as range; a region
 * without a shape (three of 369) is still its box.
 * Coordinates in the static coastline files are already y = -lat, so no
 * transform is needed: Chromium stops painting a large path under a
 * negative-scale transform once the viewBox is zoomed in.
 * Rendered as strings so the server can inline them. The coastline itself is
 * a static SVG referenced with <use>, fetched once and cached for every page.
 * A map drawn below the fold names its files in `data-href` rather than `href` (`defer`; round eighty-six, outside
 * review B's 4): `$lib/map/near` turns each into `href` when its map nears the viewport, or before a print, so a phone's
 * first load does not fetch the coastlines while the lead photograph is still on its way.
 */
import type { Box } from '$core/geo';
import { REGION_AT, INSIDE, REGIONS_WORLD, REGIONS_CLOSE, REGIONS_WORLD_ALL } from './regions-drawn';

/**
 * Past this many regions the world map draws them from the one file of every region's world outline (118 kB, kept a day)
 * rather than a file each (round eighty-five): one page in fifteen has more than 30 native regions, up to 157.
 */
export const WORLD_FILE_AT = 30;

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); // the title lands in an attribute too (round twenty-nine, 10)

/** A tenth of a degree is under a pixel at any size these maps are drawn: unrounded coordinates were a third of the origin view's markup (round fifty-two, 5). */
const r1 = (n: number) => Math.round(n * 10) / 10;
/** A thousandth of a degree, for the close-up's lines, whose frame can be a fraction of a degree across. */
const r3 = (n: number) => Math.round(n * 1000) / 1000;
function boxRects(boxes: Box[], cls: string): string {
  return boxes
    .map((b) => {
      if (b.w <= b.e) return `<rect class="${cls}" x="${r1(b.w)}" y="${r1(-b.n)}" width="${r1(b.e - b.w)}" height="${r1(b.n - b.s)}"/>`;
      // antimeridian: two rects
      return `<rect class="${cls}" x="${r1(b.w)}" y="${r1(-b.n)}" width="${r1(180 - b.w)}" height="${r1(b.n - b.s)}"/><rect class="${cls}" x="-180" y="${r1(-b.n)}" width="${r1(b.e + 180)}" height="${r1(b.n - b.s)}"/>`;
    })
    .join('');
}

/** The region a box is (tdwg3.json's box, as every dossier and the catalogue give it), by its south-west corner. */
export const regionOfBox = (b: Box): string | undefined => REGION_AT[`${b.s},${b.w}`];
/** The two coastlines: the world map's (1:110m) and the close-up's (1:50m). */
export const LAND_WORLD = '/maps/land110.svg';
export const LAND_CLOSE = '/maps/land50.svg';
/** A `<use>`'s file: `href`, or `data-href` for a map drawn when it nears the viewport (round eighty-six; outside review B's 4). */
const ref = (href: string, defer: boolean) => `${defer ? 'data-href' : 'href'}="${href}"`;
/**
 * Each region's shape, once a region, from its own file in `dir` (round eighty-five: one small file a region, so a page
 * fetches its own regions' shapes and no others), or from `all` past WORLD_FILE_AT regions; a box no shape is drawn for, as
 * the box itself. What `rangeShapes` draws and `mapFiles` lists, so the two cannot name different files.
 */
function shapeRefs(boxes: Box[], dir: string, all?: string): Array<string | Box> {
  const codes = new Set(boxes.map(regionOfBox).filter(Boolean));
  const many = !!all && codes.size > WORLD_FILE_AT;
  const seen = new Set<string>();
  const out: Array<string | Box> = [];
  for (const b of boxes) {
    const c = regionOfBox(b);
    if (!c) out.push(b);
    else if (!seen.has(c)) { seen.add(c); out.push(many ? `${all}#${c}` : `${dir}${c}.svg#r`); }
  }
  return out;
}
/** The native range: each region's shape (`shapeRefs`); a box no shape is drawn for, as its rectangle. */
function rangeShapes(boxes: Box[], dir: string, all?: string, cls = 'range', defer = false): string {
  return shapeRefs(boxes, dir, all).map((r) => (typeof r === 'string' ? `<use class="${cls}" ${ref(r, defer)}/>` : cls === 'range' ? boxRects([r], 'range') : '')).join('');
}
/** Whether a region's shape holds the whole of a frame (a rectangle wholly inside its shape holds it). */
export function frameInside(b: Box, w: number, n: number, e: number, s: number): boolean {
  const c = regionOfBox(b);
  return !!c && (INSIDE[c] ?? []).some(([rs, rw, rn, re]) => rs <= s && rw <= w && rn >= n && re >= e);
}

/** The share of the world a 3:2 frame shows of the 160° the map draws from north to south: 240° of longitude. */
export const WORLD_WINDOW = 240;
/**
 * Where the world map's window is centred (round 182, the review hand-off's 68.5). The 3:2 frame shows 240° of the 360°;
 * it was always centred on 0°, so everything east of 120°E and west of 120°W was cut: a species of Japan, Korea, New
 * Zealand or eastern Australia had no range and no marker on it (8.5% of pages wholly, 17.6% in part). Now the window
 * slides to hold the range and the marker: the shortest arc of longitude that covers every region's box and the marker,
 * across the date line where that is shorter. Where that arc is wider than the window, the whole world is drawn,
 * letterboxed (`whole`). A page with nothing to place keeps the window on 0°.
 */
export function worldWindow(boxes: Box[], centroid?: { lat: number; lon: number }): { cx: number; whole: boolean } {
  const arcs: Array<[number, number]> = boxes.map((b) => [b.w, b.e >= b.w ? b.e : b.e + 360]);
  if (centroid) arcs.push([centroid.lon, centroid.lon]);
  if (!arcs.length) return { cx: 0, whole: false };
  // The largest gap between the arcs, on the circle: the window is its complement.
  const norm = (x: number) => ((x % 360) + 540) % 360 - 180;
  const iv = arcs.map(([w, e]) => [norm(w), norm(w) + (e - w)] as [number, number]).sort((a, b) => a[0] - b[0]);
  // Merge the arcs, then find the widest gap between consecutive merged arcs (the last to the first, round the world).
  const merged: Array<[number, number]> = [];
  for (const [w, e] of iv) {
    const last = merged[merged.length - 1];
    if (last && w <= last[1]) last[1] = Math.max(last[1], e); else merged.push([w, e]);
  }
  let start = merged[0][0], end = merged[merged.length - 1][1];
  let gap = merged[0][0] + 360 - end; // round the world, from the last arc's end to the first's start
  for (let i = 1; i < merged.length; i++) {
    const g = merged[i][0] - merged[i - 1][1];
    if (g > gap) { gap = g; start = merged[i][0]; end = merged[i - 1][1] + 360; }
  }
  if (gap <= 0) return { cx: 0, whole: true };
  const span = end - start;
  if (span > WORLD_WINDOW) return { cx: 0, whole: true };
  const cx = norm((start + end) / 2);
  // Keep the window on 0° where 0° already holds everything, as every map did before.
  const fits0 = arcs.every(([w, e]) => w >= -WORLD_WINDOW / 2 && e <= WORLD_WINDOW / 2);
  if (fits0) return { cx: 0, whole: false };
  return { cx: Math.round(cx * 10) / 10, whole: false };
}

export function worldSvg(boxes: Box[], centroid?: { lat: number; lon: number }, title = 'World map', defer = false): string {
  const { cx, whole } = worldWindow(boxes, centroid);
  // The land and the range drawn again a world to the east or west where the window crosses the date line.
  const copies = whole ? [0] : [0, ...(cx + WORLD_WINDOW / 2 > 180 ? [360] : []), ...(cx - WORLD_WINDOW / 2 < -180 ? [-360] : [])];
  const layer = (dx: number) =>
    (dx ? `<g transform="translate(${dx} 0)">` : '') +
    `<use class="land" ${ref(`${LAND_WORLD}#land`, defer)}/>` +
    rangeShapes(boxes, REGIONS_WORLD, REGIONS_WORLD_ALL, 'range', defer) +
    (dx ? '</g>' : '');
  const pinLon = centroid ? (centroid.lon < cx - 180 ? centroid.lon + 360 : centroid.lon > cx + 180 ? centroid.lon - 360 : centroid.lon) : 0;
  const x0 = whole ? -180 : cx - 180;
  return (
    `<svg class="map map-world" viewBox="${x0} -85 360 160" preserveAspectRatio="${whole ? 'xMidYMid meet' : 'xMidYMid slice'}" role="img" aria-label="${esc(title)}"${cx ? ` data-window="${cx}"` : ''}>` +
    `<rect class="sea" x="${x0}" y="-90" width="360" height="180"/>` +
    copies.map(layer).join('') +
    (centroid ? `<circle class="pin" cx="${pinLon}" cy="${-centroid.lat}" r="2.2"/>` : '') +
    `</svg>`
  );
}

/** A step of 1, 2 or 5 times a power of ten, the nearest at or over `x`. */
const niceStep = (x: number) => { const p = 10 ** Math.floor(Math.log10(x)); return [1, 2, 5, 10].map((m) => m * p).find((v) => v >= x) ?? 10 * p; };
/** A step of 1, 2 or 5 times a power of ten, the nearest at or under `x`. */
const niceUnder = (x: number) => { const p = 10 ** Math.floor(Math.log10(x)); return [5, 2, 1].map((m) => m * p).find((v) => v <= x) ?? p; };
const pct = (n: number) => `${Math.round(n * 1000) / 10}%`;

/**
 * What the close-up adds around its points (round eighty-two; the independent review's 12: no place names and no scale):
 * a light graticule, a scale bar, and the page's own native regions named where they fall in the frame. The lines are in
 * the SVG; the words are HTML laid over it, placed by share of the frame, so they are the page's own size and font at any
 * width (an SVG's text scales with its frame: 9 px on a 320 px phone, 16 px on a desktop).
 */
/**
 * Where each region's name may be written: rectangles [s, w, n, e] wholly inside its drawn shape (`./region-labels`,
 * written by scripts/dev/r86m-label-rects.py). A table of about 38 kB, so the browser's script does not carry it: the
 * server draws the page's close-up with it, and a move inside the app loads it when it draws one (the species page).
 */
export type LabelAt = Readonly<Record<string, ReadonlyArray<readonly [number, number, number, number]>>>;

function closeUp(w: number, n: number, e: number, s: number, labels: ReadonlyArray<{ name: string; box: Box }>, points: ReadonlyArray<readonly [number, number]> = [], labelAt?: LabelAt): { lines: string; words: string } {
  const W = e - w, H = n - s;
  // The frame's own 3:2 box, the view fitted into it ("meet"): where a degree falls, as a share of the box.
  const k = Math.min(1.5 / W, 1 / H), ox = (1.5 - W * k) / 2, oy = (1 - H * k) / 2;
  const fx = (lon: number) => (ox + (lon - w) * k) / 1.5, fy = (lat: number) => oy + (n - lat) * k;
  // Graticule: about three to six lines across, at a round number of degrees.
  const g = niceStep(Math.max(W, H) / 5);
  let lines = '';
  for (let x = Math.ceil(w / g) * g; x <= e; x += g) lines += `<line class="grat" x1="${r3(x)}" y1="${r3(-n)}" x2="${r3(x)}" y2="${r3(-s)}"/>`;
  for (let y = Math.ceil(s / g) * g; y <= n; y += g) lines += `<line class="grat" x1="${r3(w)}" y1="${r3(-y)}" x2="${r3(e)}" y2="${r3(-y)}"/>`;
  // Scale bar: along the frame's foot, a round distance about a fifth of its width, measured at that latitude (the map
  // is drawn in plain degrees, so a degree of longitude is shorter away from the equator, and the bar says where it holds).
  const footLat = s + H * 0.06;
  const kmPerDeg = 111.32 * Math.cos((footLat * Math.PI) / 180);
  let words = '';
  // What a name must not cover: the scale bar and its words, as shares of the frame.
  const avoid: Array<[number, number, number, number]> = [];
  if (kmPerDeg > 1) {
    const km = niceUnder((W * kmPerDeg) / 5);
    const deg = km / kmPerDeg;
    const x0 = w + W * 0.04;
    lines += `<line class="scale" x1="${r3(x0)}" y1="${r3(-footLat)}" x2="${r3(x0 + deg)}" y2="${r3(-footLat)}"/>`;
    words += `<span class="mscale" style="left:${pct(fx(x0))};top:${pct(fy(footLat))}">${km.toLocaleString('en-US')}\u00a0km</span>`;
    avoid.push([fx(x0) - 0.01, fy(footLat) - 0.1, Math.max(fx(x0 + deg), fx(x0) + 0.16) + 0.01, fy(footLat) + 0.02]);
  }
  // The records, where they are few enough to see one by one (a name over one of three dots hides a third of them).
  const dotsAt = points.length <= 40 ? points.map(([la, lo]) => [fx(lo), fy(la)] as const) : [];
  // A region whose shape holds the whole frame is said once, as the frame's place, not painted over it as a name in a
  // field of colour (round eighty-four, W1: Echeveria desmetiana's close-up was one green field, "Mexico Central").
  const within = labels.find((l) => frameInside(l.box, w, n, e, s));
  if (within) return { lines, words: words + `<span class="mlab mlab-in" style="left:50%;top:10%">Inside ${esc(within.name)}</span>` };
  // The regions' names, largest box first, none over another, over the scale bar's words or over a record (round
  // eighty-five; outside review A20, W4: "ItalyYugoslavia", "20Spain km", Argentina Northwest over one of Echinopsis
  // thelegona's three dots). Each is tested where it is drawn, after the clamp (before, it was tested where it would have
  // been, so two names clamped to one edge ran together); where it would cover something, a place one or two lines above
  // or below is tried, else the name is left out (the regions are listed beside the map).
  // And each is written only on its own region's land (round eighty-six; review P's P1): at the middle of the largest of
  // its rectangles inside its shape that the frame shows, and at any place tried only if that place is inside one of them.
  // It was the middle of the region's box clipped to the frame, which for an L-shaped region cut by the frame is another
  // region's land: Hoodia alstonii's close-up wrote "Cape Provinces" across southern Namibia. A region the table does not
  // have (a box drawn as a box) is its box; one it has but was not given (`labelAt` not yet loaded) is not named.
  const placed: Array<[number, number, number, number]> = [];
  /** Where each name placed belonged, before it was moved off a record or the scale bar. */
  const homes: number[][] = [];
  const order = [...labels].sort((a, b) => (b.box.n - b.box.s) * (b.box.e - b.box.w) - (a.box.n - a.box.s) * (a.box.e - a.box.w));
  const over = (box: readonly number[], p: readonly number[]) => !(box[2] < p[0] || box[0] > p[2] || box[3] < p[1] || box[1] > p[3]);
  const onName = (box: readonly number[]) => placed.some((p) => over(box, p));
  const hits = (box: readonly number[]) => onName(box) || avoid.some((p) => over(box, p)) || dotsAt.some(([dx, dy]) => dx >= box[0] && dx <= box[2] && dy >= box[1] && dy <= box[3]);
  for (const l of order.slice(0, 8)) {
    const b = l.box;
    if (b.w > b.e || b.e < w || b.w > e || b.n < s || b.s > n) continue; // outside the frame, or across the antimeridian
    const code = regionOfBox(b);
    const rects: ReadonlyArray<readonly [number, number, number, number]> = code ? (labelAt?.[code] ?? []) : [[b.s, b.w, b.n, b.e]];
    // Its own land in the frame, as shares of the frame [x0, y0, x1, y1], the largest first.
    const own = rects
      .map(([rs, rw, rn, re]) => [Math.max(rs, s), Math.max(rw, w), Math.min(rn, n), Math.min(re, e)] as const)
      .filter(([cs, cw, cn, ce]) => cs <= cn && cw <= ce)
      .sort((p, q) => (q[2] - q[0]) * (q[3] - q[1]) - (p[2] - p[0]) * (p[3] - p[1]))
      .map(([cs, cw, cn, ce]) => [fx(cw), fy(cn), fx(ce), fy(cs)] as const);
    if (!own.length) continue;
    /** On its own land (a point region's rectangle has no size: only its point, unmoved, is on it). */
    const onOwn = (x: number, y: number) => own.some(([x0, y0, x1, y1]) => x >= x0 - 1e-9 && x <= x1 + 1e-9 && y >= y0 - 1e-9 && y <= y1 + 1e-9);
    // Its room, as a share of the frame: about 0.6 em a letter at a frame of about 300 px, 1.4 em tall.
    const hw = Math.min(0.45, (l.name.length * 0.0125)), hh = 0.045;
    const spots = own.flatMap(([x0, y0, x1, y1]) => [0, -2.4 * hh, 2.4 * hh, -4.8 * hh, 4.8 * hh].map((dy) => {
      const x = Math.min(Math.max((x0 + x1) / 2, 0.02 + hw), 0.98 - hw), y = Math.min(Math.max((y0 + y1) / 2 + dy, 0.06), 0.88);
      return [x, y, [x - hw, y - hh, x + hw, y + hh]] as const;
    })).filter(([x, y]) => onOwn(x, y));
    if (!spots.length) continue;
    // Over another name, or where another name belonged: left out, as before (a name moved off its region for another
    // name misleads).
    if (onName(spots[0][2]) || homes.some((p) => over(spots[0][2], p))) continue;
    const at = spots.find(([, , box]) => !hits(box));
    if (!at) continue;
    homes.push([...spots[0][2]]);
    placed.push([...at[2]] as [number, number, number, number]);
    words += `<span class="mlab" style="left:${pct(at[0])};top:${pct(at[1])}">${esc(l.name)}</span>`;
  }
  return { lines, words };
}

/** A number as short as SVG reads it, to `places` decimals: no leading zero and no trailing ones ("-0.50" is "-.5"). */
export const short = (n: number, places: number): string => {
  let s = n.toFixed(places);
  if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '');
  if (s === '-0') return '0';
  return s.replace(/^(-?)0\./, '$1.');
};

/**
 * The open records as dots (round eighty-three; the species page's weight): each a path of no length, which a round cap
 * draws as a disc as wide as the stroke, in one group that carries the class and the stroke's width. Each record is still
 * its own shape, so where records overlap the half-transparent dots still darken as the circles did; but a dot was 68
 * bytes as a circle with its class, radius and coordinates to a thousandth of a degree, and is about 27 now: Sempervivum
 * tectorum's 1,052 were 72 kB of its page. A coordinate is kept to a quarter of a dot's radius or finer, a tenth of a
 * pixel or less at the sizes the map is drawn.
 */
export function dots(points: ReadonlyArray<readonly [number, number]>, r: number): string {
  if (!points.length) return '';
  const places = Math.min(4, Math.max(1, Math.ceil(Math.log10(4 / r))));
  let out = `<g class="occ" stroke-width="${short(2 * r, places + 1)}">`;
  for (const p of points) { const y = short(-p[0], places); out += `<path d="M${short(p[1], places)}${y.startsWith('-') ? '' : ' '}${y}h0"/>`; }
  return out + '</g>';
}

/**
 * The open records as the close-up draws them (round eighty-five; reviews D9, W4): each one's place, and a third element, 1,
 * for a record the coast reach or an island took, which lies off the coast the map draws (an islet the coastline file does
 * not draw, or a record rounded out to sea), so the map draws it as a ring and says what a ring is.
 */
export type MapPoint = [number, number] | [number, number, 1];
export function mapPoints(o: { open: ReadonlyArray<readonly [number, number, ...unknown[]]>; edge?: { coast?: readonly number[]; island?: readonly number[] } }): MapPoint[] {
  const sea = new Set([...(o.edge?.coast ?? []), ...(o.edge?.island ?? [])]);
  return o.open.map((p, i) => (sea.has(i) ? [p[0], p[1], 1] : [p[0], p[1]]));
}

/** The close-up's frame (west, north, east, south), or null where there is nothing to frame (it is then the world map). */
function closeFrame(boxes: Box[], points: ReadonlyArray<readonly [number, number, ...unknown[]]>, centroid?: { lat: number; lon: number }): { w: number; n: number; e: number; s: number } | null {
  // Frame: union of boxes (or point extent), padded, aspect ~ 4:3, clamped to the world.
  let s = 90,
    w = 180,
    n = -90,
    e = -180;
  const feed = (la: number, lo: number) => {
    s = Math.min(s, la);
    n = Math.max(n, la);
    w = Math.min(w, lo);
    e = Math.max(e, lo);
  };
  // Frame on the records when there are enough of them (that is where the plant lives); the range
  // boxes are only the fallback frame, and are still drawn faintly for context.
  if (points.length >= 3) {
    // trim the 5% most outlying points so one misplaced record does not zoom the map out to a continent
    const lats = points.map((p) => p[0]).sort((a, b) => a - b);
    const lons = points.map((p) => p[1]).sort((a, b) => a - b);
    const q = (xs: number[], f: number) => xs[Math.min(xs.length - 1, Math.max(0, Math.round((xs.length - 1) * f)))];
    feed(q(lats, 0.05), q(lons, 0.05));
    feed(q(lats, 0.95), q(lons, 0.95));
    if (centroid) feed(centroid.lat, centroid.lon);
  } else {
    for (const b of boxes) {
      feed(b.s, b.w);
      feed(b.n, b.e);
    }
    for (const p of points) feed(p[0], p[1]);
  }
  if (n < s) return null;
  const pad = Math.max(1, (n - s) * 0.35, (e - w) * 0.2);
  s = Math.max(-85, s - pad);
  n = Math.min(85, n + pad);
  w = Math.max(-180, w - pad);
  e = Math.min(180, e + pad);
  // enforce 3:2 without squashing
  const want = ((e - w) * 2) / 3;
  if (n - s < want) {
    const c = (n + s) / 2;
    s = Math.max(-85, c - want / 2);
    n = Math.min(85, c + want / 2);
  } else {
    const wantW = ((n - s) * 3) / 2;
    const c = (w + e) / 2;
    w = Math.max(-180, c - wantW / 2);
    e = Math.min(180, c + wantW / 2);
  }
  return { w, n, e, s };
}
/** The boxes a frame shows (a box across the antimeridian is kept). */
const inFrame = (boxes: Box[], f: { w: number; n: number; e: number; s: number }) => boxes.filter((b) => b.w > b.e || !(b.e < f.w || b.w > f.e || b.n < f.s || b.s > f.n));

/**
 * Every file the page's two maps draw from (`worldSvg` and `regionSvg` of the same range and records), without drawing
 * them: what the service worker keeps with a species page it carries over an update, so the page opens offline with its
 * maps (round eighty-six; review C's C4). Paths, without the fragment.
 */
export function mapFiles(boxes: Box[], points: ReadonlyArray<readonly [number, number, ...unknown[]]>, centroid?: { lat: number; lon: number }): string[] {
  const out = new Set<string>([LAND_WORLD]);
  const add = (refs: Array<string | Box>) => { for (const r of refs) if (typeof r === 'string') out.add(r.split('#')[0]); };
  add(shapeRefs(boxes, REGIONS_WORLD, REGIONS_WORLD_ALL));
  const f = closeFrame(boxes, points, centroid);
  if (f) { out.add(LAND_CLOSE); add(shapeRefs(inFrame(boxes, f), REGIONS_CLOSE)); }
  return [...out];
}

export function regionSvg(boxes: Box[], allPoints: ReadonlyArray<MapPoint>, centroid?: { lat: number; lon: number }, title = 'Regional map', labels: ReadonlyArray<{ name: string; box: Box }> = [], defer = false, labelAt?: LabelAt): string {
  const points = allPoints.map((p) => [p[0], p[1]] as [number, number]);
  const f = closeFrame(boxes, points, centroid);
  if (!f) return worldSvg([], centroid, title, defer);
  const { w, n, e, s } = f;
  const r = Math.max(0.05, (e - w) / 220);
  const framed = inFrame(boxes, f);
  const atSea = allPoints.filter((p) => p[2] === 1);
  const pts = dots(allPoints.filter((p) => p[2] !== 1).map((p) => [p[0], p[1]] as const), r) + (atSea.length ? `<g class="occ-sea" stroke-width="${short(r * 0.6, 4)}">${atSea.map((p) => `<circle cx="${short(p[1], 4)}" cy="${short(-p[0], 4)}" r="${short(r, 4)}"/>`).join('')}</g>` : '');
  const up = closeUp(w, n, e, s, labels, points, labelAt);
  if (atSea.length) up.words += `<span class="mkey">○ ${atSea.length === 1 ? 'a record' : `${atSea.length} records`} off the drawn coast</span>`;
  // The words over the map are for the eye: the map's name says what it is, and the regions are listed beside it.
  return (
    `<div class="mapwrap">` +
    `<svg class="map map-region" viewBox="${w} ${-n} ${e - w} ${n - s}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(title)}">` +
    `<rect class="sea" x="-180" y="-90" width="360" height="180"/>` +
    `<use class="land" ${ref(`${LAND_CLOSE}#land`, defer)}/>` +
    up.lines +
    // Only the regions the frame shows: a page of many regions asks for the few its close-up draws (round eighty-five).
    // Each region's own outline is laid as land first, so an island the 1:50m coastline does not draw (Genovesa, the Poor
    // Knights) is land under its range and its records, and the range's edge and the land's coincide (W4).
    rangeShapes(framed, REGIONS_CLOSE, undefined, 'land', defer) +
    rangeShapes(framed, REGIONS_CLOSE, undefined, 'range', defer) +
    pts +
    (centroid ? `<circle class="pin" cx="${centroid.lon}" cy="${-centroid.lat}" r="${r * 2.5}"/>` : '') +
    `</svg>` +
    (up.words ? `<div class="mwords" aria-hidden="true">${up.words}</div>` : '') +
    `</div>`
  );
}
