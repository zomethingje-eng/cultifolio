<script lang="ts">
  import type { Dossier } from '$dossier/schema';
  import { UPSTREAM_WORD as label, UPSTREAM_NAME, askedDay, climateDetail, foundNotShown, registerRow, registerDetail } from '$lib/ui/ref/upstream';
  import { readerWords } from '$lib/ui/ref/words';
  import { unitJoin } from '$lib/ui/ref/src-words';
  import { changedSince } from '$core/dates';
  import { sampleWords, withSampleWords } from '$lib/ui/ref/sample-words';
  // What it reads of the record, and the count of the datasets its open records came from: the species page carries the count, not the list (round seventy-seven).
  let { dossier, datasets, grinUnder = null }: { /** Round 446: the name GRIN records, where it is a synonym of the plant's (`grinUnder`, $dossier/food-note). */ grinUnder?: string | null; dossier: Pick<Dossier, 'listed' | 'upstream' | 'built'> & Partial<Pick<Dossier, 'photos' | 'climate' | 'distribution' | 'changed' | 'ids'>> & { occurrences?: Partial<Pick<Dossier['occurrences'], 'sample' | 'keys'>> }; datasets: number } = $props();
  // Round 344 (reply 52, 14c; rule 2): the download's citation says how many of the page's records there it read, where
  // the download holds more than a build reads of one key (`sample-words.ts`).
  const sampled = $derived(sampleWords(dossier.occurrences?.sample, dossier.ids?.gbif, !!dossier.occurrences?.keys?.some((k) => k.from === 'download')));
  // Each row as the page shows it: a source read and set aside is "answered", never "nothing to report" (round eighty-five; A8, S8).
  const rows = $derived(Object.entries(dossier.upstream).map(([src, u]) => [src, registerRow(src, u, dossier)] as const));
  // "refused" for a refusal, as the photographs' line and the footer say it, never "did not answer"; each row named in
  // plain words with its id beside it, and the climate's reason read as its source did (round sixty-two; the grower
  // review's 2, the words review's 12).
  // An answer the page shows none of says what was found (round eighty-two, F; review 1's 29).
  // In a reader's words: no file of the repository, and a merged page's key said as that (round eighty-four; A6e).
  // The row's status word is its pill; the detail does not say it again (round eighty-five; round eighty-six, S15: `registerDetail`).
  const detail = (src: string, d: string | undefined) => { const t = detailAsStored(src, d); return t ? unitJoin(t) : t; }; // round 248: "6.5 °C/km" joined
  const detailAsStored = (src: string, d: string | undefined) => registerDetail(dossier.upstream[src] ? registerRow(src, dossier.upstream[src]!, dossier).status : '', readerWords([src === 'climate' ? climateDetail(d, dossier.upstream) : src === 'gbif.occurrences' ? withSampleWords(d, sampled) : d, foundNotShown(src, registerRow(src, dossier.upstream[src]!, dossier), dossier)].filter(Boolean).join('; ')));
  // Round 353: iNaturalist's names for the plant, where they are not Kew's ("Fagonia orientalis"; "A, B and C").
  const asNames = (n: string[]) => [n.slice(0, -1).join(', '), n[n.length - 1]].filter(Boolean).join(' and ');
  // Two answers where one is taken is a settled answer, not a failure: no warning tone (round sixty-nine; triage-68 M8).
  const tone = (s: string) => (s === 'ok' ? 'ok' : s === 'none' || s === 'skipped' || s === 'ambiguous' ? '' : 'warn');
</script>

