<script lang="ts">
  /**
   * A plant's full name, set as the list sets it: the Latin in italics, a cultivar in roman quotes, a cross with its parents
   * (round sixty; the grower review, 7). Where the grower has a name of their own for it, that leads, in roman, and the
   * botanical name follows, quieter (round 368). `botanical`: the botanical name alone, for a label or a report.
   * `common`: the everyday name the index gives, where the caller has it (round 378); the grower's own comes before it.
   */
  import SpeciesName from '$lib/ui/SpeciesName.svelte';
  import { plantName, knownName, botanicalUnder } from '$lib/ui/plant-label';
  let { plant, botanical = false, common = null }: { plant: { taxonName: string; knownAs?: string | null; cultivar?: string | null; nameKind?: string | null; parentage?: string | null }; botanical?: boolean; common?: string | null } = $props();
  const n = $derived(plantName(plant));
  const known = $derived(botanical ? null : (knownName(plant) ?? common));
</script>

{#snippet latin()}<SpeciesName name={n.sci} />{#if n.cultivar}{' '}<span class="cv">‘{n.cultivar}’</span>{/if}{/snippet}
{#if known}<span class="known">{known}</span>{#if botanicalUnder(plant, common)}{' '}<span class="under">{@render latin()}</span>{/if}{:else}{@render latin()}{/if}

<style>
  .cv { font-style: normal; }
  .known { font-style: normal; }
  .under { font-size: 0.86em; font-weight: 400; color: var(--ink3); }
</style>
