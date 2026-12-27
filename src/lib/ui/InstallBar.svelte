<script lang="ts">
  /**
   * "Add to your home screen", once, on the second day the app is opened, never inside an installed app. A visit is a
   * day, not a page load, so two loads in one sitting do not make a "second visit". Chrome and Edge hand us
   * their own prompt (beforeinstallprompt), and the app they install shares the browser's storage. Not on an iPhone or iPad
   * since round 116 (MYPLANTS 26, docs/PLAN-IPHONE.md): there the Home Screen app keeps a collection of its own and a
   * scanned label opens Safari, so the Home Screen is offered only in the "keep your plants" sheet, with that said.
   * Dismissed is remembered for thirty days in this browser. Nothing here is sent anywhere.
   *
   * This decides when; the box itself (`InstallBox`) is asked for on the day it is drawn (round 426), as most pages draw none.
   */
  import { onMount } from 'svelte';
  import { localDate } from '$core/dates';
  import { isIos } from './grow/ios';
  // The browser's prompt is kept from the first load by the install store (round 177; 70.7), which this import sets up on
  // every page; the bar still asks only from the second day, and the buttons elsewhere use the same prompt.
  import { install, promptInstall } from './install.svelte';
  const show = $derived(install.due && install.available);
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
    if (isIos() && !/crios|fxios|edgios/i.test(navigator.userAgent)) return; // by features, an iPad asking for the desktop site included (round sixty); not on an iPhone or iPad (round 116)
    install.due = true;
  });
  function snooze() {
    install.due = false;
    try {
      localStorage.setItem(SNOOZE, String(Date.now() + 30 * 86_400_000));
    } catch {
      /* fine */
    }
  }
  async function installNow() {
    const outcome = await promptInstall();
    if (outcome === 'accepted') install.due = false;
    else if (outcome) snooze();
  }
</script>

{#if show}{#await import('./InstallBox.svelte') then { default: Box }}<Box install={installNow} {snooze} />{:catch}{/await}{/if}
