/**
 * Round 291 (DATA-1's step 1): the list sources' readers, one a source, under the id of its card
 * (src/lib/dossier/list-cards.ts). A reader is the part of a description that is the source's own: where its file is,
 * the columns that hold the name and the fact, and how the fact is worded. Everything else is the loader's
 * (scripts/lists/loader.ts).
 */
import { join } from 'node:path';
import { readRData, frameOf, cell } from './rdata';
import type { Row } from './list-lib';
import type { ListReader } from './loader';
import { LIST_READERS_UX4 } from './descriptions-ux4';

/**
 * Rosbakh et al. 2023's four codes in words. The codes are the file's; the words are the seed-dormancy classes those
 * letters stand for in the literature, two of the file's codes each joining two classes. They are still to be held
 * against the paper's own definitions, which is why the card is not shown.
 */
export const DORMANCY: Readonly<Record<string, string>> = {
  ND: 'non-dormant',
  PD: 'physiological',
  'PY(PD)': 'physical, or physical with physiological',
  'M(P)D': 'morphological or morphophysiological'
};

/**
 * The hand-off's source 8. The file is one R workspace holding one data frame, "dat": a row is one place of a species
 * (4,025,433 of them), with the species' class repeated on it. Read here as one row a species and class; the
 * coordinates are not read. Decoding only: `rdata.ts` refuses a workspace that holds anything but vectors, lists and
 * attributes.
 */
const seedDormancy: ListReader = {
  id: 'seed-dormancy',
  folder: '08-rosbakh-dormancy',
  async rows(dir) {
    const w = await readRData(join(dir, 'Rosbakh et al.(2023)_NewPhyt_Seed dormancy.Rdata'));
    const dat = w.vars.get('dat'), f = dat && frameOf(dat);
    if (!f) throw new Error('seed-dormancy: the workspace holds no data frame "dat"');
    const at = (name: string) => { const i = f.names.indexOf(name); if (i < 0) throw new Error(`seed-dormancy: no column ${name}`); return f.cols[i]; };
    const sp = cell(at('species')), cls = cell(at('DormancyShort'));
    const seen = new Set<string>();
    const rows: Row[] = [];
    for (let i = 0; i < f.rows; i++) {
      const name = sp(i), c = cls(i);
      if (name == null || c == null) continue;
      const k = `${name}\u0000${c}`;
      if (seen.has(k)) continue;
      seen.add(k);
      rows.push({ name, fact: c });
    }
    return rows;
  },
  // Each class in words with the file's code beside it; a code with no words here is not worded (rule 3).
  word: (facts) => (facts.length && facts.every((c) => DORMANCY[c]) ? facts.map((c) => `${DORMANCY[c]} (${c})`).join('; ') : null)
};

export const LIST_READERS: readonly ListReader[] = [seedDormancy, ...LIST_READERS_UX4];
