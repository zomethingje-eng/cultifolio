<script lang="ts">
  /**
   * A grower's report on one plant (round 142; GROWERS round 38): opened from the plant's menu, the species page's button
   * and, after a loss, the offer of round 143 (`?kind=loss`). The plant by its record id, as its own page's links give it.
   */
  import { page } from '$app/state';
  import PageHead from '$lib/ui/PageHead.svelte';
  import Opening from '$lib/db/Opening.svelte';
  import ReportForm from '$lib/growers/ReportForm.svelte';
  import { collection } from '$lib/db/open';
  import { setCrumb } from '$lib/ui/crumb.svelte';
  import { sheetForName } from '$lib/ui/index.svelte';
  import { accNo, type Accession } from '$lib/db/types';

  const param = $derived(page.params.acc!);
  const a = $derived.by((): Accession | undefined => collection.accession(param) ?? ((collection.withNumber('accession', param) as Accession[]).length === 1 ? (collection.withNumber('accession', param) as Accession[])[0] : undefined));
  // Round 189 (65.16): ?kind=growing opens a dead plant's growing report to change it; a dead plant is otherwise a loss report.
  const loss = $derived(page.url.searchParams.get('kind') === 'loss' || (a?.status === 'dead' && page.url.searchParams.get('kind') !== 'growing'));
  const death = $derived(a ? collection.events(a.id).filter((e) => e.t === 'death').sort((x, y) => (x.d < y.d ? 1 : -1))[0] : undefined);
  let sp = $state<{ key: string; name: string; slug: string; hasClimate: boolean } | null | 'none'>(null);
  $effect(() => {
    const plant = a;
    if (!plant) return;
    void sheetForName(plant.taxonName, plant.taxonKey).then((s) => { sp = s && s !== 'none' ? { key: s.key, name: s.name?.scientific ?? plant.taxonName, slug: s.page ?? s.slug, hasClimate: s.climate?.status === 'ok' } : 'none'; });
  });
  $effect(() => {
    if (!a) return;
    setCrumb([{ label: 'My plants', href: '/plants' }, { label: `${accNo(a)} ${a.taxonName}`, href: `/plants/${encodeURIComponent(a.id)}` }, { label: loss ? 'Loss report' : 'Report' }]);
    return () => setCrumb([]);
  });
</script>

<svelte:head><title>{loss ? 'Write up what happened' : 'Report on this plant'} · Cultifolio</title></svelte:head>
{#if !collection.ready}
  <Opening />
{:else if !a}
  <PageHead title="Report on a plant" />
  <p class="empty">No plant here has this address. <a href="/plants">Your plants</a></p>
{:else}
  <p class="small"><a href="/plants/{encodeURIComponent(a.id)}">‹ {accNo(a)} · <i>{a.taxonName}</i></a></p>
  <PageHead title={loss ? 'Write up what happened?' : 'Report on this plant'} sub={loss ? 'What killed a plant is the hardest knowledge to find. Yours would sit on the species page.' : 'Built from your record; you choose what goes in. Nothing leaves this device until you post it.'} />
  {#if loss && death}<p class="recorded small" id="loss-recorded">Recorded: died {death.d}{death.cause ? `, ${death.cause}` : ''}.</p>{/if}
  {#if sp === null}
    <p class="faint">Finding its species page…</p>
  {:else if sp === 'none'}
    <p class="empty" id="report-no-page">A report goes on a species page, and the reference holds no page for <i>{a.taxonName}</i> under this name or its key. A plant filed under a page's name can be reported on.</p>
  {:else}
    <ReportForm plant={a} species={sp} hasClimate={sp.hasClimate} kind={loss ? 'loss' : 'growing'} lostOn={death?.d ?? a.deaccOn ?? null} lostCause={death?.cause ?? null} lostNote={death?.note ?? a.deaccNote ?? null} back={{ href: `/plants/${encodeURIComponent(a.id)}`, label: 'Back to the plant' }} />
  {/if}
{/if}

<style>
  .recorded { background: var(--sunk); border-radius: var(--r-sm); padding: 10px 12px; }
</style>
