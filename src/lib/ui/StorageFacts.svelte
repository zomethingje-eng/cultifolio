<script lang="ts">
  /**
   * Two facts the browser gives about this site's storage, read when the page opens (round 177; the review hand-off's
   * 70.11): how much it uses of what the browser allows (`navigator.storage.estimate()`, said as the browser's estimate,
   * with the time it was read), and whether the browser has promised to keep it (`persisted()`). A browser that reports
   * neither is said so, never as zero or as no. The second line also answers the owner's iPhone test (docs/PLAN-IPHONE.md,
   * question 4), in Safari and in the Home Screen app.
   */
  import { onMount } from 'svelte';
  let est = $state<{ usage: number; quota: number } | null | 'none'>(null);
  let promised = $state<boolean | null | 'none'>(null);
  let at = $state('');
  const size = (n: number) => (n >= 1024 ** 3 ? `${(n / 1024 ** 3).toFixed(1)} GB` : n >= 1024 ** 2 ? `${Math.round(n / 1024 ** 2)} MB` : `${Math.max(1, Math.round(n / 1024))} kB`);
  onMount(async () => {
    const st = navigator.storage;
    at = new Date().toTimeString().slice(0, 5);
    try { const e = st?.estimate ? await st.estimate() : null; est = e && typeof e.usage === 'number' && typeof e.quota === 'number' ? { usage: e.usage, quota: e.quota } : 'none'; } catch { est = 'none'; }
    try { promised = st?.persisted ? !!(await st.persisted()) : 'none'; } catch { promised = 'none'; }
  });
</script>

<!-- Round 279: each line holds the room of its longest answer from the first paint (an unseen copy in the same grid cell),
     so the browser's answers arriving move nothing under them. The second line was empty until persisted() answered,
     and its arrival moved /backup's "Choose a file" 24 px in Firefox (r220 on GitHub, round 279's first gate). -->
<p class="small" id="storage-facts">
  <span class="fact"><span class="hold" aria-hidden="true">This site is using about 1023 MB of about 9999.9 GB this browser allows (the browser's estimate, read at 00:00).</span><span class="now" id="storage-use">{#if est === null}Reading this browser's storage figures…{:else if est === 'none'}This browser does not report how much storage this site uses.{:else}This site is using about {size(est.usage)} of about {size(est.quota)} this browser allows (the browser's estimate, read at {at}).{/if}</span></span>
  <span class="fact"><span class="hold" aria-hidden="true">Whether this browser has promised to keep your plants: not reported by this browser.</span><span class="now" id="storage-kept">{#if promised === null}Reading whether this browser has promised to keep your plants…{:else if promised === 'none'}Whether this browser has promised to keep your plants: not reported by this browser.{:else}This browser has promised to keep your plants: {promised ? 'yes' : 'no'}.{/if}</span></span>
</p>

<style>
  .fact { display: grid; }
  .fact > span { grid-area: 1 / 1; }
  .hold { visibility: hidden; }
</style>
