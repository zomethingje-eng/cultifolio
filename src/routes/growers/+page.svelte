<script lang="ts">
  import SiteHead from '$lib/ui/SiteHead.svelte';
  /**
   * Growers (round 141; GROWERS round 37): how growers' reports and guides work, in brief, and every grower who has a live
   * report, by their latest report. Never ordered by a count, and nobody ranked: a grower's page counts what they posted.
   *
   * Round 191 (the review hand-off's 65.11, 65.12, 65.18, 65.21): "Write a report": the reader's own plants first, read on
   * the device, each with its report; else a species by its name, for a report from memory. The newest live report as
   * the picture of what one is. My reports where this device holds a grower's key. Each empty list says the next step.
   */
  import { onMount } from 'svelte';
  import PageHead from '$lib/ui/PageHead.svelte';
  import ReportCard from '$lib/growers/ReportCard.svelte';
  import { utcDay } from '$lib/growers/card';
  import PlantsWithReports from '$lib/growers/PlantsWithReports.svelte';
  import SpeciesForReport from '$lib/growers/SpeciesForReport.svelte';
  import ReportNews from '$lib/growers/ReportNews.svelte';
  import { FIRST_READ } from '$lib/growers/first-read';
  import { collection } from '$lib/db/open';
  import { accNo } from '$lib/db/types';
  import { longestHeld } from '$lib/ui/grow/longest-held';
  import { temp } from '$core/units';
  import type { Report } from '$lib/growers/report';
  let { data } = $props();
  const t = (c: number) => temp(c, data.units, 1);
  let mounted = $state(false);
  onMount(() => (mounted = true));
  /** Round 273 (UX-5 5.2): the page reads first once at least one report is live and read. */
  const reading = $derived(data.latestRows.length > 0);
  /** The reader's growing plants, read on this device; the eight held longest first (round 436). Round 442: where there are more, a
   *  box finds one by its number or its name, eight at a time; what is typed stays on the page. */
  const growing = $derived(mounted && collection.ready ? longestHeld(collection.accessions.filter((a) => a.status === 'growing')) : []);
  let find = $state('');
  const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const found = $derived.by(() => {
    const words = plain(find).split(/\s+/).filter(Boolean);
    return words.length ? growing.filter((p) => { const said = plain([accNo(p), p.taxonName, p.cultivar ?? '', p.fieldNumber ?? ''].join(' ')); return words.every((w) => said.includes(w)); }) : growing;
  });
  const mine = $derived(found.slice(0, 8));
  const more = $derived(found.length - mine.length);
  // Round 318 (reviewer reply 39, 4; the owner's yes): the device's count of growing plants, read before the first paint
  // (app.html, html[data-growing-n], 1 to 9, 9 for more than eight), holds the list's room until the collection opens, so
  // nothing under it moves when it comes. A device with no count holds the room of the line said when it has none. The
  // room gives way, by rule, to the page's ordinary words: at once where the collection is sealed until the passcode
  // (app.html, html[data-sealed]: the room held is then that line's, as the page says it under the lock today) or the
  // browser refused its storage (collection.failed); and where the collection has not opened by OPEN_CEILING_MS.
  const OPEN_CEILING_MS = 1000; // from the measure (docs/REVIEW-ROUND-318.md, 6): page start to open at most 280 ms in WebKit, 165 ms in Chromium at CPU x4
  const hinted = typeof document !== 'undefined' && !!document.documentElement.dataset.growingN && !document.documentElement.dataset.sealed;
  let pastCeiling = $state(false);
  onMount(() => { const t = setTimeout(() => (pastCeiling = true), OPEN_CEILING_MS); return () => clearTimeout(t); });
  const held = $derived(!mounted || (hinted && !collection.ready && !collection.failed && !pastCeiling));
  const hasKey = $derived(mounted && collection.ready && !!collection.grower?.key);
  /**
   * Round 431 (an outside review): on a phone the fold opened under the screen's foot and the press looked dead. Opened by a press,
   * its box is brought to the middle of the screen, clear of the bars, with the cursor in it. Within the press itself, or a phone
   * gives the box no keyboard. With no script the fold opens as any other.
   */
  function openMemory(e: MouseEvent) {
    const d = (e.currentTarget as HTMLElement).parentElement as HTMLDetailsElement;
    if (d.open) return;
    e.preventDefault();
    d.open = true;
    const box = d.querySelector<HTMLInputElement>('#growers-species');
    box?.focus({ preventScroll: true });
    box?.scrollIntoView({ block: 'center' });
  }
