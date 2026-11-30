/**
 * A report's photograph (round 139; GROWERS rounds 33 a and 34 c): re-encoded on the device, long edge 1,600 px at most, so
 * nothing of its metadata survives; and refused by the server if it carries any metadata block anyway, since the device's
 * word is not taken on trust. Where it was taken must not reach the site.
 *
 * `photoCheck` reads the first bytes for the type (JPEG or WebP, nothing else) and walks the file's own structure for a
 * metadata block: in a JPEG any APP1 to APP15 segment (EXIF, XMP, ICC, IPTC and the like) or a comment; in a WebP an
 * EXIF or XMP chunk. A JPEG's APP0 (JFIF) holds no more than its pixel density and is allowed. Pure.
 */

export const PHOTO_MAX_BYTES = 1_500_000;
export const PHOTO_LONG_EDGE = 1600;

export type PhotoCheck = { ok: true; type: 'image/jpeg' | 'image/webp' } | { ok: false; why: string };

export function photoCheck(b: Uint8Array): PhotoCheck {
  if (b.length > PHOTO_MAX_BYTES) return { ok: false, why: `the photograph is over ${PHOTO_MAX_BYTES / 1_000_000} MB` };
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return jpeg(b);
  if (b.length > 12 && String.fromCharCode(...b.subarray(0, 4)) === 'RIFF' && String.fromCharCode(...b.subarray(8, 12)) === 'WEBP') return webp(b);
  return { ok: false, why: 'not a JPEG or a WebP by its first bytes' };
}

function jpeg(b: Uint8Array): PhotoCheck {
  let i = 2;
  while (i + 4 <= b.length) {
    if (b[i] !== 0xff) return { ok: false, why: 'a JPEG whose segments cannot be read' };
    const m = b[i + 1];
    if (m === 0xd8 || (m >= 0xd0 && m <= 0xd7) || m === 0x01) { i += 2; continue; }
    if (m === 0xda || m === 0xd9) return { ok: true, type: 'image/jpeg' }; // the pixels begin: no segment after them is read by anyone
    const len = (b[i + 2] << 8) | b[i + 3];
    if (len < 2) return { ok: false, why: 'a JPEG whose segments cannot be read' };
    if ((m >= 0xe1 && m <= 0xef) || m === 0xfe) return { ok: false, why: `the photograph carries a metadata block (${m === 0xfe ? 'a comment' : `APP${m - 0xe0}`}); the app removes it, so this one was not made by the app` };
    i += 2 + len;
  }
  return { ok: false, why: 'a JPEG with no pixels' };
}

function webp(b: Uint8Array): PhotoCheck {
  let i = 12;
  while (i + 8 <= b.length) {
    const id = String.fromCharCode(...b.subarray(i, i + 4));
    const len = b[i + 4] | (b[i + 5] << 8) | (b[i + 6] << 16) | (b[i + 7] << 24);
    if (id === 'EXIF' || id === 'XMP ' || id === 'ICCP') return { ok: false, why: `the photograph carries a metadata block (${id.trim()}); the app removes it, so this one was not made by the app` };
    i += 8 + len + (len & 1);
  }
  return { ok: true, type: 'image/webp' };
}
