<script lang="ts">
  /**
   * What a page says when this device's collection does not hold the record an address names (round 177; the review
   * hand-off's 70.3, 70.13 and 70.14): "not here", never whose label it is and never that it does not exist. A grower's
   * second phone, a partner's phone, or the iPhone's other collection meets this page with their own label; on an iPhone
   * or iPad, Safari and the Home Screen app keep separate collections (the owner's device test of 23 November 2026), and a
   * label scanned with the Camera opens Safari. The way on: join the sync, or restore a backup.
   */
  import { iosInBrowser } from './ios';
  import { standalone } from '$lib/ui/install.svelte';
  let { what = 'plant', id = 'not-here' }: { what?: string; id?: string } = $props();
  let ios = $state(false);
  $effect(() => { ios = iosInBrowser() || (standalone() && /iphone|ipad|ipod/i.test(navigator.userAgent)); });
</script>

<p class="small" {id}>{#if ios}Safari and the Home Screen app keep separate collections on an iPhone or iPad. If this is your {what}, it may be in the other one: <a href="/sync">join your sync</a> or <a href="/backup">restore a backup</a> here.{:else}If this {what} is yours and on another device or browser, <a href="/sync">join its sync</a> or <a href="/backup">restore a backup</a> here.{/if} <a href="/plants">My plants</a></p>
