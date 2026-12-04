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

<p class="small" id="storage-facts">
  {#if est === null}Reading this browser's storage figures…{:else if est === 'none'}This browser does not report how much storage this site uses.{:else}This site is using about {size(est.usage)} of about {size(est.quota)} this browser allows (the browser's estimate, read at {at}).{/if}
  <br />{#if promised === null}{:else if promised === 'none'}Whether this browser has promised to keep your plants: not reported by this browser.{:else}This browser has promised to keep your plants: {promised ? 'yes' : 'no'}.{/if}
</p>
