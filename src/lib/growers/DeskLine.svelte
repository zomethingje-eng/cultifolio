<script lang="ts">
  /**
   * On the one device that holds the editor's passphrase (round 140; GROWERS 35 d): "N waiting at the desk" on Today, or
   * the desk's link in Settings. On any other device it draws nothing and asks nothing.
   */
  import { onMount } from 'svelte';
  import { desk, deskPassphrase } from './client';

  let { link = false }: { link?: boolean } = $props();
  let held = $state(false);
  let waiting = $state<number | null>(null);
  onMount(() => {
    held = !!deskPassphrase();
    if (held && !link) void desk<{ waiting?: unknown[] }>({ op: 'list' }).then((r) => { if (r.status === 200) waiting = r.body.waiting?.length ?? 0; }).catch(() => { /* no connection: the line is left out, and the desk itself says why when opened */ });
  });
</script>

{#if held}
  {#if link}<a class="btn" id="desk-link" href="/desk">The editor's desk</a>
  {:else if waiting}<p class="deskline small" id="desk-waiting"><a href="/desk">{waiting} waiting at the desk</a></p>{/if}
{/if}

<style>
  .deskline { margin: 6px 0 10px; }
</style>
