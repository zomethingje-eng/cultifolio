/**
 * A report's photograph (round 139; GROWERS rounds 33 a and 34 c): re-encoded on the device, long edge 1,600 px at most, so
 * nothing of its metadata survives; and refused by the server if it carries any metadata block anyway, since the device's
 * word is not taken on trust. Where it was taken must not reach the site.
 *
 * `photoCheck` reads the first bytes for the type (JPEG or WebP, nothing else) and walks the file's own structure for a
 * metadata block: in a JPEG any APP1 to APP15 segment (EXIF, XMP, ICC, IPTC and the like) or a comment; in a WebP an
 * EXIF, XMP or ICC chunk. A JPEG's APP0 (JFIF) holds no more than its pixel density and is allowed. Pure.
 *
 * Round 169 (the review hand-off's round 61, items 1 and 8): the walk reads what it passes. A WebP chunk's length is read
 * unsigned and every chunk must fit the file (a 24-byte file whose length read as -8 sent the walk round for ever); a
 * JPEG needs a frame header and a scan before its end marker, and nothing after it; each segment must fit the file; the
 * pixel size is read from the frame header (JPEG) or the image chunk (WebP), and over 1,600 px on its long edge is
 * refused, the device's rule held on the server too. Every step moves forward, so the walk always ends.
 */

export const PHOTO_MAX_BYTES = 1_500_000;
export const PHOTO_LONG_EDGE = 1600;

export type PhotoCheck = { ok: true; type: 'image/jpeg' | 'image/webp'; width: number; height: number } | { ok: false; why: string };

export function photoCheck(b: Uint8Array): PhotoCheck {
  if (b.length > PHOTO_MAX_BYTES) return { ok: false, why: `the photograph is over ${PHOTO_MAX_BYTES / 1_000_000} MB` };
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return jpeg(b);
  if (b.length > 12 && String.fromCharCode(...b.subarray(0, 4)) === 'RIFF' && String.fromCharCode(...b.subarray(8, 12)) === 'WEBP') return webp(b);
  return { ok: false, why: 'not a JPEG or a WebP by its first bytes' };
}

const sized = (type: 'image/jpeg' | 'image/webp', width: number, height: number): PhotoCheck => {
  if (!width || !height) return { ok: false, why: 'a photograph with no pixel size' };
  if (Math.max(width, height) > PHOTO_LONG_EDGE) return { ok: false, why: `a photograph of ${width} × ${height} px; the app makes them ${PHOTO_LONG_EDGE} px at most on the long edge` };
  return { ok: true, type, width, height };
};

/** The frame headers that carry a picture's size: SOF0 to SOF15 but DHT (C4), JPG (C8) and DAC (CC). */
const isFrame = (m: number) => m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc;

function jpeg(b: Uint8Array): PhotoCheck {
  const bad = { ok: false, why: 'a JPEG whose segments cannot be read' } as const;
  let i = 2;
  let w = 0, h = 0;
  while (i + 4 <= b.length) {
    if (b[i] !== 0xff) return bad;
    const m = b[i + 1];
    if (m === 0xff) { i += 1; continue; } // a fill byte before a marker
    if (m === 0xd8 || (m >= 0xd0 && m <= 0xd7) || m === 0x01) { i += 2; continue; }
    if (m === 0xd9) return { ok: false, why: 'a JPEG with no pixels' }; // the end marker before any scan
    const len = (b[i + 2] << 8) | b[i + 3];
    if (len < 2 || i + 2 + len > b.length) return bad;
    if ((m >= 0xe1 && m <= 0xef) || m === 0xfe) return { ok: false, why: `the photograph carries a metadata block (${m === 0xfe ? 'a comment' : `APP${m - 0xe0}`}); the app removes it, so this one was not made by the app` };
    if (isFrame(m)) {
      if (len < 7) return bad;
      h = (b[i + 5] << 8) | b[i + 6];
      w = (b[i + 7] << 8) | b[i + 8];
    }
    if (m === 0xda) {
      // The pixels begin. A picture needs its frame header first, and the file ends at the end marker: bytes after it
      // are read by no viewer, so nothing may ride there.
      if (!w || !h) return { ok: false, why: 'a JPEG with a scan and no frame header' };
      if (b.length < i + 2 + len + 2 || b[b.length - 2] !== 0xff || b[b.length - 1] !== 0xd9) return { ok: false, why: 'a JPEG that does not end at its end marker' };
      return sized('image/jpeg', w, h);
    }
    i += 2 + len;
  }
  return { ok: false, why: 'a JPEG with no pixels' };
}

const u32 = (b: Uint8Array, i: number) => (b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24)) >>> 0;
const u24 = (b: Uint8Array, i: number) => b[i] | (b[i + 1] << 8) | (b[i + 2] << 16);

function webp(b: Uint8Array): PhotoCheck {
  const bad = { ok: false, why: 'a WebP whose chunks cannot be read' } as const;
  // RIFF's own length is the file's, less its first eight bytes; a file longer or shorter than it says is refused.
  if (u32(b, 4) + 8 !== b.length) return bad;
  let i = 12;
  let w = 0, h = 0;
  while (i < b.length) {
    if (i + 8 > b.length) return bad;
    const id = String.fromCharCode(...b.subarray(i, i + 4));
    const len = u32(b, i + 4);
    if (i + 8 + len > b.length) return bad;
    if (id === 'EXIF' || id === 'XMP ' || id === 'ICCP') return { ok: false, why: `the photograph carries a metadata block (${id.trim()}); the app removes it, so this one was not made by the app` };
    const d = i + 8;
    if (id === 'VP8X' && len >= 10) { w = u24(b, d + 4) + 1; h = u24(b, d + 7) + 1; }
    else if (id === 'VP8 ' && len >= 10 && !w) {
      // A key frame: three bytes of frame tag, the start code 9D 01 2A, then 14 bits of width and of height.
      if (b[d + 3] !== 0x9d || b[d + 4] !== 0x01 || b[d + 5] !== 0x2a) return bad;
      w = (b[d + 6] | (b[d + 7] << 8)) & 0x3fff; h = (b[d + 8] | (b[d + 9] << 8)) & 0x3fff;
    } else if (id === 'VP8L' && len >= 5 && !w) {
      if (b[d] !== 0x2f) return bad;
      const bits = u32(b, d + 1);
      w = (bits & 0x3fff) + 1; h = ((bits >>> 14) & 0x3fff) + 1;
    }
    // The next chunk, after a pad byte where the length is odd; a pad the last chunk leaves off is not a fault. Every
    // step is eight bytes or more, so the walk ends.
    i = Math.min(i + 8 + len + (len & 1), b.length);
  }
  return sized('image/webp', w, h);
}
