<script lang="ts">
  /** A grower's report from memory (round 142; GROWERS round 38): the same form, the chips picked by hand; nothing is written to any plant. */
  import PageHead from '$lib/ui/PageHead.svelte';
  import ReportForm from '$lib/growers/ReportForm.svelte';
  import { page } from '$app/state';
  let { data } = $props();
</script>

<svelte:head><title>A report on {data.species.name}, from memory · Cultifolio</title></svelte:head>
<p class="small"><a href="/species/{data.species.slug}#s-growers">‹ <i>{data.species.name}</i></a></p>
<PageHead title={`A report on ${data.species.name}, from memory`} sub="For a plant you grow, or grew, and have no record of here. It says on its face that it is from memory." />
<ReportForm species={data.species} hasClimate={data.hasClimate} noFlowers={data.noFlowers} memDraft={page.url.searchParams.get('draft')} back={{ href: `/species/${data.species.slug}`, label: 'Back to the species page' }} />
