/**
 * Reading a spreadsheet saved as CSV, on the device (round sixty; the grower review's 2, the product review's 4). Every
 * cell is read as text and stays text: nothing is evaluated, so "=SUM(A1:A3)" in a notes column is a note that reads
 * "=SUM(A1:A3)". The one thing undone is the apostrophe the backup's own sheet puts before a cell that a spreadsheet
 * would take for a formula ("'-5 °C"), so the plants.csv a backup writes reads back as it was.
 */
import { OWN_HEADS, RESTATED_HEADS, PLANT_COLUMNS } from '$lib/backup/plant-columns';
import { foldName, type OwnField, type OwnKey } from '$core/own-fields';
import { LIST_MARK } from './paste';

/**
 * The identity and provenance fields a row can fill (round eighty-seven, t1; $core/identity): the plants sheet's own
 * columns, named as ITF2 names them where it has a field (prot, prohis, cnam, cdat, vlev, vnam, vdat, vhist), and a
 * garden's or a grower's sheet that names them in words.
 */
export const IDENT_FIELDS = ['provType', 'propHistory', 'collector', 'collected', 'locality', 'collLat', 'collLon', 'collAltM', 'idLevel', 'idBy', 'idOn', 'idAgainst', 'idHistory', 'exChain', 'clone', 'deacc', 'deaccOn', 'deaccNote'] as const;
export type IdentField = (typeof IDENT_FIELDS)[number];

/**
 * The fields a row can fill. The first ten are the ones a grower's own sheet usually has; the rest are the backup's own
 * columns, so its sheet round-trips. Genus and Qty since round sixty-one (the grower review, 3): a sheet with the genus
 * and the species in two columns is very common, and "Qty 3" is three plants.
 */
export const FIELDS = ['number', 'name', 'genus', 'qty', 'cultivar', 'place', 'acquired', 'source', 'fieldNumber', 'notes', 'price', 'kind', 'parentage', 'nameAsReceived', 'provenance', 'status', 'lot', 'form', ...IDENT_FIELDS, 'mother', 'motherHow', 'watered', 'repotted', 'pot'] as const;
export type Field = (typeof FIELDS)[number];

export const FIELD_LABEL: Record<Field, string> = {
  number: 'Number',
  name: 'Name',
  genus: 'Genus (put before the name)',
  qty: 'How many plants',
  cultivar: 'Cultivar',
  place: 'Space',
  acquired: 'Acquired',
  source: 'Source (from)',
  fieldNumber: 'Field number',
  notes: 'Notes',
  price: 'Price',
  kind: 'Kind',
  parentage: 'Parentage',
  nameAsReceived: 'Name as received',
  provenance: 'Provenance',
  status: 'Status',
  lot: 'Lot or reference',
  form: 'Form',
  provType: 'Provenance type (ITF2 prot)',
  propHistory: 'Propagation history (ITF2 prohis)',
  collector: 'Collector (ITF2 cnam)',
  collected: 'Collection date (ITF2 cdat)',
  // Round 205 (the review hand-off's 85.3): where it was collected, and the point and altitude if given.
  locality: 'Locality (where collected)',
  collLat: 'Latitude (where collected)',
  collLon: 'Longitude (where collected)',
  collAltM: 'Altitude (where collected)',
  idLevel: 'Identification level (ITF2 vlev)',
  idBy: 'Identified by (ITF2 vnam)',
  idOn: 'Identified on (ITF2 vdat)',
  idAgainst: 'Checked against',
  idHistory: 'Earlier names (ITF2 vhist)',
  exChain: 'Earlier holders (ex)',
  clone: 'Clone',
  deacc: 'No longer held: why',
  deaccOn: 'No longer held: since',
  deaccNote: 'No longer held: note',
  mother: 'Taken from (a plant number)',
  motherHow: 'Taken as (offset, cutting…)',
  // Round 181 (the review hand-off's 75.9): each date makes one dated line on the plant; the pot goes on its medium.
  watered: 'Last watered (a dated line)',
  repotted: 'Last repotted (a dated line)',
  pot: 'Pot'
};

