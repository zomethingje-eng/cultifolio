<script lang="ts">
  /**
   * A search's results (round 184, the review hand-off's 68.4, 68.31, 68.35 and 68.37): the browse views the words name
   * and the species that answer, thirty at a time, each row with the figures the box's rows give. Rendered on the server,
   * so it is whole without scripts; noindex, since a results page is not a page of the reference.
   */
  import SiteSearch from '$lib/browse/SiteSearch.svelte';
  import { rowFigures } from '$lib/browse/row-words';
  import { listReadLine, LIST_SOURCES } from '$lib/ui/ref/source-line';
  import { spanOf } from '$dossier/read-day';
  import { searchedSentence, narrowSentence, limitSentence } from '$lib/ui/ref/searched';
  import { units } from '$lib/ui/units.svelte';
  import { addLeavesExample } from '$lib/ui/grow/example.svelte';
  let { data } = $props();
  const fmt = (n: number) => n.toLocaleString('en-GB');
  const a = $derived(data.answer);
  const hits = $derived(a?.hits ?? []);
  const total = $derived(a?.total ?? (a ? data.at + hits.length : 0));
  const title = $derived(!data.q ? 'Search · Cultifolio' : a ? `${data.q}: ${hits.length ? `${fmt(total)} species` : 'no species'} · Cultifolio` : `${data.q} · Search · Cultifolio`);
  const said = $derived(a ? (a.narrow ? narrowSentence(data.q) : searchedSentence(data.q, a as never, hits as never)) : null);
  const more = $derived(!!a && !a.narrow && data.at + hits.length < Math.min(total, a.kept ?? total));
  // Round 311 (the owner's D52): the rows' habitat figures, their sources and the span of days the rows shown were read
  // (each row's `rd`, from its card or index entry); no line where no row shown has a habitat climate.
  const readLine = $derived(listReadLine(LIST_SOURCES, spanOf(hits as Array<{ climate?: string; rd?: unknown }>)));
  const addHref = $derived(`/plants/new?species=${encodeURIComponent(data.q)}`);
  /** What the search reads, said once (68.35): a name in another language is not one of them. */
  const READS = 'Botanical names and English names are searched.';
</script>

<svelte:head>
  <title>{title}</title>
  <!-- Round 254: nofollow too, as the filtered views say (round 169): each results page links to the next, and a crawler that reads the page and not robots.txt walked every query to its end. The species it lists are each in the sitemap. -->
  <meta name="robots" content="noindex, nofollow" />
</svelte:head>

<div class="search-page">
  <h1 class="h1">{data.q ? `Search: “${data.q}”` : 'Search the reference'}</h1>
  <div class="box frontsearch"><SiteSearch id="search-again" size="large" value={data.q} label="Search again" /></div>
  <p class="reads" id="search-reads">{READS}</p>

  {#if data.state === 'own'}
    <p class="note" id="search-own">“{data.q}” is shaped like one of your plant numbers, which stay on this device and are never searched here. <a href="/plants?q={encodeURIComponent(data.q)}">Look in your plants</a>.</p>
  {:else if data.state === 'limited'}
    <p class="note" role="status">{limitSentence(data.wait)}</p>
  {:else if data.state === 'unreached'}
    <p class="note" role="status">The reference could not be reached, so no species are listed. Not a statement that nothing matches. <a href="/search?q={encodeURIComponent(data.q)}">Try again</a> in a moment.</p>
  {/if}

  {#if data.browse.length}
    <section aria-labelledby="search-browse-h">
      <h2 class="sec" id="search-browse-h">Browse</h2>
      <ul class="rows">{#each data.browse as r (r.href)}<li><a href={r.href}>{#if r.sci && r.label.includes(r.sci)}{r.label.slice(0, r.label.indexOf(r.sci))}<i>{r.sci}</i>{r.label.slice(r.label.indexOf(r.sci) + r.sci.length)}{:else}{r.label}{/if}</a>{#if r.sub}<span class="sub">{r.sub}</span>{/if}</li>{/each}</ul>
    </section>
  {/if}

  {#if a}
    <section aria-labelledby="search-species-h">
      <h2 class="sec" id="search-species-h">Species</h2>
      {#if said}<p class="note" id="search-said">{said}</p>{/if}
      {#if hits.length}
        <p class="count" role="status">{data.at ? `${fmt(data.at + 1)} to ${fmt(data.at + hits.length)} of ` : hits.length < total ? `${fmt(hits.length)} of ` : ''}{fmt(total)} species</p>
        <ul class="rows" id="search-hits">
          {#each hits as h (h.slug)}
            <li><a href="/species/{h.slug}"><i>{h.name}</i></a><span class="sub">{[h.common, rowFigures(h as never, units.current) || h.family].filter(Boolean).join(' · ')}</span></li>
          {/each}
        </ul>
        {#if readLine}<p class="note small" id="read-line">{readLine}</p>{/if}
        {#if more}<p class="more"><a href="/search?q={encodeURIComponent(data.q)}&at={data.at + data.page}">The next {fmt(Math.min(data.page, total - data.at - hits.length))}</a></p>{/if}
      {:else if a.held}
        <p class="note" id="search-held">No name in the reference is spelt “{data.q}”. It has {fmt(a.held.n)} species of <i>{a.held.genus}</i>: <a href="/genus/{a.held.slug}">{a.held.n === 1 ? 'that one' : 'all of them'}</a>. The reference lists species (<a href="/about/how#list">which ones</a>), so a cultivar or a trade name has no page of its own. You can still <a href={addHref} onclick={(e) => addLeavesExample(e, addHref)}>add it as a plant</a>. Its record works without a species page.</p>
      {:else if !a.narrow}
        <p class="note" id="search-none">No name in the reference matches “{data.q}”. {READS} It has a fixed list of species (<a href="/about/how#list">which ones</a>), so a plant you grow may not be on it. You can still <a href={addHref} onclick={(e) => addLeavesExample(e, addHref)}>add it as a plant</a>. Its record works without a species page.</p>
      {/if}
    </section>
  {/if}
</div>

<style>
  .search-page { max-width: 760px; }
  .h1 { margin: 12px 0 10px; font-size: 2rem; font-weight: 400; line-height: 1.15; overflow-wrap: anywhere; }
  .box { display: flex; }
  .reads { margin: 6px 0 0; font-size: var(--fs-sm); color: var(--mut, var(--ink3)); }
  .sec { margin: 22px 0 6px; }
  .note { margin: 8px 0; color: var(--ink2); }
  .count { margin: 4px 0; font-size: var(--fs-sm); color: var(--mut, var(--ink3)); }
  .rows { list-style: none; margin: 0; padding: 0; }
  .rows li { display: grid; padding: 8px 0; border-top: 1px solid var(--rule2, var(--rule)); }
  .rows li > a { display: inline-flex; align-items: center; min-height: 28px; }
  .rows i { font-family: var(--serif); }
  .sub { font-size: var(--fs-sm); color: var(--mut, var(--ink3)); overflow-wrap: anywhere; }
  .more { margin: 12px 0; }
  @media (max-width: 899px) { .rows li > a, .more a { min-height: 44px; } .h1 { font-size: 1.6rem; } }
</style>
