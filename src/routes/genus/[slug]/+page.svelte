<script lang="ts">
  import { OG_ALT } from '$lib/ui/ref/head';
  import { imgUrl } from '$core/img';
  import BrowseView from '$lib/browse/BrowseView.svelte';
  import Crumbs from '$lib/browse/Crumbs.svelte';
  import { photoAt } from '$dossier/photo-size';
  import { firstSentences, debrisWords } from '$core/text';
  import { summaryRevision, summaryWhat } from '$lib/ui/ref/credit-days';
  import { notAnswered } from '$lib/ui/ref/upstream';
  import { RANGE_SOURCE } from '$lib/browse/sources';
  import Lens from '$lib/browse/Lens.svelte';
  import GenusReports from '$lib/growers/GenusReports.svelte';
  import PublishedGuides from '$lib/published/PublishedGuides.svelte';
  import { LensState } from '$lib/browse/lens-state.svelte';
  import { focusNext } from '$lib/ui/focus';
  let { data } = $props();
  const fmt = (n: number) => n.toLocaleString('en-GB');
  const f = $derived(data.figures);
  // The collection lens (C8): the grower's plants of this genus, matched in this browser alone.
  const lens = new LensState(() => ({ kind: 'genus', genus: data.genus }));
  const yours = $derived(lens.mine?.size ?? 0);
  /** Round 422: the first press shows them, among the plants, as "Yours" in the collection's own box does: every one, on
   *  whatever page of the results it stands (round 433). */
  function onlyYours(e: MouseEvent) {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    lens.show = 'mine';
    void focusNext('#bv-lens-show button').then(() => document.querySelector('.bv .count')?.scrollIntoView({ block: 'nearest' }));
  }
  const s = $derived(data.record?.status === 'ok' ? data.record.summary : null);
  const excerpt = $derived(s ? firstSentences(s.text, 4) : null);
  // On a phone the quotation stands in three lines with "more" (round 413; Design's reply 24): whole, it stood 223 px tall and
  // kept the plants off the first screen. Cut at a word by the server, so nothing moves as the page starts; a wide screen, a
  // browser with no script and one too old to say which it is have it whole.
  const PHONE_HEAD = 105;
  const cut = $derived.by(() => {
    const t = excerpt?.text ?? '';
    const at = t.length > PHONE_HEAD + 45 ? t.lastIndexOf(' ', PHONE_HEAD) : -1;
    return at > 0 ? { head: t.slice(0, at), rest: t.slice(at) } : { head: t, rest: '' };
  });
  let open = $state(false);
  const rev = $derived(summaryRevision(s as never, null));
  const refused = $derived(data.record && ['refused', 'error', 'skipped'].includes(data.record.status as string) ? ((data.record.status as string) === 'error' || /^error\b/.test(data.record.detail ?? '') ? 'error' : (data.record.status as string) === 'skipped' ? 'skipped' : 'refused') : null);
  const title = $derived(`${data.genus}: ${fmt(f.total)} species · Cultifolio`);
  const desc = $derived(`${f.total === 1 ? 'The one' : `The ${fmt(f.total)}`} species of ${data.genus}${data.family ? ` (${data.family.name})` : ''} in Cultifolio's plant reference, ${fmt(f.climate)} with a habitat climate: native ranges from Kew's World Checklist, each figure with its source.`);
</script>