/** Header words, folded (lower case, letters and digits only), for each field. The backup's own headers come first. */
const HEADS: Record<Field, string[]> = {
  number: ['number', 'no', 'nr', 'num', 'accession', 'accessionnumber', 'accessionno', 'accno', 'acc', 'plantnumber', 'plantno', 'label', 'labelnumber'],
  name: ['species', 'name', 'taxon', 'taxonname', 'scientificname', 'botanicalname', 'latinname', 'plant', 'plantname', 'genusspecies', 'genusandspecies', 'speciesname', 'binomial'],
  genus: ['genus'],
  qty: ['qty', 'quantity', 'count', 'noofplants', 'numberofplants', 'plantcount', 'howmany', 'qnty', 'pots'],
  cultivar: ['cultivar', 'cv', 'variety'],
  place: ['location', 'place', 'space', 'where', 'bench', 'position', 'site'],
  acquired: ['acquired', 'dateacquired', 'acquireddate', 'date', 'purchased', 'datepurchased', 'bought', 'datebought', 'received', 'datereceived', 'obtained', 'dateacq', 'acqdate', 'acq', 'dateobtained'],
  source: ['from', 'source', 'supplier', 'nursery', 'seller', 'vendor', 'boughtfrom', 'origin'],
  fieldNumber: ['fieldnumber', 'fieldno', 'fieldnr', 'fn', 'collectionnumber', 'collectorsnumber', 'field', 'cid'],
  notes: ['notes', 'note', 'comments', 'comment', 'remarks', 'remark', 'description'],
  price: ['price', 'cost', 'paid', 'pricepaid'],
  kind: ['kind'],
  parentage: ['parentage', 'parents', 'cross'],
  nameAsReceived: ['nameasreceived', 'receivedas'],
  provenance: ['provenance'],
  status: ['status'],
  lot: ['lotorreference', 'lot', 'reference', 'ref'],
  form: ['form'],
  provType: ['prot', 'provenancetype'],
  propHistory: ['prohis', 'propagationhistory'],
  collector: ['cnam', 'collector', 'collectors', 'collectedby', 'collectorsname', 'collectorname'],
  collected: ['cdat', 'collected', 'collectiondate', 'datecollected', 'collectedon'],
  locality: ['locality', 'locl', 'collectionlocality', 'collectionsite', 'wherecollected', 'localitydata'],
  collLat: ['latitude', 'lat', 'latd', 'decimallatitude', 'collectionlatitude'],
  collLon: ['longitude', 'lon', 'long', 'lng', 'decimallongitude', 'collectionlongitude'],
  collAltM: ['altitude', 'alt', 'altitudem', 'elevation', 'elev', 'elevationm'],
  idLevel: ['vlev', 'verificationlevel', 'identificationlevel', 'idlevel'],
  idBy: ['vnam', 'verifier', 'verifiersname', 'identifiedby', 'determinedby', 'idby'],
  idOn: ['vdat', 'verificationdate', 'identifiedon', 'dateidentified', 'determinedon'],
  idAgainst: ['checkedagainst', 'idagainst'],
  idHistory: ['vhist', 'verificationhistory', 'earliernames'],
  exChain: ['ex', 'exchain', 'earlierholders'],
  clone: ['clone', 'clonename'],
  deacc: ['nolongerheld', 'deaccession', 'deaccessioned', 'deaccessionreason'],
  deaccOn: ['nolongerheldon', 'deaccessiondate', 'deaccessionedon'],
  deaccNote: ['nolongerheldnote', 'deaccessionnote'],
  // The backup's "taken from" and "taken as" (round eighty-seven, F4): the plant a plant was taken from, by its number, and how.
  mother: ['takenfrom', 'mother', 'motherplant'],
  motherHow: ['takenas'],
  watered: ['lastwatered', 'watered', 'datewatered', 'waterdate', 'lastwater', 'lastwatering'],
  repotted: ['lastrepotted', 'repotted', 'daterepotted', 'repotdate', 'lastrepot', 'repot', 'lastrepotting'],
  pot: ['pot', 'potsize', 'container', 'containersize']
};
const fold = (s: string) => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
/**
 * The plants sheet's columns that restate what other columns hold (round eighty-seven, t1): the accession an item's
 * number names, ITF2's accession status, its qualifier and rank (both in the name), and the field number's code and its
 * number (the field number column holds it whole), each marked `restated` in $lib/backup/plant-columns. Read back, they are listed apart and not put in the notes, as the
 * sheet's own links are; a sheet with ITF2's cid alone takes it as the field number.
 */