</script>

<SiteHead title="Growers" path="/growers" description="Growers who post on Cultifolio, each with the guides they signed and dated. A grower's words are their own." />
{#snippet mineList()}
  {#if held}
    <!-- The room only: hidden and out of the reading order; CSS shows as many rows as the device's count says. Its lines
         are the drawn lines, links and all (inert, out of the tab order), so each stands as high as the one it holds room for;
         but the name is upright: the room is drawn before the italic face has come, and WebKit's stand-in italic stood each row
         25.5 px against the drawn 24 (r318b 12, 3 px over two rows, 18 December). -->
    <div class="mineheld" aria-hidden="true" inert>
      <p class="small hlead">From one of your plants: its log can fill some of it in, and you choose what goes in.</p>
      <label class="field hfind"><span>Find one by its number or name</span><input type="search" tabindex="-1" /></label>
      <ul class="mine small">{#each [1, 2, 3, 4, 5, 6, 7, 8] as k (k)}<li><span class="accno">2026-0000</span> <span>Genus species</span> · <a href="/plants" tabindex="-1">Write a guide</a></li>{/each}</ul>
      <p class="small faint hmore">And 9 more in <a href="/plants" tabindex="-1">My plants</a>: open one and choose Write a guide.</p>
      <p class="small hnone">No plant of yours on this device. A guide from your own plant's log takes a few minutes: <a href="/plants/new" tabindex="-1">add one</a>, or write from memory.</p>
    </div>
  {:else if growing.length}
    <p class="small">From one of your plants: its log can fill some of it in, and you choose what goes in.</p>
    {#if growing.length > 8}<label class="field"><span>Find one by its number or name</span><input id="growers-find" type="search" autocomplete="off" bind:value={find} /></label>{/if}
    <ul class="mine small" id="growers-mine">{#each mine as p (p.id)}<li><span class="accno">{accNo(p)}</span> <i>{p.taxonName}</i> · <a href="/plants/{encodeURIComponent(p.id)}/report">Write a guide</a></li>{/each}</ul>
    {#if !mine.length}<p class="small" id="growers-find-none" role="status">None of your growing plants matches “{find.trim()}”.</p>
    {:else if more}<p class="small faint">And {more} more {find.trim() ? 'that match, ' : ''}in <a href="/plants">My plants</a>: open one and choose Write a guide.</p>{/if}
  {:else if mounted}
    <p class="small">No plant of yours on this device. A guide from your own plant's log takes a few minutes: <a href="/plants/new">add one</a>, or write from memory.</p>
  {/if}
{/snippet}
{#snippet howRules()}
  <ul class="rules">
    <li id="how-guide">A guide is one grower's experience of growing a plant, signed and dated, with their tips. It is theirs, not advice from the site. It says whether it draws on the plant's log ("from their log") or is from memory. Guides to plants that died stay in the list with the rest.</li>
    <li id="how-log">Your plant's log is yours alone: waterings, repottings, flowers. Nothing in it is posted unless you put it in a guide.</li>
    <li>A longer guide is about one species, or a group grown alike, by a named grower; the editor adds it.</li>
    <li>{FIRST_READ} Their later ones appear at once. A photograph waits for the editor, until the editor trusts that grower's photographs. Words with a web address, an email address or a phone number wait.</li>
    <li>Nobody tests what a guide says. There are no comments: a grower who sees it differently writes their own. Counts across growers begin at the third grower. Each figure needs two of them, and one grower's plants count as one grower.</li>
    <li>Everything here is the growers' own, open to reuse with credit under CC BY 4.0. Nothing here changes the habitat's figures on a species page.</li>
  </ul>
{/snippet}

{#if reading}
  <PageHead title="Growers" sub="How others grow it: guides by people who grow these plants, signed and dated, with their tips. Any growing advice here comes from growers and named sources, never generated." />
{:else}
  <PageHead title="Growers" sub="Guides by people who grow these plants, signed and dated, with their tips." />
{/if}
<ReportNews />
{#if !data.open}<p class="notice" id="growers-not-yet">Growers' guides are not being taken yet. This is how they will work once posting opens.</p>{/if}

{#if reading}
  <!-- Round 273 (UX-5 5.2): once a report exists the page reads first: the newest reports, the guides, then the way to
       write one; "How this works" keeps its words, behind its link. With none, the writing card leads (below). -->
  <section aria-labelledby="latest-h" id="growers-latest">
    <div class="sechead"><h2 class="sec" id="latest-h">Latest guides</h2><a class="hit small" href="/guides">All {(data.reports ?? 0) + data.guides} ›</a></div>
    <ul class="rows" id="growers-latest-rows">
      {#each data.latestRows as r (r.rid)}
        <li><a href="/guides/{r.rid}"><span class="rtop">{#if r.common}{r.common}{' '}{/if}<i class="sp">{r.species}</i> <span class="tag">{r.tag}</span></span>
          <span class="rmeta">{r.grower} · {r.where} · {r.day}</span>
          {#if r.opening}<span class="ropen">{r.opening}</span>{/if}</a></li>
      {/each}
    </ul>
  </section>
  <!-- Round 436: the way in by plant. -->
  {#if data.plants === null}<p class="small" id="growers-plants-unread">The plants with guides could not be read just now.</p>
  {:else if data.plants.rows.length}
    <section aria-labelledby="plants-h" id="growers-plants">
      <div class="sechead"><h2 class="sec" id="plants-h">Plants with guides</h2>{#if data.plants.all > data.plants.rows.length}<a class="hit small" href="/guides#reports-plants">All {data.plants.all} ›</a>{/if}</div>
      <PlantsWithReports plants={data.plants.rows} />
    </section>
  {/if}
  {#if data.guideRows.length}
    <section aria-labelledby="guides-h" id="growers-guides">
      <div class="sechead"><h2 class="sec" id="guides-h">Longer guides</h2><a class="hit small" href="/guides">All {data.guides} ›</a></div>
      <ul class="rows">{#each data.guideRows as g (g.name)}<li><a href="/guides/{g.name}"><span class="rtop">{g.title}</span><span class="rmeta">{g.by} · {g.day}</span></a></li>{/each}</ul>
    </section>
  {/if}
  <section class="writecard" aria-labelledby="write-h" id="growers-write">
    <h2 id="write-h">Write your own</h2>
    <p>About one of your plants, in a few minutes. Or from memory, for a plant you grow or grew.</p>
    <details class="wway" id="growers-pick"><summary class="btn pri">Pick one of my plants</summary>{@render mineList()}</details>
    <details class="wway" id="growers-frommem"><!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions --><summary class="btn" onclick={openMemory}>Write from memory</summary><SpeciesForReport /></details>
    <p class="small wlinks"><a class="hit" href="#growers-how" onclick={() => { const h = document.getElementById('growers-how') as HTMLDetailsElement | null; if (h) h.open = true; }}>How guides work ›</a>{#if hasKey}{' '}<span id="growers-my-reports"><a class="hit" href="/growers/mine">My guides ›</a></span>{/if}</p>
  </section>
  <details class="how" id="growers-how"><summary><h2 class="sec" id="how-h">How this works</h2></summary>{@render howRules()}</details>
{:else}
  <!-- Round 367 (Design's hand-off of 22 December 2026, stage 9): with no report published the page still reads first: that
       there is none yet, what one holds, then the way to write the first. Said only where the list was read (rule 2). -->
  {#if data.open && data.reports === 0}
    <section aria-labelledby="opening-h" id="growers-opening">
      <h2 class="sec" id="opening-h">Guides are just opening. None published yet.</h2>
      <p>When there are some, the newest appear here first, and on each plant’s page.</p>
      <h3 class="holdsh">What a guide holds</h3>
      <dl class="holds">
        <div><dt>One grower, one plant</dt><dd>one grower’s experience of it, with facts from the plant’s log where they add them, or from memory, and it says which</dd></div>
        <div><dt>Where it grew</dt><dd>windowsill, greenhouse, outdoors, under lights, or indoors in winter and outside in summer; and for how long, if they say</dd></div>
        <div><dt>How it has gone</dt><dd>in their own words, and whether the plant is alive, died, or is no longer theirs</dd></div>
        <div><dt>How they grow it</dt><dd>light, water and winter, and the mix it is in, where they say</dd></div>
        <div><dt>What went wrong, and tips</dt><dd>what they would tell someone starting with it; a plant that died is worth as much as one that did not</dd></div>
      </dl>
      <p class="small" id="growers-first-read">{FIRST_READ}</p>
      <p><a class="btn pri" id="growers-first" href="#growers-write">Write the first</a></p>
    </section>
  {/if}
  <section class="write" aria-labelledby="write-h" id="growers-write">
    <h2 class="sec" id="write-h">Write a guide</h2>
    {@render mineList()}
    <SpeciesForReport />
    {#if hasKey}<p class="small" id="growers-my-reports"><a href="/growers/mine" class="hit">My guides ›</a> every guide this device's key has posted, with Change and Withdraw.</p>{/if}
  </section>

  {#if data.latest}
    <section aria-labelledby="latest-h" id="growers-latest">
      <h2 class="sec" id="latest-h">The newest guide</h2>
      <ReportCard report={data.latest.report as Report} grower={data.latest.grower} photo={data.latest.photo} posted={data.latest.posted} updated={data.latest.updated} rid={data.latest.rid} helpful={data.latest.helpful} temp={t} headingLevel={3} />
    </section>
  {/if}

  <section class="how" aria-labelledby="how-h">
    <h2 class="sec" id="how-h">How this works</h2>
    {@render howRules()}
  </section>

  <p class="links small"><a href="/guides" class="hit">Every guide{data.reports != null ? ` (${data.reports + data.guides})` : ''} ›</a></p>
{/if}

<!-- With no grower to list the section is left out: the head of the page has said so (round 370). -->
{#if data.growers === null}
  <h2 class="sec" id="growers-list">Growers, by their latest guide</h2>
  <p class="empty">The growers could not be read just now.</p>
{:else if data.growers.length}
  <h2 class="sec" id="growers-list">Growers, by their latest guide</h2>
  <ul class="glist">
    {#each data.growers as g (g.id)}
      <li><a href="/growers/{g.id}">{g.name}</a>{#if g.recognised} <a class="pill small plain" href="/growers/{g.id}#recognised" title="A grower the editor knows: what the mark says is on the grower's page">Known to the editor</a>{/if} <span class="faint small">· {g.reports} guide{g.reports === 1 ? '' : 's'} · latest {utcDay(g.latest)}</span></li>
    {/each}
  </ul>
{/if}

<style>
  .holdsh { margin: 16px 0 4px; font-size: var(--fs-md); }
  .holds { margin: 0 0 12px; }
  .holds > div { padding: 8px 0; border-top: 1px solid var(--rule); }
  .holds dt { font-weight: 600; }
  .holds dd { margin: 0; color: var(--ink2); }
  .glist { padding-left: 1.1em; }
  .glist li { margin: 4px 0; }
  .links { display: flex; flex-wrap: wrap; gap: 6px 18px; }
  .mine { padding-left: 1.1em; }
  .mine li { margin: 4px 0; }
  /* Round 318: the held room, as many rows as html[data-growing-n] says (9: eight rows and the "more" line, as the page caps
     its list); with no count, the room of the line said for none. */
  .mineheld { visibility: hidden; }
  .mineheld .hlead, .mineheld .hfind, .mineheld li, .mineheld .hmore, .mineheld ul { display: none; } /* the list too: empty, its margins stood 7 px off the line said for none (r318b 16, 17) */
  :global(html[data-growing-n]:not([data-sealed])) .mineheld ul { display: block; }
  :global(html:not([data-growing-n])) .mineheld .hnone, :global(html[data-sealed]) .mineheld .hnone { display: block; }
  :global(html[data-growing-n]:not([data-sealed])) .mineheld .hnone { display: none; }
  :global(html[data-growing-n]:not([data-sealed])) .mineheld .hlead { display: block; }
  :global(html[data-growing-n='1']:not([data-sealed])) .mineheld li:nth-child(-n+1),
  :global(html[data-growing-n='2']:not([data-sealed])) .mineheld li:nth-child(-n+2),
  :global(html[data-growing-n='3']:not([data-sealed])) .mineheld li:nth-child(-n+3),
  :global(html[data-growing-n='4']:not([data-sealed])) .mineheld li:nth-child(-n+4),
  :global(html[data-growing-n='5']:not([data-sealed])) .mineheld li:nth-child(-n+5),
  :global(html[data-growing-n='6']:not([data-sealed])) .mineheld li:nth-child(-n+6),
  :global(html[data-growing-n='7']:not([data-sealed])) .mineheld li:nth-child(-n+7),
  :global(html[data-growing-n='8']:not([data-sealed])) .mineheld li,
  :global(html[data-growing-n='9']:not([data-sealed])) .mineheld li { display: list-item; }
  :global(html[data-growing-n='9']:not([data-sealed])) .mineheld .hmore { display: block; }
  :global(html[data-growing-n='9']:not([data-sealed])) .mineheld .hfind { display: grid; }
  .field { display: grid; gap: 4px; max-width: 24rem; }
  .field input { min-height: var(--tap); }
  .sechead { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
  .rows { list-style: none; margin: 0 0 8px; padding: 0; }
  .rows li { border-top: 1px solid var(--rule); }
  .rows li:last-child { border-bottom: 1px solid var(--rule); }
  .rows a { display: grid; gap: 2px; padding: 10px 0; color: var(--ink); text-decoration: none; }
  .rows a:hover .rtop { text-decoration: underline; text-underline-offset: 3px; }
  .rtop { font-weight: 600; }
  /* Round 438: the line's height is its upright words' alone: the stand-in italic sits lower on the line and made it higher until the site's came. */
  .rtop i, .mine i { line-height: 0; }
  .tag { font-size: var(--fs-xs); font-weight: 600; letter-spacing: 0.04em; color: var(--ink2); background: var(--sunk); border-radius: var(--r); padding: 1px 6px; margin-left: 4px; white-space: nowrap; }
  .rmeta { font-size: var(--fs-sm); color: var(--ink2); }
  .ropen { font-size: var(--fs-sm); color: var(--ink3); }
  .writecard { background: var(--card-bg); border: 1px solid var(--rule); border-radius: var(--r-card); padding: 14px 16px; margin: 20px 0; }
  .writecard h2 { margin: 0 0 4px; font-size: var(--fs-lg); }
  .wway { margin: 8px 0; }
  .wlinks > :global(* + *) { margin-left: 14px; }
  .wway > summary { list-style: none; display: inline-flex; align-items: center; min-height: var(--tap); cursor: pointer; }
  .wway > summary::-webkit-details-marker { display: none; }
  .wway[open] > summary { margin-bottom: 6px; }
  details.how > summary { cursor: pointer; }
  details.how > summary h2 { display: inline; }
</style>
