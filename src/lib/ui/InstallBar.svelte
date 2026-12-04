<script lang="ts">
  /**
   * "Add to your home screen", once, on the second day the app is opened, never inside an installed app. A visit is a
   * day, not a page load, so two loads in one sitting do not make a "second visit". Chrome and Edge hand us
   * their own prompt (beforeinstallprompt), and the app they install shares the browser's storage. Not on an iPhone or iPad
   * since round 116 (MYPLANTS 26, docs/PLAN-IPHONE.md): there the Home Screen app keeps a collection of its own and a
   * scanned label opens Safari, so the Home Screen is offered only in the "keep your plants" sheet, with that said.
   * Dismissed is remembered for thirty days in this browser. Nothing here is sent anywhere.
   */
  import { onMount } from 'svelte';
  import { localDate } from '$core/dates';
  import { isIos } from './grow/ios';
  // The browser's prompt is kept from the first load by the install store (round 177; 70.7), which this import sets up on
  // every page; the bar still asks only from the second day, and the buttons elsewhere use the same prompt.
  import { install, promptInstall } from './install.svelte';
  let due = $state(false);
  const show = $derived(due && install.available);
  const deferred = $derived(install.available);
  let ios = $state(false);
  const VISITS = 'cultifolio.visits', LAST = 'cultifolio.lastVisit', SNOOZE = 'cultifolio.installSnoozedUntil';
  onMount(() => {
    const standalone = matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (standalone) return;
    let visits = 0, snoozed = 0;
    try {
      const today = localDate();
      visits = Number(localStorage.getItem(VISITS)) || 0;
      if (localStorage.getItem(LAST) !== today) {
        visits += 1;
        localStorage.setItem(VISITS, String(visits));
        localStorage.setItem(LAST, today);
      }
      snoozed = Number(localStorage.getItem(SNOOZE)) || 0;
    } catch {
      return; // no storage: no way to keep the promise of asking once, so do not ask
    }
    if (visits < 2 || Date.now() < snoozed) return;
    ios = isIos() && !/crios|fxios|edgios/i.test(navigator.userAgent); // by features, an iPad asking for the desktop site included (round sixty)
    if (ios) return; // round 116: not on an iPhone or iPad
    due = true;
  });
  function snooze() {
    due = false;
    try {
      localStorage.setItem(SNOOZE, String(Date.now() + 30 * 86_400_000));
    } catch {
      /* fine */
    }
  }
  async function installNow() {
    const outcome = await promptInstall();
    if (outcome === 'accepted') due = false;
    else if (outcome) snooze();
  }
</script>

{#if show}
  <div class="install" role="region" aria-label="Add to your home screen">
    <img src="/icon-192.png" alt="" width="36" height="36" />
    <div class="tx">
      <b>Cultifolio on your home screen.</b>
      {#if deferred}<span>Opens like an app, works on the bench without a signal.</span>{:else if ios}<span>In Safari: tap <span class="k" aria-label="share">⎋</span> Share, then <b>Add to Home Screen</b>.</span>{:else}<span>Your browser's menu has "Install app" or "Add to home screen".</span>{/if}
    </div>
    {#if deferred}<button class="btn pri" type="button" onclick={installNow}>Install</button>{/if}
    <button class="btn" type="button" onclick={snooze}>Not now</button>
  </div>
{/if}

<style>
  /* Between two thin rules, flush with the page: no card (round eighty-seven's look; the review of stage 2's pages, 8). */
  .install { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin: 14px 0 0; padding: 10px 0; background: none; border: 0; border-top: 1px solid var(--rule); border-bottom: 1px solid var(--rule); border-radius: 0; box-shadow: none; font-size: var(--fs-md); }
  .install img { border-radius: var(--r); flex: none; }
  .tx { flex: 1 1 240px; min-width: 0; line-height: 1.45; }
  .tx b { display: block; }
  .tx span { color: var(--ink2); }
  .k { font-family: system-ui, sans-serif; }
</style>