const RESTATED = RESTATED_HEADS.map((h) => fold(h)); // itemof, accsta, cid, fieldcode, idql, rkql
/**
 * The backup's own columns that no field takes: the batch a plant came from, its record id, and the columns the plants
 * sheet writes that the import does not read back (its GBIF key, its growing season, its photographs and papers: round
 * eighty-seven, t3, `OWN_HEADS`). Said, not put in the notes.
 */
const OWN_LINKS = OWN_HEADS.map((h) => fold(h));

/**
 * Round 207 (85.2): whether a name is one the import or the plants sheet already reads as the app's own (a field's header,
 * the sheet's own or restated columns): a field of the grower's own cannot have it, or the sheet would read it twice.
 */
export function headerTaken(name: string): boolean {
  const f = fold(name);
  return !!fieldOfHeader(name) || OWN_LINKS.includes(f) || RESTATED.includes(f) || PLANT_COLUMNS.some((c) => fold(c.head) === f);
}

/** The columns whose header names one of the grower's own fields (round 207), the first such column taking it. */
export function ownColumns(rows: string[][], header: boolean, fields: OwnField[], m: Mapping): Array<{ i: number; key: OwnKey; name: string }> {
  if (!header || !fields.length) return [];
  const used = new Set(Object.values(m).filter((x): x is number => typeof x === 'number'));
  const out: Array<{ i: number; key: OwnKey; name: string }> = [];
  (rows[0] ?? []).forEach((c, i) => {
    if (used.has(i)) return;
    const f = fields.find((x) => foldName(x.name) === fold(cellText(c)) && !out.some((o) => o.key === x.key));
    if (f) out.push({ i, key: f.key, name: cellText(c) });
  });
  return out;
}

/** The field a header cell names, or null. */
export function fieldOfHeader(cell: string): Field | null {
  const f = fold(cell);
  if (!f) return null;
  for (const k of FIELDS) if (HEADS[k].includes(f)) return k;
  return null;
}

/** The separator the first line with anything on it uses: a comma, a semicolon (a spreadsheet in a locale with decimal commas) or a tab. */
export function sniffDelimiter(text: string): ',' | ';' | '\t' {
  const first = text.replace(/^\uFEFF/, '').replace(/^(?:[ \t]*(?:\r\n|\n|\r))+/, '').split(/\r\n|\n|\r/, 1)[0] ?? '';
  const count = (d: string) => {
    let n = 0, q = false;
    for (const ch of first) {
      if (ch === '"') q = !q;
      else if (!q && ch === d) n++;
    }
    return n;
  };
  const c = count(','), s = count(';'), t = count('\t');
  return t > c && t >= s ? '\t' : s > c ? ';' : ',';
}

/** A sheet that cannot be read whole: an opening quote never closed. Said with the row, never read on (round sixty-one; the records review, 9). */
export class SheetError extends Error {}

/**
 * RFC 4180, forgiving: quoted cells with "" for a quote and line breaks inside, any of the three line endings, a byte
 * order mark at the start. Rows that are wholly empty are dropped. A quote opened and never closed would swallow every
 * row after it into one cell, so the read stops and says on which row it opened (round sixty-one; the records review, 9).
 */
