/**
 * Round 349 (the owner's D165, on round 347's count and D150's rule): a wild record whose own notes say the plant was
 * planted or tended leaves the map, the marker, the habitat climate and the counts, as a living specimen or a record at a
 * botanic garden does, and is counted.
 *
 * The download's kept rows carry no notes (80 bytes a row; round 283), so the build does not read notes. It reads one fixed
 * file made once from round 347's pass of word list 1.7 (1.5's rows, with the phrases of the reviewer's reply 64 that
 * keep a wild plant beside cultivation or planting, and 1.7's "planted" read only before the plant itself) over both of the site's GBIF downloads
 * (`scripts/dev/notes-left-out-file.ts`): the GBIF id of every record whose habitat, occurrence remarks or field notes hit
 * one of the list's 21 "leave out" rows, with the row's word in English. The file names the downloads it read, and so which
 * records it can speak for: a record served from a download it names was read; a record GBIF's search served was read
 * where its page's key, or its own, is among the keys the second download asked for. Any other record's notes were not
 * checked, and the page says so (rule 2: not checked is not none).
 *
 * The file's sha256 is cited by the record and by /about/how, so the list is seen to be fixed, not guessed again at each
 * build; a new download needs round 347's pass run on it, and a build of the site's pages from the file's download
 * refuses to start without the file.
 */
import type { GbifOccurrence } from './sources/gbif';

/**
 * The file every build reads, as made once (round 349): its sha256, its records, the day it was made and the downloads it
 * read. The corpus script refuses a file whose sha256 is not this one, and /about/how cites these.
 */
export const NOTES_FILE_SHA256 = '208e92489c5fdef5e8e64bb8aebbb48af37a5ee3035c73704b064a255c7fc619';
export const NOTES_FILE_RECORDS = 174251;
export const NOTES_FILE_DAY = '22 December 2026';
export const NOTES_DOWNLOADS = ['10.15468/dl.cjxdbm', '10.15468/dl.kxksma'] as const;
/** The download the file was read over whole (its key, as bulk/download.json names it): a build from it without the file refuses. */
export const NOTES_DOWNLOAD_KEY = '0011963-261214114630708';

/** The file's first line. */
export const NOTES_FORMAT = '# notes-left-out 1';

/** The word list the file is read by. */
export const NOTES_LIST = '1.7';

/** The list's "leave out" rows (1.5's, unchanged in 1.6 and 1.7; 1.7 reads W1258 only before some words), each by the English word a page counts it under. */
export const NOTES_WORDS: Readonly<Record<string, string>> = {
  W1253: 'cultivated', W1254: 'in cultivation', W1255: 'ex hort.', W1257: 'cultivated', W1258: 'planted', W1260: 'greenhouse',
  W1261: 'greenhouse', W1269: 'potted', W1270: 'cultivated', W1274: 'planted', W1282: 'potted', W1287: 'greenhouse',
  W1294: 'cultivated', W1295: 'in cultivation', W1297: 'planted', W1302: 'cultivated', W1303: 'planted', W1305: 'nursery',
  W1306: 'cultivated', W1308: 'cultivated', W1311: 'cultivated'
};

/** The page's words in their order: the commonest first is the page's own order; this one breaks a tie. */
const WORD_ORDER = ['cultivated', 'in cultivation', 'planted', 'potted', 'greenhouse', 'nursery', 'ex hort.'];

export interface NotesFile {
  /** The word list's version (1.7). */
  list: string;
  /** Where the file comes from, as its header says it. */
  source: string;
  /** The DOIs of the downloads whose records the file read whole. */
  downloads: ReadonlySet<string>;
  /** The DOI of the download that read GBIF's search-served species, and the keys it asked for. */
  searchDownload?: string;
  searchKeys: ReadonlySet<number>;
  /** Each record left out, by its GBIF id, with its word. */
  out: ReadonlyMap<number, string>;
  /** The file's sha256, as the record and /about/how cite it. */
  sha256: string;
}

/**
 * The file: its format line, then `# <name>\t<value>` lines (list, source, download, search-download with its keys after a
 * tab, comma-separated), then `gbifID\tword` and one record a line. Anything else refuses, naming the line: a list that
 * cannot be read whole is not applied in part.
 */
