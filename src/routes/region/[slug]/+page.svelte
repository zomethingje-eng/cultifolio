<script lang="ts">
  import { KEW_LEFT_OUT } from '$lib/browse/native-words';
  import { OG_ALT } from '$lib/ui/ref/head';
  import { imgUrl } from '$core/img';
  import BrowseView from '$lib/browse/BrowseView.svelte';
  import Crumbs from '$lib/browse/Crumbs.svelte';
  import { grownFigure } from '$lib/browse/view';
  import { photoAt } from '$dossier/photo-size';
  import { REGIONS_CITED_PAGE } from '$lib/browse/words';
  import Lens from '$lib/browse/Lens.svelte';
  import { LensState } from '$lib/browse/lens-state.svelte';
  let { data } = $props();
  const fmt = (n: number) => n.toLocaleString('en-GB');
  const r = $derived(data.region);
  const f = $derived(data.figures);
  const what = $derived(r.level === 3 ? `TDWG level-3 region ${r.code}` : r.level === 2 ? `TDWG region ${r.code}, ${r.parts} level-3 regions` : `TDWG continent ${r.code}, ${r.parts} level-3 regions`);
  const title = $derived(`Plants native to ${r.label} · Cultifolio`);
  const desc = $derived(`${fmt(f.total)} species native to ${r.label} (${what}), ${fmt(f.only)} of them native nowhere else, ${fmt(f.climate)} with a habitat climate: native ranges from Kew's World Checklist, each figure with its source.`);
  /** The regions' part of the page, named by what it holds; none for a region with nothing in it, beside it or worked out. */
  const around = $derived(data.siblings.length || data.next?.length ? (data.parts.length ? 'The regions in it and around it' : 'The regions around it') : data.parts.length ? 'The regions in it' : data.countries.length ? 'Its countries' : data.next === null ? 'The regions around it' : '');
  const indexable = $derived(!data.view.qs);
  // The collection lens (C8): this page's species and the regions next door, matched in this browser alone.
  const lens = new LensState(() => ({ kind: 'region', native: data.lens }), () => (data.next ?? []).map((x) => ({ key: x.key, of: { kind: 'region' as const, native: x.native } })));
</script>

