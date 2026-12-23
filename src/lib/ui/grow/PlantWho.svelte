<script lang="ts">
  /**
   * A plant in a line of Today's (round 378; Design's reply 14, 8): the name the grower uses, else the everyday name the
   * index gives, else the botanical name, and the number after it in the mono face; the number first where the list is set
   * to lead with it (`prefs.numberFirst`), with the name the record holds, as before.
   */
  import PlantName from '$lib/ui/PlantName.svelte';
  import { prefs } from '$lib/ui/prefs.svelte';
  import { accNo, type Accession } from '$lib/db/types';
  import { everyday } from './everyday.svelte';
  let { plant }: { plant: Accession } = $props();
</script>

{#if prefs.numberFirst}<b>{accNo(plant)}</b> <i><PlantName {plant} /></i>{:else}<i><PlantName {plant} common={everyday.of(plant)} /></i> <span class="no">{accNo(plant)}</span>{/if}

<style>
  .no { font-family: var(--mono); font-size: var(--fs-xs); color: var(--ink3); white-space: nowrap; }
</style>
