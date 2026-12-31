<script lang="ts">
  /**
   * After a loss (round 143; GROWERS round 39): the one moment the app can ask. Shown under the record of a plant that
   * died or failed, or a batch that failed or lost plants, after the death is recorded and never in its way: "Write up
   * what happened?", with "Not now" as large as "Write it up", and asked once: either answer is remembered with the
   * record (the setting `report-<id>`), and the offer stays in the plant's menu. Shown only while posting is open.
   *
   * Round 189 (the review hand-off's 65.5, 65.7, 65.16, 65.23): on a plant's page it sits under the "No longer held"
   * notice at the top, and just after a death is recorded (`focus`) it is brought into view and its heading takes focus;
   * a plant whose report says it was growing is offered the loss report too, in its own words, the growing report kept
   * as written; the pill is as wide as its words.
   */
  import { onMount, tick } from 'svelte';
  import { collection } from '$lib/db/open';
  import { postingOpen } from './client';
  import { PAGE_IN_DEMO } from '$lib/db/demo';
  import { lossAnswered } from './moments';

  let { id, href, recorded, focus = false }: { id: string; href: string; recorded: string; focus?: boolean } = $props();
  const kept = $derived(collection.settingRecord(`report-${id}`));
  const answered = $derived(lossAnswered(kept));
  const hadGrowing = $derived(typeof kept?.rid === 'string' && kept?.reportKind === 'growing');
  let open = $state(false);
  let focused = false;
  // Not in the example collection: its plants are nobody's (round 169).
  onMount(() => { if (!PAGE_IN_DEMO) void postingOpen().then((o) => { open = o.open; }); });
  $effect(() => {
    if (!focus || !open || answered || focused) return;
    focused = true;
    void tick().then(() => {
      const h = document.getElementById('loss-offer-h');
      h?.closest('section')?.scrollIntoView({ block: 'center' });
      h?.focus({ preventScroll: true });
    });
  });
  const notNow = () => collection.put('setting', `report-${id}`, { declined: true });
</script>

{#if open && !answered}
  <section class="lossoffer" id="loss-offer" aria-labelledby="loss-offer-h">
    <p class="small recorded">Recorded: {recorded}.</p>
    <span class="pill b">A guide</span>
    <h2 class="lh" id="loss-offer-h" tabindex="-1">{hadGrowing ? 'Your guide says it was growing. Write up what happened?' : 'Write up what happened?'}</h2>
    <p class="small">{hadGrowing ? 'The guide you posted stays as written; this one goes beside it, on the species page.' : 'What killed a plant is hard to find written down. Your guide would stand on the species page with the others.'}</p>
    <div class="lbtns"><a class="btn pri" id="loss-write" {href}>Write it up</a><button class="btn" type="button" id="loss-not-now" onclick={notNow}>Not now</button></div>
    <p class="faint small">Asked once. It stays in this {href.startsWith('/propagation') ? "batch's page" : "plant's menu"} if you change your mind.</p>
  </section>
{/if}

<style>
  .lossoffer { border: 1px solid var(--rule); border-left: 4px solid var(--bad); border-radius: var(--r-sm); padding: 12px 14px; margin: 12px 0; display: grid; gap: 6px; background: var(--card); }
  .lossoffer p { margin: 0; }
  .recorded { background: var(--sunk); border-radius: var(--r-sm); padding: 6px 10px; }
  .lossoffer .pill { justify-self: start; }
  .lh { margin: 2px 0; font-size: var(--fs-md, 1.1rem); }
  .lh:focus { outline: none; }
  .lh:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  .lbtns { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .lbtns .btn { justify-content: center; min-height: 44px; }
</style>