<details class="prov">
  <summary><span class="k say">Where this page came from</span> <span class="faint small">built {dossier.built.slice(0, 10)}{#if changedSince(dossier)}, changed {changedSince(dossier)}{/if}</span><span class="op" aria-hidden="true">open</span></summary>
  <div class="rows">
    {#each rows as [src, u]}
      <div class="row"><span>{UPSTREAM_NAME[src] ?? src}{#if UPSTREAM_NAME[src]}{' '}<code class="faint">{src}</code>{/if}</span> <span class="pill {tone(u.status)}">{label[u.status] ?? u.status}</span>{#if u.asOf}<span class="faint small">as of {u.asOf}</span>{:else if askedDay(u)}<span class="faint small">asked {askedDay(u)}</span>{/if}<!-- a source read from a file (Kew's files, a GBIF download) is as of the file's day, not asked on the build's (round seventy-two, B1) --><!-- a source not asked has no day it was asked (round sixty-two; outside review A35) -->{#if detail(src, u.detail)}<span class="faint small">{detail(src, u.detail)}</span>{/if}</div>
    {/each}
  </div>
  <!-- Round 353 (the reviewer's reply 69): why a species with no cultivated record is here, once on the page and here only. -->
  {#if dossier.listed}{@const l = dossier.listed}<p class="faint small" id="listed">Here by <a href="/about/how#second">the second rule</a>: on {l.open}, iNaturalist held {l.n.toLocaleString('en-GB')} open-licence, research-grade observations of it{#if l.as?.length}, as {asNames(l.as)},{/if} not marked cultivated. The list counted no cultivated record of it on {l.counts}; {#if l.grin}GRIN Taxonomy ({l.grin}) records {#if grinUnder}{grinUnder}, as a food{:else}it as a garden or food plant{/if}. Genebank{:else}genebank{/if} records are not counted.</p>{/if}
  <!-- Not "this build", which reads as the app's version: the build of this page (round fifty-eight; the accessibility review). -->
  <p class="faint small">Every source is recorded as having answered, reported nothing, refused, failed, not been asked, or answered twice where one answer is taken (“not taken: two items answered”), and, for a source asked when this page was built, when: the figures are as the source held them that day; a source read from a file (Kew's World Checklist, a GBIF download) says "as of" the file's day instead; a row carried from an earlier build of the page gives the day that build asked. Only “nothing to report” is ever shown as an absence. {#if datasets}Records came from {datasets} dataset{datasets === 1 ? '' : 's'} via GBIF.org; each carries its own licence.{/if}</p>
</details>

<style>
  /* Between two thin rules, flush with the page, its "open" in plain words (round eighty-seven's look; the review of stage
     2's pages, 8). */
  .prov { margin-top: 2.5rem; padding: 0.8rem 0; background: none; border-radius: 0; box-shadow: none; border-top: 1px solid var(--rule); border-bottom: 1px solid var(--rule); }
  /* A flex summary loses the browser's own triangle: it draws the page's "›" as every other disclosure does, turned when open,
     and says "open" on the right, so the card reads as one that opens (round eighty-four; W7). */
  summary { cursor: pointer; display: flex; gap: 0.8rem; align-items: baseline; flex-wrap: wrap; list-style: none; }
  summary::-webkit-details-marker { display: none; }
  summary::before { content: '›'; content: '›' / ''; display: inline-block; transition: transform 0.15s; color: var(--accent); font-weight: 700; font-size: var(--fs-lg); line-height: 1; }
  .prov[open] > summary::before { transform: rotate(90deg); }
  summary .op { margin-left: auto; font-size: var(--fs-sm); letter-spacing: 0; text-transform: none; color: var(--link, var(--accent)); font-weight: 400; }
  .prov[open] > summary .op { display: none; }
  summary:hover .k { color: var(--accent); }
  @media (prefers-reduced-motion: reduce) { summary::before { transition: none; } }
  /* One column no wider than the card: the column took the width of a row's whole line as its least, so at 200 % text each
     row ran out of the page (Galaxy S8: the page 495 px wide at 360, "gbif.species" cut at the card's edge) (round
     eighty-six; review P's P7). Held to the card, a row wraps, and a word longer than the card breaks where it must: the
     source's key, or a download's address (https://doi.org/10.15468/dl.…). */
  .rows { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.3rem; margin-block: 0.8rem; }
  .row > * { min-width: 0; overflow-wrap: anywhere; }
  .row { display: flex; gap: 0.6rem; align-items: center; flex-wrap: wrap; font-size: var(--fs-md); }
  /* A row's name, its key and its reason wrap inside the card at 200% text, not past the screen's edge (round eighty-six;
     review P's P7: 495 px of page at 360). */
  .row > span, .row code { min-width: 0; max-width: 100%; overflow-wrap: anywhere; }
  .small { font-size: var(--fs-md); }
</style>
