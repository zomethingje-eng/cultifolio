<script lang="ts">
  /**
   * The plants that have a report (round 436; an outside review): each by its everyday name, its botanical name and how many
   * reports, leading to that plant's own list. /growers had growers and dates and no way to a plant. Drawn only where there
   * is one; a list that could not be read is said so (rule 2).
   */
  import SpeciesName from '$lib/ui/SpeciesName.svelte';
  import type { PlantRow } from '$lib/growers/plant-rows';
  let { plants }: { plants: PlantRow[] } = $props();
</script>

<ul class="plants">
  {#each plants as p (p.key)}
    <li><a href="/growers/reports?species={p.key}"><span class="nm">{#if p.common}<b>{p.common}</b>{' '}{/if}<SpeciesName name={p.name} /></span> <span class="n">{p.n}{p.n === 1 ? ' report' : ' reports'}</span></a></li>
  {/each}
</ul>

<style>
  .plants { list-style: none; margin: 0 0 8px; padding: 0; }
  .plants li { border-top: 1px solid var(--rule); }
  .plants li:last-child { border-bottom: 1px solid var(--rule); }
  .plants a { display: flex; align-items: center; justify-content: space-between; gap: 4px 12px; min-height: var(--tap); padding: 4px 0; color: var(--ink); text-decoration: none; }
  .plants a:hover .nm { text-decoration: underline; text-underline-offset: 3px; }
  .nm { min-width: 0; }
  .nm :global(i) { line-height: 0; } /* as /growers' rows (round 438): an italic name takes no part in its line's height */
  .n { flex: none; font-size: var(--fs-sm); color: var(--ink2); }
</style>
