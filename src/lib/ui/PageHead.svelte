<script lang="ts">
  import { page } from '$app/state';
  import { sectionOf } from '$lib/ui/section';
  /**
   * The one head every list page wears, so the pages read as one site: the kicker and the places control on top, the
   * title with at most one action beside it, one line under the title saying what the page is for, and the count in
   * the mono style only where a count matters. The five places live in the top bar (and the phone's tab bar), so they
   * are one tap away from a plant or a bench too, not only from a list page. A detail page has its own head (the id card).
   */
  /** `compact`: on a phone the head is one line, the title with the count beside it; the kicker and the sentence are for wider screens, where there is room (round fifty, 1). A list page's first screen is for its list. */
  /** `keepSub`: the sentence stays on a phone too, for a page whose sentence is what a stranger needs (the front page to a visitor; round fifty-eight). */
  /**
   * `countRow`: on a phone the count has a row of its own under the title, never beside it. Beside it, whether it fitted
   * on the title's line depended on the face it was set in, so a count that fitted in the fallback face and not in the
   * web face (the fixture's "3 species · 3 with habitat climate" in Firefox) moved the page by a line when the fonts
   * arrived (round sixty-nine; triage-68 P4, IND-13). The live count is long enough to sit under the title either way.
   */
  let { title, sub, subline, count, places = true, kick, compact = false, keepSub = false, countRow = false, children }: { title: string; sub?: string; subline?: import('svelte').Snippet; count?: string; places?: boolean; kick?: string; compact?: boolean; keepSub?: boolean; countRow?: boolean; children?: import('svelte').Snippet } = $props();
  /** Round 198 (the review hand-off's 72.22): the kicker is the page's section, never "Cultifolio", unless a page names its own. */
  const kicker = $derived(kick ?? sectionOf(page.url.pathname));
</script>

<header class="phead" class:compact class:keepsub={keepSub} class:countrow={countRow}>
  <div class="kick">{kicker}</div>
  <div class="titlerow">
    <h1 class="q">{title}</h1>
    {#if compact && count}<span class="inlinecount seccount">{count}</span>{/if}
    {#if children}<div class="acts">{@render children()}</div>{/if}
  </div>
  {#if subline}<p class="secsub">{@render subline()}</p>{:else if sub}<p class="secsub">{sub}</p>{/if}
  {#if count}<p class="seccount fullcount">{count}</p>{/if}
</header>

<style>
  .phead { margin: 22px 0 18px; }
  .titlerow { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-top: 4px; }
  .titlerow h1 { margin: 0; }
  .acts { display: flex; gap: 8px; flex-wrap: wrap; }
  .phead :global(.secsub) { margin: 6px 0 0; }
  .phead :global(.seccount) { margin: 6px 0 0; }
  .inlinecount { display: none; margin: 0; }
  @media (max-width: 700px) {
    .phead { margin-top: 16px; } .titlerow { margin-top: 2px; }
    .phead.compact { margin: 12px 0 10px; }
    .phead.compact .kick, .phead.compact:not(.keepsub) :global(.secsub), .phead.compact .fullcount { display: none; }
    .phead.compact.keepsub :global(.secsub) { font-size: var(--fs-md); line-height: 1.5; }
    .phead.compact .titlerow { align-items: baseline; justify-content: flex-start; flex-wrap: wrap; row-gap: 2px; }
    .phead.compact .titlerow h1 { font-size: 1.625rem; }
    /* The count wraps under the title rather than being cut ("14 growing · 14 plant numb…"; round fifty-nine). */
    .phead.compact .inlinecount { display: inline; font-size: var(--fs-sm); white-space: normal; min-width: 0; }
    .phead.compact .acts { margin-left: auto; flex: none; }
    .phead.compact .titlerow h1 { white-space: nowrap; }
    .phead.compact.countrow .inlinecount { flex-basis: 100%; }
    /* With an action beside the title there is no room for the count on the line: it goes under, small (round fifty, 4). */
    .phead.compact .titlerow:has(.acts > :global(:not(.wideonly))) .inlinecount { display: none; }
    .phead.compact:has(.titlerow .acts > :global(:not(.wideonly))) .fullcount { display: block; margin-top: 2px; }
    .phead.compact .acts > :global(.wideonly) { display: none; } /* an action the phone has elsewhere, such as the + in the top bar */
    .phead.compact .acts :global(.btn) { padding: 7px 13px; font-size: var(--fs-md); min-height: var(--tap); } /* the tap token, not 36 px (round fifty-eight) */
  }
  /* Round 268: at 320 px "My plants" and its two buttons need 289 px in the stand-in faces and 286 px in the web fonts,
     with 288 px of room, so the row wrapped and then closed up as the fonts came (r85u A16f, 0.033). Below 360 px the
     buttons take their own line, in either face. */
  @media (max-width: 359px) {
    .phead.compact .acts { flex: 0 0 100%; margin-left: 0; }
  }
</style>
