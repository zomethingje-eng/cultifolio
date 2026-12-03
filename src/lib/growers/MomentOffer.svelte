<script lang="ts" module>
  export type Moment = { k: 'flower' | 'year1' | 'year5' | 'germ'; text: string };
</script>

<script lang="ts">
  /**
   * Three more moments to ask for a report (round 162; the look hand-off's 56), beside the loss (round 143): the first
   * flowering recorded, a plant held one year and five, a batch's first germination recorded. One quiet line on the
   * record's page, after the record is saved and never in its way; "Not now" as large as the offer and remembered with
   * the record (the setting `moment-<id>-<moment>`); none once the record has a report. Worked out on the device from what
   * is already saved: nothing is sent and nothing is counted. Shown only while posting is open. No cheer, no thanks.
   */
  import { onMount } from 'svelte';
  import { collection } from '$lib/db/collection.svelte';
  import { postingOpen } from './client';
  import { PAGE_IN_DEMO } from '$lib/db/demo';

  let { id, href, moments }: { id: string; href: string; moments: Moment[] } = $props();
  const reported = $derived(!!collection.settingRecord(`report-${id}`)?.rid);
  const shown = $derived(reported ? null : (moments.find((m) => collection.settingRecord(`moment-${id}-${m.k}`)?.declined !== true) ?? null));
  let open = $state(false);
  // Asked only where there is a moment to offer, and quietly: offline, or with no answer, there is no offer.
  // Not in the example collection: its plants are nobody's (round 169).
  onMount(() => { if (moments.length && !PAGE_IN_DEMO) void postingOpen().then((o) => { open = o.open; }, () => { open = false; }); });
  const notNow = (k: Moment['k']) => collection.put('setting', `moment-${id}-${k}`, { declined: true });
</script>

{#if open && shown}
  <div class="moment" id="moment-offer" data-moment={shown.k}>
    <p>{shown.text}</p>
    <div class="mbtns"><a class="btn" id="moment-write" {href}>Write it up</a><button class="btn" type="button" id="moment-not-now" onclick={() => notNow(shown.k)}>Not now</button></div>
  </div>
{/if}

<style>
  .moment { display: grid; gap: 8px; margin: 10px 0; padding: 10px 14px; border-radius: var(--r-card); background: var(--band-warm); }
  .moment p { margin: 0; font-size: var(--fs-md); color: var(--ink); }
  .mbtns { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; max-width: 28rem; }
  .mbtns .btn { justify-content: center; min-height: 44px; }
</style>
