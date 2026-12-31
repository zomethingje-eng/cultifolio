<script lang="ts">
  /** The tray: what is picked for comparison, and the way to the page. Shown on every page while anything is picked. */
  import { compare } from '$lib/ui/compare.svelte';
  import { page } from '$app/state';
  import { onMount } from 'svelte';
  let { preload = 'hover' }: { preload?: 'off' | 'hover' } = $props();
  onMount(() => compare.load());
  const onComparePage = $derived(page.url.pathname === '/compare');
</script>

{#if compare.picks.length && !onComparePage}{#await import('./CompareTray.svelte') then { default: Tray }}<Tray {preload} />{:catch}{/await}{/if}
