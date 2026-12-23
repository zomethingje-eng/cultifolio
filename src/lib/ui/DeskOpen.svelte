<script lang="ts">
  /**
   * Round 196 (the review hand-off's 72.15, 72.21): whether reporting a problem and posting a report are open, said on
   * /about/corrections and /about/how from the one flag the forms read (`/api/growers/open`, the editor's secret on the
   * Worker), so neither page says "once the desk is open" of a desk that is open (rule 5). Until the answer, and offline,
   * it says it was not read, never open or closed (rule 2).
   */
  import { onMount } from 'svelte';
  let open = $state<boolean | null>(null);
  let asked = $state(false);
  // Asked for once the page runs (round 383): the client brings the growers' key code, which a reader of these pages never uses.
  onMount(() => { void import('$lib/growers/client').then((c) => c.postingOpen()).then((o) => { open = o.words?.startsWith('Posting could not be checked') ? null : o.open; asked = true; }).catch(() => (asked = true)); });
</script>

<span class="deskopen" data-open={open === null ? '' : String(open)}>{#if open === true}The editor's desk is open now: reporting a problem and posting a report are both open.{:else if open === false}The editor's desk is not open now, so reporting a problem and posting a report wait for it.{:else if asked}Whether the editor's desk is open could not be checked just now.{:else}Whether the editor's desk is open is read once this page runs.{/if}</span>
