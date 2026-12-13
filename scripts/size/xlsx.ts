/**
 * A worksheet of an .xlsx file as rows of text (round 255, the size table): the sources' tables come as workbooks (TRY's
 * species means and references, CactEcoDB's sources and references). An .xlsx is a zip of XML; this reads the shared
 * strings and one sheet's cells, with fflate (already the backup's), and nothing else: no formulas are evaluated, a cell's
 * stored value is its text, and a number is given as written in the file.
 */
import { unzipSync, strFromU8 } from 'fflate';

const unescape = (s: string) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&amp;/g, '&');

/** The text of each <si> of sharedStrings.xml, rich runs joined. */
export function sharedStrings(xml: string): string[] {
  const out: string[] = [];
  for (const m of xml.matchAll(/<si>([\s\S]*?)<\/si>/g)) {
    let t = '';
    for (const r of m[1].matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>|<t(?:\s[^>]*)?\/>/g)) t += r[1] ?? '';
    out.push(unescape(t));
  }
  return out;
}

/** A column's letters to its index from 0: A → 0, Z → 25, AA → 26. */
export function colIndex(ref: string): number {
  const letters = /^[A-Z]+/.exec(ref)?.[0] ?? 'A';
  let n = 0;
  for (const c of letters) n = n * 26 + (c.charCodeAt(0) - 64);
  return n - 1;
}

/** A sheet's rows as text, each cell at its column (an empty cell is ''). */
export function sheetRows(xml: string, strings: readonly string[]): string[][] {
  const rows: string[][] = [];
  for (const r of xml.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>|<row\b[^>]*\/>/g)) {
    const row: string[] = [];
    for (const c of (r[1] ?? '').matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const attrs = c[1];
      const ref = /\br="([A-Z]+)\d+"/.exec(attrs)?.[1];
      const type = /\bt="([^"]+)"/.exec(attrs)?.[1];
      const body = c[2] ?? '';
      let v = '';
      if (type === 'inlineStr') v = unescape([...body.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((x) => x[1]).join(''));
      else {
        const raw = /<v>([\s\S]*?)<\/v>/.exec(body)?.[1];
        if (raw != null) v = type === 's' ? strings[Number(raw)] ?? '' : unescape(raw);
      }
      const i = ref ? colIndex(ref) : row.length;
      while (row.length < i) row.push('');
      row[i] = v;
    }
    rows.push(row);
  }
  return rows;
}

/** The workbook's sheets by name, each read as rows (`sheetRows`); `only` reads just the sheets named. */
export function readWorkbook(bytes: Uint8Array, only?: readonly string[]): Map<string, string[][]> {
  const files = unzipSync(bytes, { filter: (f) => f.name === 'xl/workbook.xml' || f.name === 'xl/sharedStrings.xml' || f.name === 'xl/_rels/workbook.xml.rels' || f.name.startsWith('xl/worksheets/sheet') });
  const text = (n: string) => (files[n] ? strFromU8(files[n]) : '');
  const strings = sharedStrings(text('xl/sharedStrings.xml'));
  const rels = new Map<string, string>();
  for (const m of text('xl/_rels/workbook.xml.rels').matchAll(/<Relationship\b[^>]*\bId="([^"]+)"[^>]*\bTarget="([^"]+)"/g)) rels.set(m[1], m[2].replace(/^\/?xl\//, ''));
  const out = new Map<string, string[][]>();
  for (const m of text('xl/workbook.xml').matchAll(/<sheet\b[^>]*\bname="([^"]+)"[^>]*\br:id="([^"]+)"/g)) {
    const name = unescape(m[1]);
    if (only && !only.includes(name)) continue;
    const target = rels.get(m[2]);
    if (!target) continue;
    out.set(name, sheetRows(text(`xl/${target}`), strings));
  }
  return out;
}
