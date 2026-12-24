/**
 * Round 349 (D165): the line under a species page's records map that says what the notes rule left out, read from the
 * clause the build wrote in the occurrence source's record (`notesWords`, notes-left-out.ts). Rule 1: what was left out,
 * why, from which notes, counted; rule 2: records not checked are said as not checked. A page whose notes left nothing
 * out shows no line (the record of its sources says so), and a page built before the rule shows none either.
 *
 * The reviewer's reply 64: where the records left out are a tenth or more of the page's records in range, the line gives
 * the share ("964 of its 1,940 records in range (50%) were left out ..."); below a tenth, the count alone. Records from
 * GBIF's search whose notes no file read are "not checked for such notes"; a page the fill could not derive says its
 * records were not checked, with no count.
 *
 * Reply 66 (round 349c): the line counts as the page counts "in range", one a spot after the merge, so the left and the
 * kept add up to the page's in-range count before leaving: "N of the M records in range (P%)" with M = N + the page's
 * in-range count, or "N records were left out ..." below a tenth; nothing where none in range was left (those outside
 * it were never on the map). Where a spot held both a left and a kept record the count cannot be given in those units,
 * and the line counts the records as read, saying so, with no share. A page whose records were not tested against a
 * range counts its records as read.
 */
import { MERGED_BEFORE, NOT_CHECKED_ALL, NOT_CHECKED_SEARCH } from '$dossier/notes-left-out';

const N = '(\\d[\\d,]*)';
const OUT = new RegExp(`(?:^|; )${N} records? left out whose own notes say the plant was planted or tended \\(([^;]+); habitat notes, remarks and field notes, read by word list ([\\d.]+)\\)`);
const IN_RANGE = new RegExp(`(?:^|; )in range, (?:${N} left out by their notes \\(([^)]+)\\)|none left out by their notes) and ${N} kept`);
const MERGED = new RegExp(`(?:^|; )in range, ${N} records? left out by their notes \\(([^)]+)\\), ${MERGED_BEFORE}`);
const UNREAD = new RegExp(`(?:^|; )${N} records? from GBIF's search not checked for such notes`);
const UNREAD_FILE = new RegExp(`(?:^|; )${N} records? not checked for such notes`); // round 382: of a download no notes were read over
const n = (x: string) => +x.replace(/,/g, '');
const num = (x: number) => x.toLocaleString('en-GB');

export function notesLine(detail: string | undefined): string {
  const d = detail ?? '';
  const out = OUT.exec(d), inRange = IN_RANGE.exec(d), unread = UNREAD.exec(d);
  const parts: string[] = [];
  const said = (k: number) => (k === 1 ? 'was left out because its' : 'were left out because their');
  const merged = MERGED.exec(d);
  if (out && merged) {
    const k = n(merged[1]);
    parts.push(`${num(k)} ${k === 1 ? 'record' : 'records'} ${said(k)} own notes say the plant was planted or tended (${merged[2]}; word list ${out[3]}), ${MERGED_BEFORE}.`);
  } else if (out && inRange) {
    const outIn = inRange[1] ? n(inRange[1]) : 0, base = outIn + n(inRange[3]);
    if (outIn && outIn * 10 >= base) parts.push(`${num(outIn)} of the ${num(base)} records in range (${Math.round((100 * outIn) / base)}%) ${said(outIn)} own notes say the plant was planted or tended (${inRange[2]}; word list ${out[3]}).`);
    else if (outIn) parts.push(`${num(outIn)} ${outIn === 1 ? 'record' : 'records'} ${said(outIn)} own notes say the plant was planted or tended (${inRange[2]}; word list ${out[3]}).`);
  } else if (out) {
    const k = n(out[1]);
    parts.push(`${num(k)} ${k === 1 ? 'record' : 'records'} ${said(k)} own notes say the plant was planted or tended (${out[2]}; word list ${out[3]}).`);
  }
  // Round 382: said in full where nothing before it names the notes ("such notes" stood alone under the map).
  const such = () => (parts.length ? 'such notes' : 'notes that say it was planted');
  const unreadFile = UNREAD_FILE.exec(d);
  if (unreadFile) {
    const m = n(unreadFile[1]);
    parts.push(`${num(m)} ${m === 1 ? 'record was' : 'records were'} not checked for ${such()}.`);
  }
  if (unread) {
    const m = n(unread[1]);
    parts.push(`${num(m)} ${m === 1 ? 'record' : 'records'} from GBIF's search ${m === 1 ? 'was' : 'were'} not checked for such notes.`);
  }
  const clauses = d.split('; ');
  if (clauses.includes(NOT_CHECKED_SEARCH)) parts.push("Its records from GBIF's search were not checked for such notes.");
  else if (clauses.includes(NOT_CHECKED_ALL)) parts.push(`Its records were not checked for ${such()}.`);
  return parts.join(' ');
}
