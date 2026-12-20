import { notInDownload } from '$lib/dossier/not-in-download';
import { corpusNow } from '$lib/server/dossiers';
import { today } from './today.server';
import { citeOf } from './reference';
import { limited } from '$lib/server/sync';
import { listsNow, listsUnasked } from '$lib/server/lists';
import { listTable, listNoHomeShown, LIST_SECTIONS } from '$dossier/lists';
import { GRIN_EXCLUDED, GRIN_WAITING, GRIN_VERSION, excludedWords, waitingWords, grinReadWords } from '$dossier/grin-names';
import grinOn from '$dossier/grin-names-on.json';
import { LICENCE_ROWS } from './licences';
import type { PageServerLoad } from './$types';

/**
 * /about/data reads the reference the Worker serves when it is asked (round eighty-seven; plan D6): the manifest's id and
 * the day it was built, for the citation, and the GBIF downloads the day's species cites, so neither is a figure of the
 * day the page was written. Not prerendered for that reason. A corpus that cannot be read is said so on the page, not
 * answered as an error: the page's other sections hold.
 */
export const load: PageServerLoad = async ({ platform, fetch, setHeaders, getClientAddress }) => {
  // Short and private, as the front page's: the HTML names the build's hashed files, and a copy kept past a deploy would
  // name files that are gone.
  setHeaders({ 'cache-control': 'private, max-age=60' });
  const c = await corpusNow(platform, fetch).catch(() => null);
  // The day's species' record is a reference read, counted per address as /api/dossier's is; past the count the page
  // says the download could not be read just now, as it says when the record does not answer.
  const held = c ? await limited(platform, getClientAddress, 'reference').catch(() => null) : null;
  const t = c && !held ? await today(platform, fetch, c).catch(() => null) : null;
  // Round 291 (DATA-1's step 1): the list sources as rows of the licences' table, from the same cards the species page
  // draws by. Round 333: a row for every card the site is built to show, read or not, so a count of the table made
  // when the site is built is never ahead of it; the read adds its day. What the page says of the closed list, a
  // source's notes and its terms is said for the rows a served read holds (`listsRead`), since only those are on a
  // species page (rule 5).
  const sets = c ? await listsNow(platform, fetch, c).catch(() => listsUnasked(c)) : listsUnasked(null);
  const lists = listTable(sets);
  return {
    // Round 333: the table's rows, one for each source (licences.ts); the footer counts them.
    licences: LICENCE_ROWS,
    lists,
    listsRead: lists.filter((r) => r.read),
    // Round 326 (the reviewer's replies 48 and 49): the pages a source was not asked for because their GBIF records are
    // not in the download read, from the read's own figures; one sentence where they are the same, else one a source.
    notInDownload: notInDownload(sets, lists),
    // Round 298: GRIN's common names in the search: the day its file was read with that day's counts, and the two lists'
    // own counts, each in the sentence the page prints (made here so the page's script carries none of the rule's code).
    // Round 308: the names rule keeps a slur out of GRIN's names as out of every source's; the two lists are said only
    // where they hold a name (`lists`).
    grin: { version: GRIN_VERSION, read: grinReadWords(grinOn), lists: GRIN_EXCLUDED.length + GRIN_WAITING.length > 0, excluded: excludedWords(GRIN_EXCLUDED.length), waiting: waitingWords(GRIN_WAITING.length) },
    // Round 297: whether the species page draws "Lists asked for this page" yet, so this page says of it only what is so (rule 5).
    listsAsked: LIST_SECTIONS.asked === 'drawn',
    // Round 315 (the reviewer's reply 22): whether a page can hold a list's fact and lack the section it stands in, which is
    // so once a list the served read shows states a fact in such a spot ("How cold it gets"); until then this page does
    // not say it (rule 5).
    listsNoHome: listNoHomeShown(sets),
    cite: citeOf(c),
    species: c?.manifest?.species ?? null,
    downloads: t?.downloads ?? null,
    from: t ? { slug: t.slug, name: t.name } : null
  };
};
