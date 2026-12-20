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
 */
import { NOT_CHECKED_ALL, NOT_CHECKED_SEARCH } from '$dossier/notes-left-out';

const N = '(\\d[\\d,]*)';
const OUT = new RegExp(`(?:^|; )${N} records? left out whose own notes say the plant was planted or tended \\(([^;]+); habitat notes, remarks and field notes, read by word list ([\\d.]+)\\)`);
const IN_RANGE = new RegExp(`(?:^|; )in range, (?:${N} left out by their notes \\(([^)]+)\\)|none left out by their notes) and ${N} kept`);
const UNREAD = new RegExp(`(?:^|; )${N} records? from GBIF's search not checked for such notes`);
const n = (x: string) => +x.replace(/,/g, '');
const num = (x: number) => x.toLocaleString('en-GB');

export function notesLine(detail: string | undefined): string {
  const d = detail ?? '';
  const out = OUT.exec(d), inRange = IN_RANGE.exec(d), unread = UNREAD.exec(d);
  const parts: string[] = [];
  if (out) {
    const outIn = inRange?.[1] ? n(inRange[1]) : 0, base = outIn + (inRange ? n(inRange[3]) : 0);
    if (inRange && base && outIn * 10 >= base) {
      parts.push(`${num(outIn)} of its ${num(base)} records in range (${Math.round((100 * outIn) / base)}%) ${outIn === 1 ? 'was left out because its' : 'were left out because their'} own notes say the plant was planted or tended (${inRange[2]}; word list ${out[3]}).`);
    } else {
      const k = n(out[1]);
      parts.push(`${num(k)} ${k === 1 ? 'record was left out because its' : 'records were left out because their'} own notes say the plant was planted or tended (${out[2]}; word list ${out[3]}).`);
    }
  }
  if (unread) {
    const m = n(unread[1]);
    parts.push(`${num(m)} ${m === 1 ? 'record' : 'records'} from GBIF's search ${m === 1 ? 'was' : 'were'} not checked for such notes.`);
  }
  const clauses = d.split('; ');
  if (clauses.includes(NOT_CHECKED_SEARCH)) parts.push("Its records from GBIF's search were not checked for such notes.");
  else if (clauses.includes(NOT_CHECKED_ALL)) parts.push('Its records were not checked for such notes.');
  return parts.join(' ');
}