export function parseCsv(text: string, delimiter: string = sniffDelimiter(text)): string[][] {
  const s = text.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let q = false;
  let openedOn = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (q) {
      if (ch === '"') {
        if (s[i + 1] === '"') { cell += '"'; i++; }
        else q = false;
      } else cell += ch;
      continue;
    }
    if (ch === '"' && cell === '') { q = true; openedOn = rows.length + 1; }
    else if (ch === delimiter) { row.push(cell); cell = ''; }
    else if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && s[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      rows.push(row); row = [];
    } else cell += ch;
  }
  if (q) throw new SheetError(`a quote opened in row ${openedOn} is never closed, so the rest of the sheet would be read as one cell. Close the quote (or take it out) in your spreadsheet and save the CSV again`);
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}

/**
 * A cell as text: trimmed (a note keeps its own spaces and line breaks: `keep`), and the backup's guard apostrophe
 * before a formula-looking cell taken off again. Never evaluated. The ="0012" form is read only as the whole cell, before
 * any guard is taken off: a note that is literally ="0012" was written '="0012" and comes back as itself, and a value
 * that began with an apostrophe and a formula sign was written with a second one, of which only one is taken off
 * (round sixty-one; the records review, 6).
 */
export function cellText(raw: string | undefined, keep = false): string {
  if (raw == null) return '';
  const kept = /^="([^"]*)"$/.exec(raw.trim());
  if (kept) return kept[1];
  const s = raw.replace(/^'(?='*\s*[=+\-@\t\r＝＋－＠])/, '');
  return keep ? (s.trim() ? s : '') : s.trim();
}

export type Mapping = Partial<Record<Field, number>>;

/** Whether the first row is a header: two or more of its cells name a field, or one does and it names the plant's name. */
export function detectHeader(rows: string[][]): boolean {
  const first = rows[0] ?? [];
  const hits = first.map(fieldOfHeader).filter(Boolean);
  return hits.length >= 2 || hits.includes('name');
}

/**
 * The separator of a pasted list that is a sheet's columns, or null for a plain list (round 393; the outside reviews of
 * 24 December 2026). Two things say so: a tab between two cells, as columns copied from a spreadsheet arrive, or a
 * first line that is a heading row ("Name, Field number, Acquired"). Read as a list, the heading became a plant called
 * Name, field numbers became cultivars and dates plant numbers. A tab after a list's own mark ("1.\tCopiapoa", as a
 * word processor copies a numbered list) is no column, and neither is one at a line's end.
 */
export function pastedColumns(text: string): ',' | ';' | '\t' | null {
  const lines = text.replace(/^\uFEFF/, '').split(/\r\n|\n|\r/).map((l) => l.trim().replace(LIST_MARK, '')).filter(Boolean);
  if (lines.some((l) => l.includes('\t'))) return '\t';
  for (const l of lines) {
    const d = sniffDelimiter(l);
    const cells = l.split(d).map((c) => cellText(c.replace(/^"(.*)"$/, '$1')));
    if (cells.length > 1 && detectHeader([cells])) return d;
    if (!l.startsWith('#')) return null; // a comment above the heading is passed over; "#" can head the number column too
  }
  return null;
}
/** The list without its own comment lines, for the sheet reader: "#" begins a comment only where the line has no column. */
export const withoutComments = (text: string, sep: string): string => text.split(/\r\n|\n|\r/).filter((l) => !l.trim().startsWith('#') || l.includes(sep)).join('\n');

/** Columns to fields: by the header when there is one (the first column naming a field takes it), else the first column is the name. */
export function guessMapping(rows: string[][], header: boolean): Mapping {
  const m: Mapping = {};
  if (header) {
    (rows[0] ?? []).forEach((c, i) => {
      const f = fieldOfHeader(c);
      if (f && m[f] === undefined) m[f] = i;
    });
    return m;
  }
  m.name = 0;
  return m;
}

/** One row of the sheet, read through the mapping: every mapped field as text ('' when the cell is empty or missing). Notes as written, spaces and line breaks kept. */
export function readRow(row: string[], m: Mapping): Partial<Record<Field, string>> {
  const out: Partial<Record<Field, string>> = {};
  for (const f of FIELDS) {
    const i = m[f];
    if (i === undefined || i < 0) continue;
    out[f] = cellText(row[i], f === 'notes');
  }
  return out;
}