export function parseNotesFile(text: string, sha256: string): NotesFile {
  const lines = text.split(/\r?\n/);
  if (lines[0] !== NOTES_FORMAT) throw new Error(`notes file: the first line is not "${NOTES_FORMAT}"`);
  let list = '', source = '', searchDownload: string | undefined;
  const downloads = new Set<string>(), searchKeys = new Set<number>(), out = new Map<number, string>();
  const words = new Set(Object.values(NOTES_WORDS));
  let i = 1;
  for (; i < lines.length && lines[i].startsWith('# '); i++) {
    const [name, value, extra] = lines[i].slice(2).split('\t');
    if (name === 'list') list = value;
    else if (name === 'source') source = value;
    else if (name === 'download') downloads.add(value);
    else if (name === 'search-download') {
      searchDownload = value;
      for (const k of (extra ?? '').split(',')) { if (!/^\d+$/.test(k)) throw new Error(`notes file line ${i + 1}: a search key "${k}" is not a number`); searchKeys.add(+k); }
    } else throw new Error(`notes file line ${i + 1}: "${name}" is not a header the file has`);
  }
  if (list !== NOTES_LIST) throw new Error(`notes file: word list "${list}", where this build reads ${NOTES_LIST}`);
  if (!downloads.size) throw new Error('notes file: no download named');
  if (lines[i] !== 'gbifID\tword') throw new Error(`notes file line ${i + 1}: not the header "gbifID<tab>word"`);
  for (i++; i < lines.length; i++) {
    if (!lines[i]) continue;
    const [id, word, more] = lines[i].split('\t');
    if (!/^\d+$/.test(id ?? '') || !words.has(word) || more !== undefined) throw new Error(`notes file line ${i + 1}: not "<gbifID><tab><word>"`);
    if (out.has(+id)) throw new Error(`notes file line ${i + 1}: GBIF id ${id} twice`);
    out.set(+id, word);
  }
  return { list, source, downloads, ...(searchDownload ? { searchDownload } : {}), searchKeys, out, sha256 };
}

/** The file as one page reads it: which record is out, and whose notes were read. */
export interface NotesRule {
  list: string;
  out: ReadonlyMap<number, string>;
  read: (r: Pick<GbifOccurrence, 'downloadDoi' | 'taxonKey'>) => boolean;
}

/** The rule for a page, by its GBIF keys (its own and the others it reads). */
export function notesRuleFor(f: NotesFile, pageKeys: readonly number[]): NotesRule {
  const pageRead = pageKeys.some((k) => f.searchKeys.has(k));
  return {
    list: f.list,
    out: f.out,
    read: (r) => (r.downloadDoi ? f.downloads.has(r.downloadDoi) : pageRead || (r.taxonKey != null && f.searchKeys.has(r.taxonKey)))
  };
}

/** What one page's records came to under the rule. */
export interface NotesTally {
  /** Records left out, by word. */
  by: Map<string, number>;
  out: number;
  /** Records whose notes were read (the left out among them). */
  read: number;
  /** Records whose notes were not checked. */
  unread: number;
  /** Round 382: those of them from a GBIF download the notes file was not read over, not from GBIF's search. */
  unreadFile?: number;
  /** Reply 64: whether the records were tested against a native range. */
  tested: boolean;
  /** Reply 64: the records left out inside the range, each counted, by word (before records at one spot are merged). */
  outRec: number;
  byRec: Map<string, number>;
  /**
   * Reply 66: counted as the page counts "in range", one a spot after the merge: the spots in range whose every record the
   * notes left, by word; the spots kept (the page's in-range count); and the spots in range holding both a left and a kept
   * record, where the left ones cannot be counted in the page's units.
   */
  outIn: number;
  byIn: Map<string, number>;
  kept: number;
  mixed: number;
}
export const notesTally = (): NotesTally => ({ by: new Map(), out: 0, read: 0, unread: 0, tested: false, outRec: 0, byRec: new Map(), outIn: 0, byIn: new Map(), kept: 0, mixed: 0 });

