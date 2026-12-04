<script lang="ts">
  /**
   * Round 211 (the review hand-off's 85.7): "Seed I can offer", the list a donor sends a seed exchange, from the plants
   * with a "Set seed" line in the year chosen ($lib/ui/grow/seed-offer). Made on this device; nothing is sent. Where a
   * parent was collected goes into the list only when the grower ticks it.
   */
  import { onMount } from 'svelte';
  import PageHead from '$lib/ui/PageHead.svelte';
  import Opening from '$lib/db/Opening.svelte';
  import { collection } from '$lib/db/collection.svelte';
  import { setCrumb } from '$lib/ui/crumb.svelte';
  import { saveFile } from '$lib/export/save';
  import { toast } from '$lib/ui/toast.svelte';
  import { offerYears, offerRows, offerText, offerCsv } from '$lib/ui/grow/seed-offer';
  onMount(() => { void collection.load(); });
  $effect(() => { setCrumb([{ label: 'Batches', href: '/propagation' }, { label: 'Seed I can offer' }]); return () => setCrumb([]); });
  const lines = (acc: string) => collection.events(acc);
  const years = $derived(collection.ready ? offerYears(collection.accessions, lines) : []);
  let year = $state('');
  $effect(() => { if (!year && years.length) year = years[0]; });
  let withLocality = $state(false);
  const rows = $derived(year ? offerRows(collection.accessions, lines, year, withLocality) : []);
  async function copy() {
    try { await navigator.clipboard.writeText(offerText(rows)); toast.show(`The list of ${rows.length} copied.`); }
    catch { toast.show('Not copied: this browser did not allow it. Download the sheet instead.'); }
  }
  const download = () => saveFile(new Blob([offerCsv(rows, withLocality)], { type: 'text/csv;charset=utf-8' }), `seed-i-can-offer-${year}.csv`);
</script>

<svelte:head><title>Seed I can offer · Cultifolio</title></svelte:head>

<PageHead compact title="Seed I can offer" sub="The list a seed exchange asks a donor for, from the plants you recorded setting seed." />

{#if !collection.ready}
  <Opening />
{:else if !years.length}
  <p class="muted" id="offer-none">No plant has a "Set seed" line yet. Record one on a plant's page when it sets seed, and it is listed here for that year.</p>
{:else}
  <div class="offerbar">
    <label class="small">Seed set in <select id="offer-year" bind:value={year}>{#each years as y (y)}<option value={y}>{y}</option>{/each}</select></label>
    <label class="check small"><input type="checkbox" id="offer-locality" bind:checked={withLocality} /> With where each parent was collected</label>
  </div>
  <p class="small muted">Seed set on a plant in cultivation is garden seed; each line says the parent's provenance and field number as your record states them. Made on this device; nothing is sent.</p>
  <ol class="offer" id="offer-list">
    {#each rows as r (r.no)}<li><b>{r.name}</b>{r.fieldNumber ? `, ${r.fieldNumber}` : ''}, {r.origin}{r.locality ? `, collected at ${r.locality}` : ''}, seed of {r.year}, my number <span class="accno">{r.no}</span></li>{/each}
  </ol>
  <p class="row"><button class="btn pri" type="button" id="offer-copy" onclick={copy}>Copy the list</button><button class="btn" type="button" id="offer-csv" onclick={download}>Download as a sheet</button></p>
{/if}

<style>
  .offerbar { display: flex; flex-wrap: wrap; gap: 8px 16px; align-items: center; margin: 0 0 8px; }
  .offer { margin: 8px 0 12px; padding-left: 1.4em; }
  .offer li { margin: 4px 0; }
  .row { display: flex; gap: 8px; flex-wrap: wrap; }
  .accno { font-variant-numeric: tabular-nums lining-nums; }
</style>