/**
 * The columns no field takes, by index, with the name the review calls them by: listed before "Check names", and by
 * default added to each plant's notes as "Locality: Totoral, Chile" (round sixty-one; the grower review, 3). The
 * backup's own record id and batch number are listed apart: they are links inside the collection that wrote the sheet.
 */
export function unmappedColumns(rows: string[][], m: Mapping, header: boolean): { extra: Array<{ i: number; name: string }>; own: string[]; restated: string[] } {
  const width = Math.max(0, ...rows.slice(0, 200).map((r) => r.length));
  const used = new Set(Object.values(m).filter((x): x is number => typeof x === 'number'));
  const extra: Array<{ i: number; name: string }> = [];
  const own: string[] = [];
  const restated: string[] = [];
  for (let i = 0; i < width; i++) {
    if (used.has(i)) continue;
    const head = header ? cellText(rows[0]?.[i]) : '';
    if (!rows.slice(header ? 1 : 0).some((r) => cellText(r[i]) !== '')) continue; // an empty column holds nothing to keep
    if (header && OWN_LINKS.includes(fold(head))) { own.push(head); continue; }
    if (header && RESTATED.includes(fold(head))) { restated.push(head); continue; }
    extra.push({ i, name: head || `Column ${i + 1}` });
  }
  return { extra, own, restated };
}

/** What one column of the sheet holds on the review's lines: how many cells are filled and how many blank. */
export interface ColumnCount { i: number; name: string; to: string; filled: number; blank: number }
/**
 * The review's columns, counted (round 393; the outside reviews of 24 December 2026): "Pot: 7 filled, 23 blank" for every
 * column the import reads, in the sheet's order. The review drew some fields on each line and said nothing of the rest,
 * so 23 pots an import made up (round 392) could not be seen before Add. `lines` are the review's lines, by their line in
 * the sheet, and the count is of the sheet's own cells, not of what was read from them.
 */
export function columnCounts(rows: string[][], cols: Array<{ i: number; name: string; to: string }>, lines: number[]): ColumnCount[] {
  return [...cols].sort((a, b) => a.i - b.i).map((c) => {
    const filled = lines.reduce((n, l) => n + (cellText(rows[l - 1]?.[c.i]) !== '' ? 1 : 0), 0);
    return { ...c, filled, blank: lines.length - filled };
  });
}

/**
 * How a date like 09/03/2024 is read, one choice for the whole sheet: day first, month first, or left as written (round
 * sixty-one; the grower review, 4). Or year first, for a sheet of short dates written with a two-digit year first
 * (10-04-15, 15 April 2010; round seventy-one, the self-review's D4): offered only when such a cell could be read so, and
 * read only of those cells.
 */
export type DateOrder = 'dmy' | 'mdy' | 'ymd' | null;

const MONTHS: Record<string, number> = { jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4, may: 5, jun: 6, june: 6, jul: 7, july: 7, aug: 8, august: 8, sep: 9, sept: 9, september: 9, oct: 10, october: 10, nov: 11, november: 11, dec: 12, december: 12 };
const MONTH_NAME = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const p2 = (n: number) => String(n).padStart(2, '0');

export interface ReadDate {
  /** YYYY-MM-DD, or YYYY-MM or YYYY when the cell says only that much; null when not read. */
  d: string | null;
  /** Why it was not read, said on the row. */
  why?: string;
  /** Day and month could be either way round, and the sheet's choice is to leave such dates. */
  ambiguous?: boolean;
  /** The year an unread cell names, when it names one: its plant is numbered for that year, not this one (a read date carries its own). */
  year?: number;
  /**
   * A cell left because its two-digit year could be written first or last ("05/01/24", a spreadsheet's short date): its
   * readings with the year last, day first and month first, each a date that can be, and one when the two agree or only
   * one can be (round seventy; triage-69 R3, the self-review's D3). The sheet's order reads it by one of them; the import
   * key tries each.
   */
  yearLast?: string[];
}