const s = (n: number) => (n === 1 ? '' : 's');
/** Numbers as the site writes them: 2,000, not 2000 (reply 64). */
const num = (n: number) => n.toLocaleString('en-GB');
const byWords = (by: Map<string, number>) => [...by].sort((a, b) => b[1] - a[1] || WORD_ORDER.indexOf(a[0]) - WORD_ORDER.indexOf(b[0])).map(([w, n]) => `${w} ${num(n)}`).join(', ');

/** Reply 64: a page the fill could not derive offline, whose records no notes rule has checked; the two clauses it takes. */
export const NOT_CHECKED_SEARCH = "its records from GBIF's search not checked for such notes";
export const NOT_CHECKED_ALL = 'its records not checked for such notes';

/**
 * The clause the occurrence source's detail takes, beside the botanic-garden clause (rule 1: what was left out, why, from
 * which notes, counted; rule 2: notes not read are said as not read, never as none). With no rule given (a fixture build,
 * a test) nothing is said, so the page makes no claim about notes either way; the corpus script never builds from GBIF's
 * download without the file.
 */
export function notesWords(t: NotesTally | undefined, list?: string): string {
  if (!t) return '';
  const parts: string[] = [];
  if (t.out) {
    parts.push(`${num(t.out)} record${s(t.out)} left out whose own notes say the plant was planted or tended (${byWords(t.by)}; habitat notes, remarks and field notes, read by word list ${list})`);
    // Reply 64: how many of them lay inside the native range, beside the records kept there, for the page's share.
    // Reply 66: in the page's own units (one a spot, after the merge), so the left and the kept add up to the page's in-range
    // count before leaving; where a spot held both a left and a kept record that cannot be done, and the records are
    // counted as read, saying so.
    if (t.tested) parts.push(t.mixed
      ? `in range, ${num(t.outRec)} record${s(t.outRec)} left out by their notes (${byWords(t.byRec)}), ${MERGED_BEFORE}, ${num(t.mixed)} of their spots also holding a kept record`
      : t.outIn ? `in range, ${num(t.outIn)} left out by their notes (${byWords(t.byIn)}) and ${num(t.kept)} kept` : `in range, none left out by their notes and ${num(t.kept)} kept`);
  } else if (t.read) parts.push(`no record's notes say the plant was planted or tended (the habitat notes, remarks and field notes of ${num(t.read)} record${s(t.read)}, read by word list ${list})`);
  const file = t.unreadFile ?? 0, search = t.unread - file;
  // Every record of a page read from a download the file was not read over: the clause a page not derived takes.
  if (file && !search && !t.out && !t.read) parts.push(NOT_CHECKED_ALL);
  else if (file) parts.push(`${num(file)} record${s(file)} not checked for such notes`);
  if (search) parts.push(`${num(search)} record${s(search)} from GBIF's search not checked for such notes`);
  return parts.join('; ');
}

/** Reply 66: the words for records counted as read where a spot held both a left and a kept record. */
export const MERGED_BEFORE = 'counted before records at one spot are merged';
/**
 * Reply 64: the clause a habitat climate not shown takes when records in range were left out by their own notes; reply
 * 66: in the page's units, or as read where they cannot be, saying so.
 */
export const notesClimateWords = (t: Pick<NotesTally, 'outIn' | 'outRec' | 'mixed'>) => {
  const n = t.mixed ? t.outRec : t.outIn;
  return `${num(n)} record${s(n)} inside the range ${n === 1 ? 'was' : 'were'} left out because ${n === 1 ? 'its' : 'their'} own notes say the plant was planted or tended${t.mixed ? `, ${MERGED_BEFORE}` : ''}`;
};

/** The count `notesWords` wrote on a page, or null where the page's detail holds none (an older build). */
export function notesLeftOut(detail: string | undefined): number | null {
  const m = /(?:^|; )(\d[\d,]*) records? left out whose own notes say/.exec(detail ?? '');
  if (m) return +m[1].replace(/,/g, '');
  return /(?:^|; )no record's notes say/.test(detail ?? '') ? 0 : null;
}