<svelte:head>
  <title>{title}</title>
  <meta name="description" content={desc} />
  <!-- Round 169 (61.11): nofollow too, so a crawler that reads the page and not robots.txt does not walk on through every filter, sort and page. -->
  {#if data.view.qs}<meta name="robots" content="noindex, nofollow" />{/if}
  <link rel="canonical" href="https://cultifolio.com/genus/{data.slug}" />
  <meta property="og:title" content={title} />
  <meta property="og:description" content={desc} />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Cultifolio" />
  <meta property="og:url" content="https://cultifolio.com/genus/{data.slug}" />
  {#if data.view.share}<meta property="og:image" content={imgUrl(photoAt(data.view.share.src, 'medium'))} /><meta property="og:image:alt" content={data.view.share.alt} />{:else}<meta property="og:image" content="https://cultifolio.com/og.png" /><meta property="og:image:width" content="1200" /><meta property="og:image:height" content="630" /><meta property="og:image:alt" content={OG_ALT} />{/if}
</svelte:head>

<Crumbs parts={[{ label: 'Genera', href: '/genus' }, ...(data.family ? [{ label: data.family.name, href: `/family/${data.family.slug}` }] : []), { label: data.genus, italic: true }]} />
<header class="ehead">
  <h1 class="h1"><i>{data.genus}</i></h1>
  <!-- Round 412: "Yours · 1" by the count, for a reader who grows one, down to their own plants of it. Worked out in this
       browser alone (`LensState`): the server's page holds the empty mark, whose room is kept only on a device whose
       collection holds a plant growing (html[data-growing], set before the first paint), so nothing moves as it fills. -->
  <p class="sub"><span class="yours" data-sveltekit-preload-data="off">{#if yours}<a class="hit" href="#lens-h" onclick={onlyYours}>Yours · {fmt(yours)}</a>{/if}</span>{fmt(f.total)} species in the reference{#if data.family}{' · family '}<a href="/family/{data.family.slug}">{data.family.name}</a>{/if}{' · '}{fmt(f.climate)} with a habitat climate · {f.grown === null ? 'grown, per iNaturalist: not counted' : `${fmt(f.grown)} grown, per iNaturalist${f.grownNotCounted ? `, ${fmt(f.grownNotCounted)} not counted` : ''}`}</p>
  {#if s}
    <section class="about">
      <h2 class="sec">About the genus</h2>
      <blockquote><p class:open>{cut.head}{#if cut.rest}<span class="dots" aria-hidden="true">…</span><span class="rest" id="genus-rest">{cut.rest}</span>{/if}{#if excerpt?.more}{' '}<a class="rest" href={s.url} rel="noopener">More on Wikipedia</a>{/if}{#if cut.rest}{' '}<button type="button" class="linkish hit more" id="genus-more" aria-expanded={open} aria-controls="genus-rest" onclick={() => (open = !open)}>{open ? 'less' : 'more'}</button>{/if}</p></blockquote>
      <p class="src">Quoted from <a href={s.url} rel="noopener">Wikipedia, "{s.title}"</a>{summaryWhat(s)}{#if rev.rev}, {#if rev.href}<a href={rev.href} rel="noopener">revision {rev.rev}</a>{:else}revision {rev.rev}{/if}{/if}{#if rev.day}, read {rev.day}{/if}, <a href="https://creativecommons.org/licenses/by-sa/4.0/" rel="noopener license">{s.licence}</a>{#if s.removed?.length}, {debrisWords(s.removed)}{/if}.</p>
    </section>
  {:else if refused}
    <section class="about">
      <h2 class="sec">About the genus</h2>
      <p class="note"><b>{refused === 'skipped' ? 'Not asked.' : 'Not checked.'}</b> Wikipedia {notAnswered(refused)} for the genus when the reference was built. Not a statement that it has no article.</p>
    </section>
  {/if}
  <!-- Round 407 (Design's reply 22): the plants right after the opening paragraph, then the regions, one press away from
       here, then the reader's own collection; the regions and the lens stood between the paragraph and the plants. -->
  {#if data.regions.length}<p class="jump"><a class="hit" href="#regions">Where it is native <span aria-hidden="true">↓</span></a></p>{/if}
</header>

<BrowseView view={data.view} heading={false} {lens} />
<!-- Round 180 (the review hand-off's 82.2): the genus as one sheet to print, the habitats' coldest nights first. -->
{#if f.climate}<p class="src" id="sheet-link"><a class="hit" href="/genus/{data.slug}/sheet">The coldest night on record in each species' habitat, as one sheet to print</a></p>{/if}
{#if data.regions.length}
  <section class="where" id="regions">
    <h2 class="sec">Where <i>{data.genus}</i> is native</h2>
    <table class="rg">
      <tbody>{#each data.regions as r (r.code)}<tr><th scope="row"><a href={r.href}>{r.label}</a></th><td>{fmt(r.n)}</td></tr>{/each}</tbody>
    </table>
    <p class="src">Species native to each region. A species counts in every region it is native to. {RANGE_SOURCE}</p>
  </section>
{/if}
<Lens state={lens} total={f.total} here="of {data.genus} here" below />
<!-- After the results, not above them (round 206): its line is read after the page is drawn (/api/growers/genus), so
     above them it pushed the results down as it came, by its own height, wherever a genus had reports (r204b 1); after
     the regions and the lens too, so it moves neither. -->
<GenusReports genus={data.genus} guide={data.guide} />
{#if data.published}<section id="s-published" aria-labelledby="published-h"><h2 class="sec" id="published-h">Published guides to <i>{data.genus}</i></h2><PublishedGuides html={data.published.html} /></section>{/if}

{#if data.every}
  <section class="every" id="every-species">
    <h2 class="sec">Every species of <i>{data.genus}</i>, by name</h2>
    <ul>{#each data.every as e (e.slug)}<li><a href="/species/{e.slug}"><i>{e.name}</i></a></li>{/each}</ul>
  </section>
{/if}

<style>
  .ehead { border-bottom: 1px solid var(--rule); padding-bottom: 12px; }
  .h1 { margin: 10px 0 0; font-size: 2.75rem; font-weight: 400; line-height: 1.1; }
  .h1 i, .sec i { font-family: var(--serif); }
  .sub { margin: 6px 0 0; color: var(--ink2); }
  .yours { display: none; float: right; min-width: 5.5em; height: calc(1lh - 2px); white-space: nowrap; margin-left: 12px; text-align: right; font-weight: 600; } /* a set height, under one line: filled, the bold words stood a hair taller than the empty mark on an iPhone, and the second line wrapped (25 px) */
  :global(html[data-growing='1']) .yours { display: block; }
  .about { margin-top: 14px; max-width: 44rem; }
  .jump { margin: 10px 0 0; font-size: var(--fs-ui); }
  .where { margin-top: 28px; border-top: 1px solid var(--rule); padding-top: 12px; max-width: 520px; }
  .sec { margin: 0 0 6px; } /* round 163: the site's section title (theme.css), not a label in capitals */
  blockquote { margin: 0; padding: 0 0 0 14px; border-left: 2px solid var(--ink); }
  blockquote p { margin: 0; }
  .dots, .more { display: none; }
  @media (max-width: 700px) and (scripting: enabled) {
    .more { display: inline; }
    p:not(.open) > .rest { display: none; }
    p:not(.open) > .dots { display: inline; }
  }
  .rg { width: 100%; border-collapse: collapse; font-size: var(--fs-ui); }
  .rg th { text-align: left; font-weight: 400; padding: 4px 0; border-top: 1px solid var(--rule2, var(--rule)); }
  .rg td { text-align: right; padding: 4px 0; border-top: 1px solid var(--rule2, var(--rule)); font-variant-numeric: tabular-nums lining-nums; color: var(--ink2); }
  .src, .note { margin: 6px 0 0; font-size: var(--fs-sm); color: var(--mut, var(--ink3)); }
  .note { font-size: var(--fs-ui); color: var(--ink2); }
  .every { margin-top: 28px; border-top: 1px solid var(--rule); padding-top: 12px; }
  .every ul { list-style: none; margin: 0; padding: 0; columns: 16rem auto; column-gap: 24px; font-size: var(--fs-ui); }
  .every li { break-inside: avoid; padding: 2px 0; }
  .every i { font-family: var(--serif); }
  @media (max-width: 899px) { .h1 { font-size: 2rem; } .rg th a { display: inline-flex; min-height: 44px; align-items: center; } }
</style>
