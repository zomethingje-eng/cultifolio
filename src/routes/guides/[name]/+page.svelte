<script lang="ts">
  /** One guide: a grower's as they posted it, or a longer one the editor added (round 458). */
  import PostedGuide from '$lib/growers/PostedGuide.svelte';
  import EditorsGuide from '$lib/growers/EditorsGuide.svelte';
  let { data } = $props();
</script>

{#if data.posted}<PostedGuide data={data.posted} />{:else if data.file}<EditorsGuide data={data.file} />{/if}
