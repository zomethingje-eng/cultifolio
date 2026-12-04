<script lang="ts">
  import PageHead from '$lib/ui/PageHead.svelte';
  import { onMount } from 'svelte';
  import { goto, preloadCode } from '$app/navigation';
  import { version } from '$app/environment';
  import { keptData, mayTryKept } from '$lib/ui/offline-kept';
  /**
   * This page answers, offline, a page the worker holds no copy of as a page. A species page read by a link inside the app
   * is kept as its data (`__data.json`) and its scripts, not as a page, so a reload, a Back after the installed app was
   * closed, or Safari reopening its tabs, which all open by address, came here although the page was on the device
   * (round eighty-one; the phone review's 3). When this device holds that data, the app opens the page from it, once:
   * a second arrival here for the same address within a minute (its scripts not kept, say) stays here, and says so.
   */
  let opening = $state(false);
  /** The address asked for, loaded again (round 184, the review hand-off's 68.29): "Try again", and once when the connection returns. */
  const again = () => location.replace(location.pathname + location.search + location.hash);
  onMount(() => {
    const path = location.pathname;
    const back = () => { if (path !== '/offline') again(); };
    addEventListener('online', back, { once: true });
    if (path === '/offline') return () => removeEventListener('online', back);
    void (async () => {
      if (!(await keptData(path, version)) || !mayTryKept(path)) return;
      // Its scripts first: a page whose scripts this device does not hold would end on the framework's error page, not here.
      try {
        await preloadCode(path);
      } catch {
        return;
      }
      opening = true;
      try {
        await goto(location.pathname + location.search + location.hash, { replaceState: true });
      } catch {
        opening = false;
      }
    })();
    return () => removeEventListener('online', back);
  });
</script>

<svelte:head><title>Offline · Cultifolio</title></svelte:head>

<!-- Said once: the species pages' line was here twice (round sixty-one; visitor 17). Only pages opened are kept, grown or
     not (round sixty-two; visitor-words 17); an update reads the last fifty opened again, in its own format (round
     eighty-five; review-c C6), where before it started the copies afresh. -->
<PageHead title="No connection" sub="Your collection is on this device and works without one." />
<div class="cult"><div class="body"><p>You are offline. Your plants, spaces, propagation, labels and backups all work without a connection. <a href="/plants">Go to your plants.</a></p><p><button class="btn" type="button" id="offline-retry" onclick={again}>Try again</button> <span class="small muted">This page opens by itself when the connection returns.</span></p><p class="small muted" id="offline-kept">{opening ? 'This page is kept on this device; opening it…' : 'A species page you have opened on this device is kept here; when the app updates itself, the last fifty you opened are read again, so they stay; one you have not opened needs the network once.'}</p></div></div>
