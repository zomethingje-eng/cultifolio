/**
 * A sheet's file as text (round 393; the outside reviews of 24 December 2026). Every file was read as UTF-8, and Excel's
 * plain "CSV" is not: on Windows it is Windows-1252, so "Gärtnerei Müller" was stored as "G\ufffdrtnerei M\ufffdller" and
 * "€4.50" as "\ufffd4.50", with no word of it. The letters cannot be had back from the record.
 *
 * Read in this order, by what the bytes themselves say:
 * - a byte order mark names UTF-8 or UTF-16 (Excel's "Unicode text" is UTF-16 with one);
 * - no mark, and every other byte of the start is nothing: UTF-16 without its mark;
 * - bytes that are UTF-8 throughout are UTF-8 (text in another encoding with an accent in it all but never is);
 * - anything else is read as Windows-1252, and the page says so, with one of the cells that depend on it, since a file
 *   from an old Mac or an eastern European Excel is neither and only the grower can see that.
 */
export type SheetEncoding = 'UTF-8' | 'UTF-16' | 'Windows-1252';
export interface DecodedSheet {
  text: string;
  as: SheetEncoding;
}

/** A workbook is not a CSV: said, not read as letters. A zip is .xlsx, .ods or .numbers; D0CF11E0 the older .xls. */
export function notText(b: Uint8Array): string | null {
  const zip = b[0] === 0x50 && b[1] === 0x4b && b[2] === 3 && b[3] === 4;
  const xls = b[0] === 0xd0 && b[1] === 0xcf && b[2] === 0x11 && b[3] === 0xe0;
  return zip || xls ? 'it is a workbook, not a CSV. Open it in your spreadsheet and save it as CSV first' : null;
}

/** Where the empty bytes of the first thousand sit: at odd places in UTF-16 little-endian text, at even ones in big-endian. */
function utf16WithoutMark(b: Uint8Array): 'utf-16le' | 'utf-16be' | null {
  const n = Math.min(b.length, 1000) & ~1;
  if (n < 4) return null;
  let even = 0, odd = 0;
  for (let i = 0; i < n; i++) if (b[i] === 0) { if (i % 2) odd++; else even++; }
  return odd > n / 5 && even < n / 50 ? 'utf-16le' : even > n / 5 && odd < n / 50 ? 'utf-16be' : null;
}

export function decodeSheet(b: Uint8Array): DecodedSheet {
  const as16 = (enc: string): DecodedSheet => ({ text: new TextDecoder(enc).decode(b), as: 'UTF-16' });
  if (b[0] === 0xff && b[1] === 0xfe) return as16('utf-16le');
  if (b[0] === 0xfe && b[1] === 0xff) return as16('utf-16be');
  const bare = utf16WithoutMark(b);
  if (bare) return as16(bare);
  try {
    return { text: new TextDecoder('utf-8', { fatal: true }).decode(b), as: 'UTF-8' }; // a UTF-8 mark is taken off by the decoder
  } catch {
    const marked = b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf;
    return { text: new TextDecoder('windows-1252').decode(marked ? b.subarray(3) : b), as: 'Windows-1252' };
  }
}

/** The first cell that holds a character past plain ASCII, cut to a line: what the grower checks a Windows-1252 reading by. */
export function accentedCell(rows: string[][]): string | null {
  for (const r of rows) for (const c of r) if (/[^\u0000-\u007f]/.test(c)) { const t = c.replace(/\s+/g, ' ').trim(); return t.length > 60 ? `${t.slice(0, 59)}…` : t; }
  return null;
}
