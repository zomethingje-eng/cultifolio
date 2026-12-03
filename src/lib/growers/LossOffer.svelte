<script lang="ts">
  /**
   * After a loss (round 143; GROWERS round 39): the one moment the app can ask. Shown under the record of a plant that
   * died or failed, or a batch that failed or lost plants, after the death is recorded and never in its way: "Write up
   * what happened?", with "Not now" as large as "Write it up", and asked once: either answer is remembered with the
   * record (the setting `report-<id>`), and the offer stays in the plant's menu. Shown only while posting is open.
   */
  import { onMount } from 'svelte';
  import { collection } from '$lib/db/collection.svelte';
  import { postingOpen } from './client';
  import { PAGE_IN_DEMO } from '$lib/db/demo';

  let { id, href, recorded }: { id: string; href: string; recorded: string } = $props();
  const kept = $derived(collection.settingRecord(`report-${id}`));
  const answered = $derived(!!kept?.rid || kept?.declined === true);
  let open = $state(false);
  // Not in the example collection: its plants are nobody's (round 169).
  onMount(() => { if (!PAGE_IN_DEMO) void postingOpen().then((o) => { open = o.open; }); });
  const notNow = () => collection.put('setting', `report-${id}`, { declined: true });
</script>

{#if open && !answered}
  <section class="lossoffer" id="loss-offer" aria-labelledby="loss-offer-h">
    <p class="small recorded">Recorded: {recorded}.</p>
    <span class="pill b">Loss report</span>
    <h2 class="lh" id="loss-offer-h">Write up what happened?</h2>
    <p class="small">What killed a plant is the hardest knowledge to find. Yours would sit on the species page.</p>
    <div class="lbtns"><a class="btn pri" id="loss-write" {href}>Write it up</a><button class="btn" type="button" id="loss-not-now" onclick={notNow}>Not now</button></div>
    <p class="faint small">Asked once. It stays in this {href.startsWith('/propagation') ? "batch's page" : "plant's menu"} if you change your mind.</p>
  </section>
{/if}

<style>
  .lossoffer { border: 1px solid var(--rule); border-left: 4px solid var(--bad); border-radius: var(--r-sm); padding: 12px 14px; margin: 12px 0; display: grid; gap: 6px; background: var(--card); }
  .lossoffer p { margin: 0; }
  .recorded { background: var(--sunk); border-radius: var(--r-sm); padding: 6px 10px; }
  .lh { margin: 2px 0; font-size: var(--fs-md, 1.1rem); }
  .lbtns { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .lbtns .btn { justify-content: center; min-height: 44px; }
</style>