/**
 * A date cell, read at the precision it is written at, and only where it can be read one way (rule 3):
 * - 2024-03-09, 2024/3/9 and a timestamp's date part; "2009" (a year); "2017-08", "08/2017", "August 2017", "Feb 2022" (a
 *   month); "17-Feb-2017", "17 February 2017", "Feb 17, 2017" (a named month is never in doubt);
 * - 17.11.2007, 22/10/2023: a day over 12 says which number is the day; 09/09/2024 is the same either way;
 * - 09/03/2024 is the ninth of March in one country and the third of September in another: read by the sheet's one
 *   choice (`order`), or left (null), never guessed row by row;
 * - a two-digit year is read with a day-month order only ("30/09/09"), as 20YY, and only when 20YY has come: "15/06/27"
 *   could be 1927 or 2027, so it is left (round sixty-two; A20, the records review, 14). When the first number could be
 *   a year too ("24-03-09", "24/03/09", "24.03.09"), it could be written year first, so it is left unless the sheet's
 *   choice says its dates are written day first or month first, both of which put the year last: LibreOffice saves a
 *   date as 05/01/24 or 01/05/24 by its language, and a sheet saved again by it read none of its dates (round seventy;
 *   triage-69 R3, the self-review's D3), or year first, which reads it with the year first (round seventy-one; D4);
 * - a time after a date ("09/03/2024 10:15", as a spreadsheet writes a date and time) is not part of the date;
 * - a 0 day or month is no date, and "2019.5" is a number, not May 2019.
 * A date in the future or before 1900 is not read. What is not read is said, and the sheet's text goes to the notes.
 */
