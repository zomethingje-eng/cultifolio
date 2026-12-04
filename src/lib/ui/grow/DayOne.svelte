<script lang="ts">
  /**
   * Day one's short list on Today (round 179; the review hand-off's 74.6): four things a new collection can have at once,
   * each ticked from the record when it is there, and the list gone when all four are: a photograph of each plant, a first
   * measurement, the coldest it gets for each space, a first backup. A list that ends, not a feed; nothing here is due.
   */
  import { collection } from '$lib/db/collection.svelte';
  import { plantHref } from '$lib/db/links';
  import { backupReminder } from '$lib/ui/backup-reminder.svelte';
  import { sync } from '$lib/sync/engine.svelte';

  const growing = $derived(collection.ready ? collection.accessions.filter((a) => a.status === 'growing' && !a.deacc) : []);
  const noPhoto = $derived(growing.filter((a) => !collection.photos(a.id).length));
  const measured = $derived(growing.some((a) => collection.events(a.id).some((e) => e.t === 'measure')));
  const spaces = $derived([...new Set(growing.map((a) => a.locationId).filter((x): x is string => !!x))]);
  const noFloor = $derived(spaces.filter((id) => collection.conditions(id).floorC == null));
  const backedUp = $derived(sync.configured || !!backupReminder.since?.last);
  const items = $derived([
    { id: 'photo', done: !noPhoto.length, text: 'A photograph of each plant', more: noPhoto.length ? `${noPhoto.length} of ${growing.length} without one` : '', href: '/plants?show=nophoto' },
    { id: 'measure', done: measured, text: 'A first measurement', more: '', href: growing[0] ? plantHref(growing[0]) : '/plants' },
    { id: 'floor', done: spaces.length > 0 && !noFloor.length, text: 'The coldest it gets, for each space', more: !spaces.length ? 'no plant is in a space yet' : noFloor.length ? `${noFloor.length} of ${spaces.length} without a floor` : '', href: noFloor[0] ? `/places/${noFloor[0]}?edit=1` : '/places' },
    { id: 'backup', done: backedUp, text: 'A first backup', more: '', href: '/backup' }
  ]);
  const left = $derived(items.filter((i) => !i.done).length);
</script>

{#if growing.length && left && backupReminder.since !== undefined}
  <div class="d1" id="day-one">
    <p class="small"><b>For day one,</b> {left === 1 ? 'one thing' : `${left} things`} left of four; this list ends when they are done.</p>
    <ul>
      {#each items as i (i.id)}
        <li class:done={i.done} data-item={i.id}>{#if i.done}<span aria-hidden="true">✓</span> <span>{i.text}</span><span class="vh"> (done)</span>{:else}<a href={i.href}>{i.text}</a>{#if i.more}<span class="muted"> · {i.more}</span>{/if}{/if}</li>
      {/each}
    </ul>
  </div>
{/if}

<style>
  .d1 { margin: 10px 0 0; }
  ul { list-style: none; margin: 4px 0 0; padding: 0; font-size: var(--fs-sm); }
  li { min-height: var(--tap); display: flex; flex-wrap: wrap; align-items: center; gap: 0 6px; }
  li.done { color: var(--ink3); }
  .small { font-size: var(--fs-sm); margin: 0; }
  .muted { color: var(--ink3); }
  .vh { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
</style>
