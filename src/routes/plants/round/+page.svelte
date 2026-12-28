<script lang="ts">
  /**
   * Round 211 (the review hand-off's 85.5): the photo round. A space's growing plants one after the other, in number
   * order, the number and name large: Photograph (saved to that plant at once, and the plant counted as seen, as the
   * space's Audit counts it), Not here (an audit line "not seen", as the Audit writes it), or Skip (nothing written). By
   * default only the plants with no photograph in twelve months, the set My plants' chip lists. Each answer is saved as
   * it is given, so a round left half way keeps what it did.
   *
   * The photograph is resized on this device and stored with the collection, as every photograph is; nothing is sent.
   */
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import PageHead from '$lib/ui/PageHead.svelte';
  import Opening from '$lib/db/Opening.svelte';
  import PlantName from '$lib/ui/PlantName.svelte';
  import { collection } from '$lib/db/open';
  import { storageErrorText } from '$lib/db/vault';
  import { processImage, today } from '$lib/photo/process';
  import { setCrumb } from '$lib/ui/crumb.svelte';
  import { photoDue, photoDueDays, heldShort } from '$lib/ui/photo-due';
  import { accNo } from '$lib/db/types';
  onMount(() => { void collection.load(); });
  const space = $derived(page.url.searchParams.get('space') ?? '');
  const spaceName = $derived(space && collection.ready && collection.location(space) ? collection.locationName(space) : '');
  $effect(() => { setCrumb([{ label: 'My plants', href: '/plants' }, ...(spaceName ? [{ label: spaceName, href: `/places/${encodeURIComponent(space)}` }] : []), { label: 'Photo round' }]); return () => setCrumb([]); });
  const growing = $derived(spaceName ? collection.plantsAt(space, true).filter((a) => a.status === 'growing').sort((a, b) => accNo(a).localeCompare(accNo(b), undefined, { numeric: true })) : []);
  const days = photoDueDays();
  const dueIds = $derived(growing.filter((a) => photoDue(a, collection, days)).map((a) => a.id));
  /** Plants the rule leaves out for being new here: the count beside them said nothing of it (round 436). */
  const shortN = $derived(growing.filter((a) => heldShort(a, collection, days)).length);
  let which = $state<'due' | 'all' | null>(null);
  /** The round's plants, fixed when it starts, so a photograph taken does not move the next plant out from under the finger. */
  let queue = $state<string[] | null>(null);
  let at = $state(0);
  let done = $state({ photographed: 0, notHere: 0, skipped: 0 });
  let busy = $state(false);
  let msg = $state('');
  function start(w: 'due' | 'all') { which = w; queue = w === 'due' ? [...dueIds] : growing.map((a) => a.id); at = 0; done = { photographed: 0, notHere: 0, skipped: 0 }; msg = ''; }
  const current = $derived(queue && at < queue.length ? collection.accession(queue[at]) ?? null : null);
  const next = () => { at += 1; msg = ''; };
  async function take(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file || !current || busy) return;
    busy = true;
    try {
      const r = await processImage(file);
      await collection.addPhoto({ acc: current.id, sowing: null, d: r.taken ?? today(), dFrom: r.taken ? 'exif' : 'added', caption: null, w: r.w, h: r.h, bytes: r.bytes, sha: r.sha, blob: r.blob, thumb: r.thumb });
      await collection.addEvent({ acc: current.id, d: today(), t: 'audit', note: null });
      done.photographed += 1;
      next();
    } catch (err) {
      msg = (await storageErrorText(err)) ?? (err instanceof Error && err.message ? err.message : 'That file could not be read as a photograph.');
    } finally { busy = false; }
  }
  async function notHere() {
    if (!current || busy) return;
    busy = true;
    try { await collection.addEvent({ acc: current.id, d: today(), t: 'audit', note: 'not seen' }); done.notHere += 1; next(); }
    finally { busy = false; }
  }
  function skip() { if (!current || busy) return; done.skipped += 1; next(); }
</script>

<svelte:head><title>Photo round · Cultifolio</title></svelte:head>

<PageHead compact title="Photo round" sub={spaceName ? `${spaceName}: a photograph of each plant in turn` : 'A photograph of each plant in a space, in turn'} />

{#if !collection.ready}
  <Opening />
{:else if !spaceName}
  <p class="muted" id="round-nospace">Start a photo round from a space's page, under its plants.</p>
{:else if !queue}
  <div id="round-start">
    <p>{growing.length} growing {growing.length === 1 ? 'plant' : 'plants'} here, {dueIds.length} with no photograph in the last twelve months.{#if shortN}{' '}<span id="round-short">{shortN === 1 ? '1 plant held under six months is' : `${shortN} plants held under six months are`} left out of that count.</span>{/if}</p>
    <p class="row">
      {#if dueIds.length}<button class="btn pri" type="button" id="round-due" onclick={() => start('due')}>The {dueIds.length} with no recent photograph</button>{/if}
      <button class="btn" class:pri={!dueIds.length} type="button" id="round-all" onclick={() => start('all')}>All {growing.length}</button>
    </p>
    <p class="small muted">Photograph saves the picture to that plant and counts it as seen, as the space's Stock check does; Not here records it as not seen; Skip writes nothing. Each is saved as you go.</p>
  </div>
{:else if current}
  <section class="card" id="round-card" aria-live="polite">
    <p class="small muted">{at + 1} of {queue.length}{which === 'due' ? ', no photograph in twelve months' : ''}</p>
    <p class="big"><span class="accno">{accNo(current)}</span></p>
    <p class="name"><PlantName plant={current} /></p>
    {#if current.locationId && current.locationId !== space}<p class="small muted">{collection.locationName(current.locationId)}</p>{/if}
    <p class="row">
      <label class="btn pri" aria-disabled={busy}>Photograph<input id="round-photo" type="file" accept="image/*" capture="environment" onchange={take} disabled={busy} /></label>
      <button class="btn" type="button" id="round-skip" onclick={skip} aria-disabled={busy}>Skip</button>
      <button class="btn" type="button" id="round-nothere" onclick={notHere} aria-disabled={busy}>Not here</button>
    </p>
    {#if busy}<p class="small muted">Saving…</p>{/if}
    {#if msg}<p class="small bad" role="alert" id="round-bad">{msg}</p>{/if}
  </section>
{:else}
  <section id="round-done">
    <p><b>Round done.</b> {done.photographed} photographed, {done.notHere} not here, {done.skipped} skipped.</p>
    <p class="row"><a class="btn" href="/places/{encodeURIComponent(space)}">Back to {spaceName}</a>{#if done.photographed}<a class="btn" href="/plants?show=nophoto">No photo in 12 months</a>{/if}</p>
  </section>
{/if}
{#if queue && current && done.photographed + done.notHere + done.skipped}<p class="small muted" id="round-so-far">So far: {done.photographed} photographed, {done.notHere} not here, {done.skipped} skipped.</p>{/if}

<style>
  .card { padding: 16px; }
  .big { font-size: 2.4rem; margin: 4px 0; font-weight: 600; }
  .name { font-size: 1.3rem; margin: 0 0 12px; }
  .row { display: flex; flex-wrap: wrap; gap: 8px; }
  .btn input[type='file'] { position: absolute; inline-size: 1px; block-size: 1px; opacity: 0; }
  .btn { position: relative; }
  .accno { font-variant-numeric: tabular-nums lining-nums; }
</style>