export function readDate(cell: string, today: string, order: DateOrder = null): ReadDate {
  const t = cell.trim().replace(/\s+\d{1,2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:\s*[ap]\.?m\.?)?$/i, '');
  if (!t) return { d: null };
  const thisYear = Number(today.slice(0, 4));
  const yearIn = (() => { const ys = [...t.matchAll(/(?<!\d)(19\d{2}|20\d{2})(?!\d)/g)].map((x) => Number(x[1])).filter((y) => y <= thisYear); return ys.length === 1 ? ys[0] : undefined; })();
  const not = (why: string, extra: Partial<ReadDate> = {}): ReadDate => ({ d: null, why, ...(yearIn ? { year: yearIn } : {}), ...extra });
  const check = (d: string, y: number): ReadDate => (d > today.slice(0, d.length) ? not(`${t} is in the future, so it was not read`) : y < 1900 ? not(`${t} is before 1900, so it was not read`) : { d });
  const full = (y: number, mo: number, da: number): ReadDate => {
    const dt = new Date(Date.UTC(y, mo - 1, da));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== da) return not(`"${t}" is not a date, so it was not read`);
    return check(`${y}-${p2(mo)}-${p2(da)}`, y);
  };
  const month = (y: number, mo: number): ReadDate => (mo >= 1 && mo <= 12 ? check(`${y}-${p2(mo)}`, y) : not(`"${t}" is not a date, so it was not read`));
  /** A two-digit year as 20YY, or null when 20YY is still to come: then it could as well be 19YY, and is not guessed. */
  const twoDigit = (yy: string): number | null => { const n = 2000 + Number(yy); return n <= thisYear ? n : null; };
  const century = (yy: string) => not(`"${t}" has a two-digit year that could be 19${yy} or 20${yy}, so it was not read`);
  let m: RegExpExecArray | null;
  if ((m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[T\s].*)?$/.exec(t))) return full(+m[1], +m[2], +m[3]);
  if ((m = /^(\d{4})$/.exec(t))) return check(m[1], +m[1]);
  // "2019.5" is a number a spreadsheet wrote, not May 2019: a full stop between a year and a month is not read.
  if ((m = /^(\d{4})[-/](\d{1,2})$/.exec(t))) return month(+m[1], +m[2]);
  if ((m = /^(\d{1,2})[-/](\d{4})$/.exec(t)) || (m = /^(\d{2})\.(\d{4})$/.exec(t))) return month(+m[2], +m[1]);
  // Two forms a spreadsheet writes on its own, said for what they are rather than "not read" alone (round sixty-two,
  // second pass; triage-self N10, the self-review's grower 11). Neither is read: each could be read two ways.
  if ((m = /^([a-z]{3,9})[-\s](\d{1,2})$/i.exec(t)) && MONTHS[m[1].toLowerCase()] !== undefined)
    return not(`"${t}" looks like a spreadsheet's month and two-digit year (${MONTH_NAME[MONTHS[m[1].toLowerCase()] - 1]} ${twoDigit(m[2]) ?? `19${p2(+m[2])} or 20${p2(+m[2])}`}), but it could as well be ${+m[2]} ${MONTH_NAME[MONTHS[m[1].toLowerCase()] - 1]} of a year not given, so it was not read: give the column a four-digit year in the spreadsheet and save the CSV again`);
  if ((m = /^(\d{5})(?:\.\d+)?$/.exec(t)) && +m[1] >= 10000) {
    const d = new Date(Date.UTC(1899, 11, 30) + +m[1] * 864e5).toISOString().slice(0, 10);
    return not(`"${t}" is a number, perhaps a date a spreadsheet keeps as a count of days (in the usual count it would be ${+d.slice(8)} ${MONTH_NAME[+d.slice(5, 7) - 1]} ${d.slice(0, 4)}), so it was not read: show the column as dates in the spreadsheet and save the CSV again`);
  }
  // A named month: "August 2017", "17-Feb-2017", "Feb 17, 2017", "17th February 2017".
  const words = t.toLowerCase().replace(/,/g, ' ').split(/[\s\-/.]+/).filter(Boolean).map((w) => w.replace(/^(\d{1,2})(st|nd|rd|th)$/, '$1'));
  const mi = words.findIndex((w) => MONTHS[w] !== undefined);
  if (mi >= 0 && words.filter((w) => MONTHS[w] !== undefined).length === 1 && words.every((w, i) => i === mi || /^\d+$/.test(w))) {
    const mo = MONTHS[words[mi]];
    const nums = words.filter((_, i) => i !== mi);
    if (nums.length === 1 && /^\d{4}$/.test(nums[0])) return month(+nums[0], mo);
    if (nums.length === 2) {
      const [a, b] = nums;
      // Day then year ("17 Feb 2017", "Feb 17 2017", "17-Feb-17"), or year then day ("2017 Feb 17").
      if (/^\d{1,2}$/.test(a) && /^(\d{4}|\d{2})$/.test(b) && mi !== 2) {
        const y = b.length === 4 ? +b : twoDigit(b);
        return y === null ? century(b) : full(y, mo, +a);
      }
      if (/^\d{4}$/.test(a) && /^\d{1,2}$/.test(b)) return full(+a, mo, +b);
    }
    return not(`the date "${t}" was not read`);
  }
  // Three numbers with one separator: day and month in some order, then the year.
  if ((m = /^(\d{1,2})([-/.])(\d{1,2})\2(\d{4}|\d{2})$/.exec(t))) {
    const a = +m[1], b = +m[3];
    if (a === 0 || b === 0) return not(`"${t}" is not a date, so it was not read`); // never "0 January" or "1 undefined"
    if (m[4].length === 2) {
      // "24/03/09" is 24 March 2009 or 9 March 2024: a two-digit first number that is a year already come (and a day
      // and month after it) could be written year first, with any separator, so it is left, as dashes always were.
      const yf = m[1].length === 2 ? twoDigit(m[1]) : null;
      const asYearFirst = yf !== null && b <= 12 && +m[4] >= 1 && +m[4] <= 31 && full(yf, b, +m[4]).d !== null;
      // Year first, when the sheet's choice says so (round seventy-one; the self-review's D4: a sheet of 10-04-15, asked
      // only day first or month first, was read a year wrong whichever was answered).
      if (asYearFirst && order === 'ymd') return full(yf!, b, +m[4]);
      if ((m[2] === '-' || asYearFirst) && order !== 'dmy' && order !== 'mdy') {
        const yl = twoDigit(m[4]);
        const last = yl === null || a === 0 || b === 0 ? [] : [...new Set([full(yl, b, a).d, full(yl, a, b).d].filter((x): x is string => !!x))];
        return not(`"${t}" could be written year first or year last, so it was not read`, last.length ? { yearLast: last } : {});
      }
    }
    const y = m[4].length === 4 ? +m[4] : twoDigit(m[4]);
    if (y === null) return century(m[4]);
    if (a > 12 && b > 12) return not(`"${t}" is not a date, so it was not read`);
    if (a > 12 || a === b) return full(y, b, a);
    if (b > 12) return full(y, a, b);
    if (order === 'dmy') return full(y, b, a);
    if (order === 'mdy') return full(y, a, b);
    return not(`"${t}" could be ${a} ${MONTH_NAME[b - 1]} or ${b} ${MONTH_NAME[a - 1]}, so it was left as written`, { ambiguous: true, year: y });
  }
  return not(`the date "${t}" was not read`);
}

