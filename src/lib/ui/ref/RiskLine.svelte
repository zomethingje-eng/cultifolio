<script lang="ts">
  /**
   * Kew's predicted extinction risk in one line (round eighty-seven, stage 2; the sources agent): the model's probability
   * that the species is threatened, its 95% interval and its confidence, said as a model's prediction and never as an
   * assessment, with the paper, Kew's data's date, its licence and the day read. No IUCN category (IUCN's terms do not
   * allow it here): where the file marks the species as assessed, the line sends the reader to IUCN's own page, by the
   * IUCN id the page holds from Wikidata (P627), or says to read it there. Words: `source-words.ts`.
   *
   * Round 276 (UX-4's 111): by IUCN's written permission of 14 December 2026, the category, the year of the assessment and
   * a link, from what the build read through IUCN's API (`$lib/server/redlist`), cited with IUCN's citation, the version
   * and the day read. Kew's prediction is folded under it. Where IUCN's list was read and holds no assessment the line
   * says so and the prediction shows open; where an answer could not be taken, or there is no read, the line is as it was.
   */
  import type { Risk } from '$dossier/schema';
  import type { RedListView } from '$dossier/redlist';
  import { riskWords, iucnUrl, dayWords, RISK_DOI, RISK_DATA } from './source-words';
  // The Red List's line comes drawn by the server (`redListHtml`, every word escaped there), so this script carries none of it.
  let { risk = null, iucnId = null, redList = null, html = null }: { risk?: Risk | null; iucnId?: string | null; redList?: RedListView | null; html?: string | null } = $props();
  const w = $derived(riskWords(risk));
</script>

{#snippet credit()}{#if w.credit && risk}{' '}<span class="cr"><a href={RISK_DOI} rel="noopener">Bachman et al. 2024</a>, New Phytologist; <a href={RISK_DATA} rel="noopener">Kew's data</a> of {dayWords(risk.asOf) || 'a date not known'}, CC BY 4.0; read {risk.read}.</span>{/if}{/snippet}
{#snippet model()}<details class="riskmodel" id="risk-model"><summary>Kew's model's prediction, which the assessment comes before</summary><p><b>{w.head}</b> {w.body}{@render credit()}</p></details>{/snippet}
{#if redList?.kind === 'taken' || redList?.kind === 'none'}
  <div class="srcline" id="risk-line">
    {@html html ?? ''}
    {#if redList.kind === 'taken' && risk?.status === 'ok'}{@render model()}{:else}<p><b>{w.head}</b> {w.body}{@render credit()}</p>{/if}
  </div>
{:else if risk?.status === 'ok' && risk.assessed}
  <!-- Round 178 (finding 69.9): where the IUCN Red List has assessed the species, the assessment leads and the model's
       prediction is folded under it. The category is not copied (IUCN's terms); the line links. -->
  <div class="srcline" id="risk-line">
    <p id="risk-iucn"><b>Assessed by the IUCN Red List:</b> {#if iucnId}<a href={iucnUrl(iucnId)} rel="noopener">read the assessment there</a>{:else}read the assessment there (the page holds no IUCN id to link){/if}. Kew's file marks the species as assessed; the category is not copied here.</p>
    {@render model()}
  </div>
{:else}
  <p class="srcline" id="risk-line"><b>{w.head}</b> {w.body}{@render credit()}</p>
{/if}
{#if redList?.kind === 'not-asked'}<p class="srcline" id="risk-not-asked"><b>IUCN Red List:</b> {redList.text}</p>{/if}

<style>
  .srcline { margin: 4px 0; font-size: var(--fs-sm); line-height: 1.45; color: var(--ink2); font-variant-numeric: var(--figs); }
  .srcline :global(b) { color: var(--ink); font-weight: 600; }
  .srcline :global(.cr) { color: var(--mut); }
  /* Round 276: the server-drawn line's word of art, as Term draws it before the page starts (Term.svelte's .tw). */
  .srcline :global(a.tw) { color: inherit; text-decoration: underline dotted; text-decoration-thickness: 1px; text-underline-offset: 3px; }
  .srcline p { margin: 0; }
  #risk-model summary { cursor: pointer; color: var(--ink2); }
  #risk-model p { margin-top: 4px; }
</style>
