<script lang="ts">
  /**
   * The row that opens in place (round 268, UX-5 2.3's section row): a closed section is a serif heading, a chevron and
   * one line of `soft` text stating the section's main fact; it opens where it is. A details element, so it opens and reads
   * with scripts off (UX-5 1.8) and is a disclosure to assistive technology. Round 109's rows, restyled.
   */
  import type { Snippet } from 'svelte';
  let { id, heading, fact, open = $bindable(false), level = 2, children }: {
    id?: string; heading: string; fact?: string; open?: boolean; level?: 2 | 3; children: Snippet;
  } = $props();
</script>

<details class="orow" {id} bind:open>
  <summary>
    <span class="h"><svelte:element this={`h${level}`} class="t">{heading}</svelte:element>{#if fact}<span class="f">{fact}</span>{/if}</span>
    <svg class="chev" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" /></svg>
  </summary>
  <div class="in">{@render children()}</div>
</details>

<style>
  .orow { border-top: 1px solid var(--rule); }
  summary { display: flex; align-items: center; gap: 12px; min-height: 44px; padding: 12px 0; cursor: pointer; list-style: none; }
  summary::-webkit-details-marker { display: none; }
  summary:focus-visible { outline: 2px solid var(--link); outline-offset: 2px; border-radius: 6px; }
  .h { flex: 1; min-width: 0; }
  .t { display: block; margin: 0; font-family: var(--serif); font-weight: 400; font-style: normal; font-size: 1.25rem; line-height: 1.25; }
  .f { display: block; color: var(--ink2); font-size: 0.9375rem; margin-top: 2px; }
  .chev { flex: none; color: var(--ink2); }
  @media (prefers-reduced-motion: no-preference) { .chev { transition: transform 0.15s; } }
  .orow[open] .chev { transform: rotate(180deg); }
  .in { padding: 0 0 16px; }
</style>
