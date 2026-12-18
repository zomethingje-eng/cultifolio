import { corpusNow } from '$lib/server/dossiers';
import { today } from './today.server';
import { citeOf } from './reference';
import { limited } from '$lib/server/sync';
import { listsNow } from '$lib/server/lists';
import { listTable, LIST_SECTIONS, LIST_NO_HOME, type ListSection } from '$dossier/lists';
import { GRIN_EXCLUDED, GRIN_WAITING, GRIN_VERSION, excludedWords, waitingWords, grinReadWords } from '$dossier/grin-names';
import grinOn from '$dossier/grin-names-on.json';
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
  // Round 291 (DATA-1's step 1): the list sources the served read shows, as rows of the licences' table, from the same
  // cards the species page draws by; none where there is no read, which is so until a build is in the bucket.
  const lists = c ? listTable(await listsNow(platform, fetch, c).catch(() => [])) : [];
  return {
    lists,
    // Round 298: GRIN's common names in the search: the day its file was read with that day's counts, and the two lists'
    // own counts, each in the sentence the page prints (made here so the page's script carries none of the rule's code).
    grin: { version: GRIN_VERSION, read: grinReadWords(grinOn), excluded: excludedWords(GRIN_EXCLUDED.length), waiting: waitingWords(GRIN_WAITING.length) },
    // Round 297: whether the species page draws "Lists asked for this page" yet, so this page says of it only what is so (rule 5).
    listsAsked: LIST_SECTIONS.asked === 'drawn',
    // Round 315 (the reviewer's reply 22): whether a page can hold a list's fact and lack the section it stands in, which is
    // so once a spot whose section a page may not draw is drawn; until then this page does not say it (rule 5).
    listsNoHome: (Object.keys(LIST_NO_HOME) as ListSection[]).some((s) => LIST_SECTIONS[s] === 'drawn'),
    cite: citeOf(c),
    species: c?.manifest?.species ?? null,
    downloads: t?.downloads ?? null,
    from: t ? { slug: t.slug, name: t.name } : null
  };
};
