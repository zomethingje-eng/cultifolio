<script lang="ts">
  /** A guide from memory (round 142; GROWERS round 38; at /guides/write since round 458): the same form, with no log to draw on; nothing is written to any plant. */
  import PageHead from '$lib/ui/PageHead.svelte';
  import ReportForm from '$lib/growers/ReportForm.svelte';
  import { page } from '$app/state';
  let { data } = $props();
</script>

<svelte:head><title>Write a guide, {data.species.name} · Cultifolio</title></svelte:head>
<p class="small"><a href="/species/{data.species.slug}#s-growers">‹ <i>{data.species.name}</i></a></p>
<PageHead title={`Write a guide: ${data.species.name}`} sub="Your experience of growing it, signed and dated, with your tips. For a plant you keep no log of here; the guide says it is from memory." />
<ReportForm species={data.species} noFlowers={data.noFlowers} memDraft={page.url.searchParams.get('draft')} back={{ href: `/species/${data.species.slug}`, label: 'Back to the species page' }} />