/**
 * How many of the sheet's date cells read differently day first and month first: the choice is offered only when there
 * is one. With it, what the sheet's other dates show of its order (round sixty-two, second pass; triage-self N10, the
 * self-review's grower 11): a date whose first number is over 12 can only be day first ("17/11/2007"), one whose second
 * is, only month first. Said beside the question as evidence; nothing is chosen for the grower.
 */
export function ambiguousDates(rows: string[][], m: Mapping, header: boolean, today: string): { n: number; first: string | null; dayFirst: { n: number; first: string | null }; monthFirst: { n: number; first: string | null }; yearFirst: { n: number; first: string | null } } {
  const dayFirst = { n: 0, first: null as string | null }, monthFirst = { n: 0, first: null as string | null };
  // The cells that could as well be written with a two-digit year first (round seventy-one; the self-review's D4): the
  // choice then offers year first too, and says which day each answer reads.
  const yearFirst = { n: 0, first: null as string | null };
  const i = m.acquired;
  if (i === undefined) return { n: 0, first: null, dayFirst, monthFirst, yearFirst };
  let n = 0;
  let first: string | null = null;
  rows.forEach((r, k) => {
    if (header && k === 0) return;
    const c = cellText(r[i]);
    if (!c) return;
    const d = readDate(c, today);
    if (/^\d{2}[-/.]\d{1,2}[-/.]\d{2}(?:\s|$)/.test(c.trim()) && readDate(c, today, 'ymd').d) { yearFirst.n++; yearFirst.first ??= c; }
    // A short date whose year could be first or last, and whose day and month read either way with it last (round
    // seventy; triage-69 R3): the choice reads it, so it is asked about as 09/03/2024 is.
    if (d.ambiguous || (d.yearLast?.length ?? 0) > 1) { n++; first ??= c; return; }
    const x = d.d ? /^(\d{1,2})[-/.](\d{1,2})[-/.](?:\d{4}|\d{2})(?:\s|$)/.exec(c) : null;
    if (!x) return;
    const by = +x[1] > 12 ? dayFirst : +x[2] > 12 ? monthFirst : null;
    if (by) { by.n++; by.first ??= c; }
  });
  return { n, first, dayFirst, monthFirst, yearFirst };
}

/**
 * Whether the sheet's date question is put, with how many dates it is about and the one it names (round seventy-two; E).
 * A short date whose year could come first or last is left unread unless the sheet's choice reads it, and round
 * seventy-one put the question only when some date read two ways with its year last (`n`): a sheet whose short dates
 * read one way only with the year last (19-05-23, 23-12-10; every year-first date of 2013 on, and a day-first 25/12/23)
 * was never asked, and none of its dates could be read. Such a sheet is asked too, by the dates year first would read.
 */
export function dateQuestion(a: { n: number; first: string | null; yearFirst: { n: number; first: string | null } }): { n: number; first: string; twoWays: boolean } | null {
  if (a.n && a.first) return { n: a.n, first: a.first, twoWays: true };
  if (a.yearFirst.n && a.yearFirst.first) return { n: a.yearFirst.n, first: a.yearFirst.first, twoWays: false };
  return null;
}
