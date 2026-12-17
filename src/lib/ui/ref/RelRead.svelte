<script lang="ts">
  /**
   * A species page's strip, its line of sources and days read (round 311, the owner's D52; the coordinator's D76): drawn
   * under a strip on a page with a habitat climate, and spanning only the tiles that print habitat figures
   * (`figuredRows`), so a strip none of whose tiles prints one (the genus strip) says nothing of when figures were read.
   */
  import { figuredRows } from '$lib/browse/row-words';
  import { listReadLine, LIST_SOURCES } from '$lib/ui/ref/source-line';
  import { spanOf } from '$dossier/read-day';
  import { units } from '$lib/ui/units.svelte';

  let { cards, id, climate }: { cards: ReadonlyArray<{ climate?: string; low?: number; rain?: number; yr?: unknown; rd?: unknown }>; id: string; climate: boolean } = $props();
  const line = $derived(climate ? listReadLine(LIST_SOURCES, spanOf(figuredRows(cards, units.current))) : null);
</script>

{#if line}<p class="small muted relread" {id}>{line}</p>{/if}
