<script lang="ts">
  /**
   * Three more moments to ask for a report (round 162; the look hand-off's 56), beside the loss (round 143): the first
   * flowering recorded, a plant held one year and five, a batch's first germination recorded. One quiet line on the
   * record's page, after the record is saved and never in its way; "Not now" as large as the offer and remembered with
   * the record; none once the record has a report. Worked out on the device from what is already saved: nothing is sent
   * and nothing is counted. Shown only while posting is open. No cheer, no thanks.
   *
   * Round 189 (the review hand-off's 65.24, 65.26): one "Not now" quiets every moment the page offered then (the setting
   * `moment-<id>`, its `quiet` list), so a plant held seven years is not asked for five years and then for one; a moment
   * that arrives later is asked. Which moments a page offers is $lib/growers/moments.
   */
  import { onMount } from 'svelte';
  import { collection } from '$lib/db/collection.svelte';
  import { postingOpen } from './client';
  import { PAGE_IN_DEMO } from '$lib/db/demo';
  import { momentShown, type Moment } from './moments';

  let { id, href, moments }: { id: string; href: string; moments: Moment[] } = $props();
  const reported = $derived(!!collection.settingRecord(`report-${id}`)?.rid);
  const quiet = $derived.by(() => { const q = collection.settingRecord(`moment-${id}`)?.quiet; return Array.isArray(q) ? (q as string[]) : []; });
  const shown = $derived(reported ? null : momentShown(moments, quiet, (k) => collection.settingRecord(`moment-${id}-${k}`)?.declined === true));
  let open = $state(false);
  // Asked only where there is a moment to offer, and quietly: offline, or with no answer, there is no offer.
  // Not in the example collection: its plants are nobody's (round 169).
  onMount(() => { if (moments.length && !PAGE_IN_DEMO) void postingOpen().then((o) => { open = o.open; }, () => { open = false; }); });
  const notNow = () => collection.put('setting', `moment-${id}`, { quiet: [...new Set([...quiet, ...moments.map((x) => x.k)])] });
</script>

{#if open && shown}
  <div class="moment" id="moment-offer" data-moment={shown.k}>
    <p>{shown.text}</p>
    <div class="mbtns"><a class="btn" id="moment-write" {href}>Write it up</a><button class="btn" type="button" id="moment-not-now" onclick={notNow}>Not now</button></div>
  </div>
{/if}

<style>
  .moment { display: grid; gap: 8px; margin: 10px 0; padding: 10px 14px; border-radius: var(--r-card); background: var(--band-warm); }
  .moment p { margin: 0; font-size: var(--fs-md); color: var(--ink); }
  .mbtns { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; max-width: 28rem; }
  .mbtns .btn { justify-content: center; min-height: 44px; }
</style>
