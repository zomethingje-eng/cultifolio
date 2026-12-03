/**
 * A JPEG rewritten without its metadata segments (round 172, the review hand-off's 63.4): every APP1 to APP15 segment
 * (EXIF, XMP, ICC, IPTC and the like) and every comment, the segments the growers' server refuses on sight
 * (`photoCheck`, $lib/growers/photo). The device draws a report's photograph again on a canvas, which carries nothing of
 * the original file, but a browser's encoder may write a small block of its own: Safari's, through Apple's ImageIO, is
 * thought to write an EXIF block with the colour space and the pixel size (not reproduced without an iPhone). Removing
 * them here is the mirror of the server's check, harmless where there is nothing to remove.
 *
 * Kept as they are: the start marker, APP0 (JFIF, the pixel density), the tables and the frame header, and from the
 * scan's header to the end of the file, byte for byte. Anything that does not read as a JPEG's segments is given back
 * unchanged, for the server to judge. Pure.
 */
export function stripJpegMeta<T extends ArrayBufferLike>(bytes: Uint8Array<T>): Uint8Array<T> | Uint8Array<ArrayBuffer> {
  const n = bytes.length;
  if (n < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return bytes;
  const keep: Array<[number, number]> = [[0, 2]];
  let i = 2;
  let dropped = false;
  while (i < n) {
    if (bytes[i] !== 0xff) return bytes;
    // Fill bytes before a marker.
    let j = i;
    while (j < n && bytes[j] === 0xff) j++;
    if (j >= n) return bytes;
    const m = bytes[j];
    const at = j - 1; // the marker's own 0xFF
    if (m === 0xd9) { keep.push([at, n]); break; }
    if ((m >= 0xd0 && m <= 0xd7) || m === 0x01) { keep.push([at, j + 1]); i = j + 1; continue; }
    if (j + 2 >= n) return bytes;
    const len = (bytes[j + 1] << 8) | bytes[j + 2];
    if (len < 2 || j + 1 + len > n) return bytes;
    const end = j + 1 + len;
    // The scan: its header and everything after it, as it is.
    if (m === 0xda) { keep.push([at, n]); break; }
    if ((m >= 0xe1 && m <= 0xef) || m === 0xfe) dropped = true;
    else keep.push([at, end]);
    i = end;
  }
  if (!dropped) return bytes;
  const out = new Uint8Array(keep.reduce((s, [a, b]) => s + (b - a), 0));
  let o = 0;
  for (const [a, b] of keep) { out.set(bytes.subarray(a, b), o); o += b - a; }
  return out;
}
