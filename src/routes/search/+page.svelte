<script lang="ts">
  /**
   * A search's results (round 184, the review hand-off's 68.4, 68.31, 68.35 and 68.37): the browse views the words name
   * and the species that answer, thirty at a time, each row with the figures the box's rows give. Rendered on the server,
   * so it is whole without scripts; noindex, since a results page is not a page of the reference.
   */
  import SiteSearch from '$lib/browse/SiteSearch.svelte';
  import { rowFigures, nativeTo } from '$lib/browse/row-words';
  import { placeSentence, noPlaceWords, unreadWords } from '$lib/browse/place-sentence';
  import { NEAREST, NONE_NEAR } from '$lib/browse/nearest-words';
  import { listReadLine, LIST_SOURCES } from '$lib/ui/ref/source-line';
  import { spanOf } from '$dossier/read-day';
  import { slugify } from '$core/names';
  import { searchedSentence, narrowSentence, limitSentence, foundBy, olderNameOf, mergedOf, olderGenusOf, olderGenusLead } from '$lib/ui/ref/searched';
  import { everydayName } from '$core/search';
  import { everydayHeading, everydayLeads, everydayWords, everydayCount, everydayCountOf, onlyThatGenus, placeTyped, genusFirst, picturedFirst, speciesFirst, searchedWords, GENUS_OF_NAME } from '$lib/browse/everyday';
  import { units } from '$lib/ui/units.svelte';
  import { addLeavesExample } from '$lib/ui/grow/example.svelte';
  let { data } = $props();
  const fmt = (n: number) => n.toLocaleString('en-GB');
  const a = $derived(data.answer);
  const hits = $derived(data.at ? (a?.hits ?? []) : picturedFirst(data.browse, (a?.hits ?? []) as Array<NonNullable<typeof a>['hits'][number]>));
  const total = $derived(a?.total ?? (a ? data.at + hits.length : 0));
  /** A sentence that names a place (round 366): its places alone, and no species section, since no species answers it. */
  const sentence = $derived.by(() => { const s = placeSentence(data.q); return s && (s.strong || data.browse.some((r) => r.place)) ? s : null; });
  /** The houseplants' list answers, and no species has the words in a name (round 443): the list alone, with no line that nothing matches. */
  const listed = $derived(!hits.length && data.browse.some((r) => r.href === '/houseplants'));
  const title = $derived(sentence || listed ? `${data.q} · Search · Cultifolio` : !data.q ? 'Search · Cultifolio' : a ? `${data.q}: ${hits.length ? `${fmt(total)} species` : 'no species'} · Cultifolio` : `${data.q} · Search · Cultifolio`);
  const said = $derived(a ? (a.narrow ? narrowSentence(data.q) : searchedSentence(data.q, a as never, hits as never)) : null);
  const more = $derived(!!a && !a.narrow && data.at + hits.length < Math.min(total, a.kept ?? total));
  /** The heading over the first species where an everyday name typed whole put it there (round 355); on the first page alone. */
  const everyday = $derived(data.at ? null : everydayHeading(data.q, a, hits));
  const as = $derived(everydayWords(data.q, a, hits) ?? data.q);
  /** Round 412: under it one species, or all that hold the name equally. */
  const leads = $derived(everyday ? everydayLeads(data.q, a, hits) : []);
  const lead = $derived(leads[0] ?? null);
  const rest = $derived(hits.filter((h) => !leads.includes(h)));
  /** The words are an older name of two species here or more, and no species' own (as the box reads it): each row says where it grows wild. */
  const bare = (x: string) => x.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const sharing = $derived.by(() => { const t = bare(data.q), hs = hits.filter((h) => !mergedOf(data.q, h) && bare(olderNameOf(data.q, h) ?? '') === t); return hs.length > 1 && !hits.some((h) => bare(h.name) === t) ? hs : []; });
  /** What a row says in place of the figures: where it grows wild, where several plants share the name typed (round 431: an everyday name too); else its count under an everyday name. Empty: the figures. */
  const instead = (h: (typeof hits)[number]) => (leads.includes(h) ? (leads.length > 1 && nativeTo(h)) || everydayCount(h.grown) : everydayCountOf(everyday, as, h) || (sharing.includes(h) && nativeTo(h)) || '');
  const placeFirst = $derived(placeTyped(data.q, data.browse) || (leads.length === 1 && genusFirst(data.browse, hits))); // or its genus (round 436)
  /** Round 442: the browse rows only begin with the letters typed and the first species has the word for a name ("corn"): they go under the species, as in the box. */
  const browseLast = $derived(!lead && speciesFirst(data.q, data.browse, hits));
  // Round 311 (the owner's D52): the rows' habitat figures, their sources and the span of days the rows shown were read
  // (each row's `rd`, from its card or index entry); no line where no row shown has a habitat climate.
  const readLine = $derived(listReadLine(LIST_SOURCES, spanOf(hits.filter((h) => !instead(h)) as Array<{ climate?: string; rd?: unknown }>)));
  /** Round 439: a genus typed that every row shown has a name in and none is in now, with the genera they are in, each a link. */
  const olderGenus = $derived(lead ? null : olderGenusOf(data.q, hits));
  const addHref = $derived(`/plants/new?species=${encodeURIComponent(data.q)}`);
  /** What the search reads, said once (68.35): a name in another language is not one of them. */
  const READS = 'Botanical names and English names are searched.';
