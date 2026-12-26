<script lang="ts">
  /**
   * A grower's report on a batch (round 142; GROWERS round 38): from the batch's page, or after its losses (round 143).
   */
  import { page } from '$app/state';
  import PageHead from '$lib/ui/PageHead.svelte';
  import Opening from '$lib/db/Opening.svelte';
  import ReportForm from '$lib/growers/ReportForm.svelte';
  import { collection } from '$lib/db/open';
  import { setCrumb } from '$lib/ui/crumb.svelte';
  import { sheetForName } from '$lib/ui/index.svelte';
  import { sowNo } from '$lib/db/types';

  const s = $derived(collection.sowing(page.params.id!));
  // Round 189: ?kind=growing opens a given-up batch's growing report to change it.
  const loss = $derived(page.url.searchParams.get('kind') === 'loss' || (s?.status === 'failed' && page.url.searchParams.get('kind') !== 'growing'));
  const lost = $derived(s ? collection.sowingStats(s.id).lost : 0);
  let sp = $state<{ key: string; name: string; slug: string; hasClimate: boolean } | null | 'none'>(null);
  $effect(() => {
    const b = s;
    if (!b) return;
    void sheetForName(b.taxonName, b.taxonKey).then((x) => { sp = x && x !== 'none' ? { key: x.key, name: x.name?.scientific ?? b.taxonName, slug: x.page ?? x.slug, hasClimate: x.climate?.status === 'ok' } : 'none'; });
  });
  $effect(() => {
    if (!s) return;
    setCrumb([{ label: 'Propagation', href: '/propagation' }, { label: `${sowNo(s)} ${s.taxonName}`, href: `/propagation/${encodeURIComponent(s.id)}` }, { label: loss ? 'Loss report' : 'Report' }]);
    return () => setCrumb([]);
  });
</script>

<svelte:head><title>{loss ? 'Write up what happened' : 'Report on this batch'} · Cultifolio</title></svelte:head>
{#if !collection.ready}
  <Opening />
{:else if !s}
  <PageHead title="Report on a batch" />
  <p class="empty">No batch here has this address. <a href="/propagation">Propagation</a></p>
{:else}
  <p class="small"><a href="/propagation/{encodeURIComponent(s.id)}">‹ {sowNo(s)} · <i>{s.taxonName}</i></a></p>
  <PageHead title={loss ? 'Write up what happened?' : 'Report on this batch'} sub={loss ? 'What killed a plant is the hardest knowledge to find. Yours would sit on the species page.' : 'Built from your record; you choose what goes in. Nothing leaves this device until you post it.'} />
  {#if loss && lost}<p class="recorded small" id="loss-recorded">Recorded: {lost} of {s.count} lost.</p>{/if}
  {#if sp === null}
    <p class="faint">Finding its species page…</p>
  {:else if sp === 'none'}
    <p class="empty">A report goes on a species page, and the reference holds no page for <i>{s.taxonName}</i>.</p>
  {:else}
    <ReportForm batch={s} species={sp} hasClimate={sp.hasClimate} kind={loss ? 'loss' : 'growing'} back={{ href: `/propagation/${encodeURIComponent(s.id)}`, label: 'Back to the batch' }} />
  {/if}
{/if}

<style>
  .recorded { background: var(--sunk); border-radius: var(--r-sm); padding: 10px 12px; }
</style>