<svelte:head>
  <title>{title}</title>
  <meta name="description" content={desc} />
  <!-- Round 169 (61.11): nofollow too, so a crawler that reads the page and not robots.txt does not walk on through every filter, sort and page. -->
  {#if !indexable}<meta name="robots" content="noindex, nofollow" />{/if}
  <link rel="canonical" href="https://cultifolio.com/region/{r.slug}" />
  <meta property="og:title" content={title} />
  <meta property="og:description" content={desc} />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Cultifolio" />
  <meta property="og:url" content="https://cultifolio.com/region/{r.slug}" />
  {#if data.view.share}<meta property="og:image" content={imgUrl(photoAt(data.view.share.src, 'medium'))} /><meta property="og:image:alt" content={data.view.share.alt} />{:else}<meta property="og:image" content="https://cultifolio.com/og.png" /><meta property="og:image:width" content="1200" /><meta property="og:image:height" content="630" /><meta property="og:image:alt" content={OG_ALT} />{/if}
</svelte:head>

<Crumbs parts={[{ label: 'Regions', href: '/region' }, ...data.line, { label: r.label }]} />
<header class="ehead">
  <h1 class="h1">{r.label}</h1>
  {#if r.kewsNameFor}<p class="natwords" id="kews-name">{r.label}, Kew's name for {r.kewsNameFor}</p>{/if}
  {#if r.takesIn}<p class="natwords" id="kews-takes-in">{r.label}, which for Kew takes in {r.takesIn}</p>{/if}
  <p class="natwords" id="native-words">{data.native.join(' ')}</p>
  <table class="figs">
    <tbody>
      <tr><th scope="row">Species native here</th><td>{fmt(f.total)}</td></tr>
      {#if r.level === 3 || f.only}<tr><th scope="row">Native nowhere else</th><td>{fmt(f.only)}</td></tr>{/if}
      <tr><th scope="row">With a habitat climate</th><td>{fmt(f.climate)}</td></tr>
      <tr><th scope="row">Grown, per iNaturalist</th><td>{grownFigure(f, fmt)}</td></tr>
      <tr><th scope="row">Genera, families</th><td>{fmt(f.genera)}, {fmt(f.families)}</td></tr>
    </tbody>
  </table>
  <!-- Round 407 (Design's reply 22): the plants right after the counts, then the regions, one press away from here, then
       the reader's own collection. -->
  {#if around}<p class="jump"><a class="hit" href="#regions">{around} <span aria-hidden="true">↓</span></a></p>{/if}
  {#if data.inFlower}<p class="jump"><a class="hit" id="region-flowers" href="/flowering/{r.slug}">Plants recorded in flower here, month by month</a></p>{/if}
</header>

<BrowseView view={data.view} heading={false} {lens} />
{#if around}
<section class="where" id="regions">
  <h2 class="sec">{around}</h2>
  {#if data.parts.length}
    <p class="near plain"><span class="lbl">In it:</span> {#each data.parts as x, i (x.code)}{#if i}<span aria-hidden="true">{" · "}</span>{/if}<a href="/region/{x.slug}">{x.label}</a> <span class="n">{fmt(x.n)}</span>{/each}</p>
  {/if}
  {#if data.siblings.length}
    <p class="near plain"><span class="lbl">Beside it in {data.up?.label}:</span> {#each data.siblings as x, i (x.code)}{#if i}<span aria-hidden="true">{" · "}</span>{/if}<a href="/region/{x.slug}">{x.label}</a> <span class="n">{fmt(x.n)}</span>{/each}</p>
  {/if}
  {#if data.next?.length}
    <p class="near plain"><span class="lbl">Next door:</span> {#each data.next as x, i (x.code)}{#if i}<span aria-hidden="true">{" · "}</span>{/if}<a href="/region/{x.slug}">{x.label}</a> <span class="n">{fmt(x.n)}</span>{/each}</p>
  {:else if data.next === null}
    <p class="near"><span class="lbl">Next door:</span> not worked out: the shapes file has no outline of {r.label}.</p>
  {/if}
  {#if data.countries.length}
    <p class="near plain"><span class="lbl">Countries:</span> {#each data.countries as x, i (x.name)}{#if i}<span aria-hidden="true">{" · "}</span>{/if}<a href={x.href}>{x.name}</a> <span class="n">{fmt(x.n)}</span>{/each}</p>
  {/if}
</section>
{/if}
<!-- Round 260 (the UX hand-off's 94.7): the regions' sources below the results, as browse's own are, so a phone reaches
     the first plant on its first screen; moved, not shortened. -->
<!-- Round 412: the scheme's code and names for the region stand here too; "TDWG level-3 region CLM" was the second line a
     visitor read. Round 313 (D54, D57): the scheme's 2001 name, on the ten regions where it differs from Kew's, in its own spelling. -->
<p class="src after" id="region-scheme">{`${r.label} is ${what}.${r.name !== r.label ? ` Kew writes "${r.name}".` : ''}`}{#if r.name2001}{' '}<span id="name-2001">The scheme’s 2001 edition names this area “{r.name2001}”.</span>{/if}</p>
<p class="src" id="region-sources">{REGIONS_CITED_PAGE} {KEW_LEFT_OUT} Next door: regions whose outlines touch on this site's map (TDWG's own tables give no neighbours).</p>
<Lens state={lens} total={f.total} here="native here" next={(data.next ?? []).map((x) => ({ key: x.key, label: x.label, slug: x.slug, n: x.n }))} below />

<style>
  .ehead { border-bottom: 1px solid var(--rule); padding-bottom: 12px; }
  .h1 { margin: 10px 0 0; font-size: 2.75rem; font-weight: 400; line-height: 1.15; }
  .natwords { margin: 6px 0 0; max-width: 72ch; font-size: var(--fs-ui); line-height: 1.45; color: var(--ink2); }
  .figs { margin: 12px 0 0; border-collapse: collapse; font-size: var(--fs-base); min-width: min(100%, 360px); }
  .figs th { text-align: left; font-weight: 400; color: var(--mut, var(--ink3)); padding: 5px 24px 5px 0; border-top: 1px solid var(--rule); }
  .figs td { text-align: right; padding: 5px 0; border-top: 1px solid var(--rule); font-variant-numeric: tabular-nums lining-nums; }
  .figs tr:first-child th, .figs tr:first-child td { border-top-color: var(--ink); }
  .jump { margin: 10px 0 0; font-size: var(--fs-ui); }
  .where { margin-top: 28px; border-top: 1px solid var(--rule); padding-top: 12px; }
  .sec { margin: 0; }
  .near { margin: 10px 0 0; font-size: var(--fs-ui); line-height: 1.7; }
  .lbl { color: var(--mut, var(--ink3)); }
  .n { color: var(--mut, var(--ink3)); font-variant-numeric: tabular-nums lining-nums; }
  .src { margin: 10px 0 0; font-size: var(--fs-sm); color: var(--mut, var(--ink3)); }
  .src.after { margin-top: 16px; }
  @media (max-width: 899px) { .h1 { font-size: 1.875rem; } .figs { width: 100%; } }
  /* Round 417: 24 px back, for the line the words over the plants take where a region's name is long (r416b 1: the first row of plants on a phone's first screen). */
  @media (max-width: 699px) { .figs th, .figs td { padding-top: 3px; padding-bottom: 3px; } .jump { margin-top: 6px; } }
</style>