</script>

<svelte:head>
  <title>{title}</title>
  <!-- Round 254: nofollow too, as the filtered views say (round 169): each results page links to the next, and a crawler that reads the page and not robots.txt walked every query to its end. The species it lists are each in the sitemap. -->
  <meta name="robots" content="noindex, nofollow" />
</svelte:head>

{#snippet everydayRows()}
  <section aria-labelledby="search-everyday-h">
    <h2 class="sec" id="search-everyday-h">{everyday}</h2>
    <ul class="rows" id="search-everyday">
      {#each leads as h (h.slug)}{@const name = everydayName(as, h) ?? h.common}<li><a href="/species/{h.slug}"><i>{h.name}</i></a><span class="sub">{#if name}<b>{name}</b>{' · '}{/if}{instead(h) || rowFigures(h as never, units.current) || h.family}</span></li>{/each}
    </ul>
    {#if !rest.length}<p class="count" role="status">{leads.length} species</p>{#if readLine}<p class="note small" id="read-line">{readLine}</p>{/if}{/if}
  </section>
{/snippet}

{#snippet browseRows()}
  {#if data.browse.length}
    <section aria-labelledby="search-browse-h">
      <h2 class="sec" id="search-browse-h">{everyday && onlyThatGenus(as, data.browse) ? GENUS_OF_NAME : sentence ? 'Places' : data.browse[0].near ? NEAREST : 'Browse'}</h2>
      {#if sentence && unreadWords(sentence)}<p class="note" id="search-unread">{unreadWords(sentence)}</p>{/if}
      <ul class="rows">{#each data.browse as r (r.href)}<li><a href={r.href}>{#if r.sci && r.label.includes(r.sci)}{r.label.slice(0, r.label.indexOf(r.sci))}<i>{r.sci}</i>{r.label.slice(r.label.indexOf(r.sci) + r.sci.length)}{:else}{r.label}{/if}</a>{#if r.sub}<span class="sub">{r.sub}</span>{/if}</li>{/each}</ul>
    </section>
  {/if}
{/snippet}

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

  <!-- Round 355 (Design's hand-off of 22 December 2026, stage 0): the species an everyday name means, under that name and
       before the genus of it, as the box lists them. A place spelt as typed keeps its row first, as in the box. -->
  {#if lead && !placeFirst}{@render everydayRows()}{/if}
  {#if !browseLast}{@render browseRows()}{/if}

  {#if lead && placeFirst}{@render everydayRows()}{/if}

  {#if sentence && !data.browse.length && data.state === 'answered'}
    <p class="note" id="search-no-place">{noPlaceWords(sentence)}</p>
    <p class="ways"><a class="btn" href="/region">Browse plants by place</a></p>
  {/if}

  {#if a && !sentence && !listed && (rest.length || !lead)}
    <section aria-labelledby="search-species-h">
      <h2 class="sec" id="search-species-h">Species</h2>
      {#if said}<p class="note" id="search-said">{said}</p>{/if}
      {#if olderGenus}{@const g = olderGenus.now.slice(0, 3)}{@const more = olderGenus.now.length - 3}<p class="note" id="search-older-genus">{olderGenusLead(olderGenus, hits.length)}{#each g as x, i (x)}{i ? (i === g.length - 1 && more <= 0 ? ' and ' : ', ') : ''}<a href="/genus/{slugify(x)}"><i>{x}</i></a>{/each}{more > 0 ? ` and ${more} more` : ''}.</p>{/if}
      {#if hits.length}
        <p class="count" role="status">{data.at ? `${fmt(data.at + 1)} to ${fmt(data.at + hits.length)} of ` : hits.length < total ? `${fmt(rest.length)} of ` : ''}{everyday && total > leads.length ? `${fmt(total - leads.length)} more` : fmt(total)} species</p>
        <ul class="rows" id="search-hits">
          {#each rest as h (h.slug)}
            <li><a href="/species/{h.slug}"><i>{h.name}</i></a><span class="sub">{[foundBy(data.q, h) || (!everydayName(as, h) && searchedWords(data.q, h)), everydayName(as, h) ?? h.common, instead(h) || rowFigures(h as never, units.current) || h.family].filter(Boolean).join(' · ')}</span></li>
          {/each}
        </ul>
        {#if readLine}<p class="note small" id="read-line">{readLine}</p>{/if}
        {#if more}<p class="more"><a href="/search?q={encodeURIComponent(data.q)}&at={data.at + data.page}">{total - data.at - hits.length === 1 ? 'The last one' : `The next ${fmt(Math.min(data.page, total - data.at - hits.length))}`}</a></p>{/if}
      {:else if a.held}
        <p class="note" id="search-held">No name in the reference is spelt “{data.q}”. It has {fmt(a.held.n)} species of <i>{a.held.genus}</i>: <a href="/genus/{a.held.slug}">{a.held.n === 1 ? 'that one' : 'all of them'}</a>. The reference lists species (<a href="/about/how#list">which ones</a>), so a cultivar or a trade name has no page of its own. You can still <a href={addHref} onclick={(e) => addLeavesExample(e, addHref)}>add it as a plant</a>. Its record works without a species page.</p>
      {:else if !a.narrow}
        <p class="note" id="search-none">No name in the reference matches “{data.q}”. {READS} {NONE_NEAR} The reference holds the species its rule has reached so far (<a href="/about/how#list">which ones</a>), so a plant you grow may not be on it. Its record works without a species page.</p>
        <p class="ways" id="search-ways"><a class="btn pri" href={addHref} onclick={(e) => addLeavesExample(e, addHref)}>Add “{data.q}” to my plants anyway</a> <a class="btn" href="/region">Browse plants by place</a></p>
      {/if}
    </section>
  {/if}
  {#if browseLast}{@render browseRows()}{/if}
</div>

<style>
  .search-page { max-width: 760px; }
  .h1 { margin: 12px 0 10px; font-size: 2rem; font-weight: 400; line-height: 1.15; overflow-wrap: anywhere; }
  .box { display: flex; }
  .reads { margin: 6px 0 0; font-size: var(--fs-sm); color: var(--mut, var(--ink3)); }
  .sec { margin: 22px 0 6px; }
  .note { margin: 8px 0; color: var(--ink2); }
  .ways { display: flex; flex-wrap: wrap; gap: 8px; margin: 12px 0; }
  .ways .btn { white-space: normal; overflow-wrap: anywhere; }
  .count { margin: 4px 0; font-size: var(--fs-sm); color: var(--mut, var(--ink3)); }
  .rows { list-style: none; margin: 0; padding: 0; }
  .rows li { display: grid; padding: 8px 0; border-top: 1px solid var(--rule2, var(--rule)); }
  .rows li > a { display: inline-flex; align-items: center; min-height: 28px; }
  .rows i { font-family: var(--serif); }
  .sub { font-size: var(--fs-sm); color: var(--mut, var(--ink3)); overflow-wrap: anywhere; }
  .more { margin: 12px 0; }
  @media (max-width: 899px) { .rows li > a, .more a { min-height: 44px; } .h1 { font-size: 1.6rem; } }
</style>
