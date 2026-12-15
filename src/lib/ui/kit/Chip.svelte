<script lang="ts">
  /**
   * The chip (round 268, UX-5 2.3): a pill, 1 px rule border, card background. Selected: the green tint with a green
   * border and text; a filter that is on is ink filled (`filter`). A link when it has `href`, else a button that says
   * whether it is pressed. At least 44 px to press (UX-5 1.7): the pill is drawn 34 px tall and its box is 44.
   */
  import type { Snippet } from 'svelte';
  let { href, selected = false, filter = false, onclick, title, children }: {
    href?: string; selected?: boolean; filter?: boolean; onclick?: (e: MouseEvent) => void; title?: string; children: Snippet;
  } = $props();
</script>

{#if href}
  <a class="chip" class:on={selected && !filter} class:fon={selected && filter} {href} {title} aria-current={selected ? 'true' : undefined} {onclick}><span>{@render children()}</span></a>
{:else}
  <button type="button" class="chip" class:on={selected && !filter} class:fon={selected && filter} {title} aria-pressed={selected} {onclick}><span>{@render children()}</span></button>
{/if}

<style>
  .chip { display: inline-flex; align-items: center; min-height: 44px; padding: 0; border: 0; background: none; font: inherit; color: var(--ink); text-decoration: none; cursor: pointer; }
  .chip span { display: inline-flex; align-items: center; gap: 6px; min-height: 34px; padding: 0 14px; border: 1px solid var(--edge); border-radius: 999px; background: var(--card); font-size: 0.875rem; white-space: nowrap; }
  .chip:hover span { border-color: var(--ink2); }
  .chip.on span { background: var(--accent-soft); border-color: var(--accent); color: var(--accent); font-weight: 600; }
  .chip.fon span { background: var(--ink); border-color: var(--ink); color: var(--bg); }
  .chip:focus-visible { outline: none; }
  .chip:focus-visible span { outline: 2px solid var(--link); outline-offset: 2px; }
</style>
