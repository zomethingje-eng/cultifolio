/**
 * What a build carries of the links agent's fields (round eighty-seven, stage 2): the walk derives every page again
 * (offline or online), and a build writes a new dossier, so `flowering`, `elsewhere` and `parents`, which only the fills
 * and Kew's file write, would be lost on every page it derives. Each is carried from the build before, unless it is
 * another taxon's or another item's:
 *
 *   - `flowering` only while the page's iNaturalist taxon is the one it was read for (GBIF's download's count, round
 *     ninety-two: while the page's own GBIF key is the one it was counted under);
 *   - `elsewhere.wikidata` only while the page's Wikidata item is the one read;
 *   - `elsewhere.published`, `parents` and `infra` (round 356; Kew's file's) as they were; a walk given Kew's file reads them again after
 *     deriving the pages (`fillKewPublished`), which corrects them where Kew's entry changed.
 *   - `type` (round 385; round 278's fill): while the page is the one it was read for. The fill was never named here, so the walks of 22 and
 *     23 December 2026 left the line on 3% of the pages. It names the download and the day it was read; `--fill types` reads it again.
 *
 * A field this build already holds is left as it is. Pure.
 */
import type { Dossier } from './schema';
import { literatureOff } from './sources/openalex';

type Carried = Pick<Dossier, 'ids'> & Partial<Pick<Dossier, 'key' | 'flowering' | 'elsewhere' | 'parents' | 'infra' | 'type'>>;

export function carryLinks(prev: Carried | null | undefined, d: Carried): void {
  if (!prev) return;
  // Round ninety-two: a count from GBIF's download is carried while the page's own GBIF key is the one it was counted under.
  const f = prev.flowering;
  if (!d.flowering && f && ('source' in f ? f.key === d.ids.gbif : f.taxon === d.ids.inat)) d.flowering = f;
  const wd = !d.elsewhere?.wikidata && prev.elsewhere?.wikidata && prev.elsewhere.wikidata.item === d.ids.wikidata ? prev.elsewhere.wikidata : d.elsewhere?.wikidata;
  const pub = d.elsewhere?.published ?? prev.elsewhere?.published;
  if (wd || pub) d.elsewhere = { ...(d.elsewhere ?? {}), ...(wd ? { wikidata: wd } : {}), ...(pub ? { published: pub } : {}) };
  if (!d.parents && prev.parents) d.parents = prev.parents;
  if (!d.infra && prev.infra) d.infra = prev.infra;
  if (!d.type && prev.type && prev.key === d.key) d.type = prev.type;
}

type WithPapers = Pick<Dossier, 'name' | 'literature' | 'upstream'> & Partial<Pick<Dossier, 'literatureCounts'>>;

/**
 * The papers OpenAlex's fill wrote (round 133's title rule; round 137): carried through any build while the page's
 * scientific name is the one the fill searched titles for, with their counts and the fill's own row (its day and words),
 * since a build asks OpenAlex nothing and would otherwise leave the page with none (`literatureOff`). A refused asking
 * is not carried: the fill asks again. A build that holds papers of its own keeps them. Pure.
 */
export function carryTitleLiterature(prev: WithPapers | null | undefined, d: WithPapers): void {
  const row = prev?.upstream?.openalex;
  if (!prev || !row || !/^title rule:/.test(row.detail ?? '') || (row.status !== 'ok' && row.status !== 'none')) return;
  if (prev.name.scientific !== d.name.scientific) return;
  if (d.literature.length || (d.upstream.openalex && !literatureOff(d.upstream.openalex))) return;
  d.literature = prev.literature;
  if (prev.literatureCounts) d.literatureCounts = prev.literatureCounts;
  d.upstream.openalex = row;
}
