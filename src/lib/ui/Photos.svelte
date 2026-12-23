<script lang="ts">
  import { imgUrl } from '$core/img';
  import type { Photo } from '$dossier/schema';
  import { heroOf, spreadByObserver } from '$dossier/dedupe';
  import { photoCredit, shownAttribution } from '$lib/ui/ref/head';
  import { creditDays, type CreditUp } from '$lib/ui/ref/credit-days';
  import { markWords, UNMARKED_WORDS, CULTIVATED_WORDS, NONE_WORDS } from '$lib/ui/ref/photos';
  // `upstream`: the page's record of sources, for the day each source's credits were read (round eighty-five, the owner's
  // decision 7); `lead`: the lead photograph's credit is said first, as it is shown above the gallery, not in it.
  let { photos, name, strip = false, upstream = {}, lead = false, kind = 'all', onphoto }: { photos: Photo[]; name: string; strip?: boolean; upstream?: CreditUp; lead?: boolean; kind?: 'all' | 'wild' | 'cult' | 'none'; /** Round 381: a plain press opens the photograph in place, among those shown and then the rest; without it, or with a modifier key, the link goes to its source. */ onphoto?: (e: MouseEvent, p: Photo, among: Photo[]) => void } = $props();
  // "Wild" is what a source says, not what it leaves unsaid: iNaturalist marks each photograph; Commons and GBIF media
  // carry no flag, so those go unsaid rather than captioned as wild (round thirty, R2-12).
  const wild = $derived(photos.filter((p) => !p.captive));
  const cult = $derived(photos.filter((p) => p.captive));
  const hero = $derived(heroOf(photos));
  // The first row from as many observers as there are (round eighty-four; W2).
  const rest = $derived(spreadByObserver(photos.filter((p) => p !== hero), 6));
  let showAll = $state(false);
  /** Round 136 (the owner, 29 November 2026: the gallery made a phone's page very long): at most four of a kind and eight in all
   *  before "Show all" (round 117: six of each kind, so eighteen). */
  const LIMIT = 4, TOTAL = 8;
  /**
   * Round 117 (SPECIES 22): the rows by what each photograph's source marks, the wild, the cultivated, and those whose
   * source marks neither (Commons and GBIF carry no mark: never called wild, round thirty, R2-12), each with its count and
   * at most six, from as many observers as there are. "Show all" lays every one out as before.
   */
  const KINDS: Array<{ k: string; label: string; is: (p: Photo) => boolean }> = [
    // Round 176 (finding 67.4): what iNaturalist's mark is, not "in the wild" (`UNMARKED_WORDS`).
    { k: 'wild', label: UNMARKED_WORDS.row, is: (p) => p.captive === false },
    { k: 'cult', label: CULTIVATED_WORDS.row, is: (p) => p.captive === true },
    { k: 'none', label: NONE_WORDS.row, is: (p) => p.captive == null }
  ];
  const rows = $derived.by(() => {
    // spreadByObserver orders, it does not cut: round 117's "six of each" drew every one, so each kind is sliced to its share.
    let left = TOTAL;
    // Round 159: the section's pills show one kind; that kind's row then holds the eight.
    return KINDS.filter((x) => kind === 'all' || x.k === kind).map((x) => { const n = Math.min(kind === 'all' ? LIMIT : TOTAL, left); const shown = spreadByObserver(rest.filter(x.is), n).slice(0, n); left -= shown.length; return { ...x, n: photos.filter(x.is).length, shown }; }).filter((r) => r.shown.length);
  });
  const shown = $derived(showAll ? rest.filter((p) => kind === 'all' || (KINDS.find((x) => x.k === kind)?.is(p) ?? false)) : rows.flatMap((r) => r.shown));
  const order = $derived([...(hero ? [hero] : []), ...shown, ...rest.filter((p) => !shown.includes(p))]);
  // A credit names its licence only when the attribution does not already, and says so when the two disagree: one helper
  // for the gallery, compare and the tests (round sixty-two; outside review A35).
  const credit = (p: Photo) => photoCredit(p);
  // One credit line for the strip instead of a caption under every thumbnail.
  const credits = $derived.by(() => {
    const m = new Map<string, number>();
    for (const p of shown) m.set(credit(p), (m.get(credit(p)) ?? 0) + 1);
    return [...m.entries()].map(([k, n]) => (n > 1 ? `${k} (${n})` : k)).join('; ');
  });
  /** The lead's own credit, with whether it was cultivated and its day, which the band on a phone leaves out (round eighty-five). */
  const leadCredit = $derived(hero && lead ? `${credit(hero)}${markWords(hero) ? `, ${markWords(hero)}` : ''}${hero.observedOn ? `, observed ${hero.observedOn}` : ''}` : '');
  /** The day each source's credits were read, for the photographs credited here (decision 7; `credit-days.ts`). */
  const days = $derived(creditDays(lead && hero ? [hero, ...shown] : shown, upstream));
</script>

{#if hero && !strip}
  <figure class="hero card">
    <a href={hero.page ?? hero.url} rel="noopener"><img src={imgUrl(hero.url)} alt="{name}{hero.place ? ', ' + hero.place : ''}" loading="eager" fetchpriority="high" /></a>
    <figcaption class="faint small">{shownAttribution(hero)}{markWords(hero) ? ` · ${markWords(hero)}` : ''}{hero.observedOn ? ' · observed ' + hero.observedOn : ''}</figcaption><!-- "observed": the observation's day, apart from the day the credit was read (round eighty-six; W11) -->
  </figure>
{/if}
{#if hero}
  <!-- One credit line for any count (round eighty-six; outside review B's 1): with a lead and nothing else, the line still
       names the lead's credit and the day it was read; the grid is drawn only when there is more to show. -->
  {#if rest.length}
    {#if showAll}
    <div class="grid">
      {#each shown as p, i (p.src + p.id)}
        <a class="ph" href={p.page ?? p.url} rel="noopener" onclick={(e) => onphoto?.(e, p, order)} title="{credit(p)}{p.captive ? ' · in cultivation' : ''}" aria-label="{p.captive === true ? 'cultivated, ' : ''}{credit(p)}: {name}{p.captive ? ', in cultivation' : ''}, photograph {i + 1} of {shown.length}"><img src={imgUrl(p.thumb)} alt="{name}, photograph {i + 1}" loading="lazy" onerror={(e) => { const a = (e.currentTarget as HTMLImageElement).closest('a'); a?.classList.add('failed'); }} /><span class="pcap">{#if p.captive === true}<span class="tag">cultivated</span>{/if}<!-- round 176: no "wild" tag; the mark is only "not captive" (finding 67.4) --><span class="pcr">{credit(p)}</span></span><span class="nope">did not load</span></a>
      {/each}
    </div>
    {:else}
    {#each rows as r (r.k)}
    <p class="rowhead" id="photos-{r.k}">{r.label} · {r.n}</p>
    <div class="grid">
      {#each r.shown as p, i (p.src + p.id)}
        <a class="ph" href={p.page ?? p.url} rel="noopener" onclick={(e) => onphoto?.(e, p, order)} title="{credit(p)}{p.captive ? ' · in cultivation' : ''}" aria-label="{p.captive === true ? 'cultivated, ' : ''}{credit(p)}: {name}{p.captive ? ', in cultivation' : ''}, photograph {i + 1} of {r.shown.length}"><img src={imgUrl(p.thumb)} alt="{name}, photograph {i + 1}" loading="lazy" onerror={(e) => { const a = (e.currentTarget as HTMLImageElement).closest('a'); a?.classList.add('failed'); }} /><span class="pcap">{#if p.captive === true}<span class="tag">cultivated</span>{/if}<!-- round 176: no "wild" tag; the mark is only "not captive" (finding 67.4) --><span class="pcr">{credit(p)}</span></span><span class="nope">did not load</span></a>
      {/each}
    </div>
    {/each}
    {/if}
    {#if rest.length > shown.length || showAll}
      <!-- The rest one press away (round 136): a button of its own under the grid, no longer a link in the credits' line. -->
      <p class="showall"><button class="btn small" type="button" id="photos-all" aria-expanded={showAll} onclick={() => (showAll = !showAll)}>{showAll ? 'Show fewer' : `Show all ${photos.length} photographs`}</button></p>
    {/if}
  {/if}
  {#if rest.length || leadCredit}
    <p class="credits faint">{#if leadCredit}{rest.length ? 'The photograph at the top' : 'The photograph'}: {leadCredit}.{' '}{/if}{#if credits}Photographs: {credits}.{/if}{#if days}{' '}<span id="credit-days">{days}.</span>{/if} <a class="help" href="https://creativecommons.org/about/cclicenses/" rel="noopener">What each licence allows</a>.</p>
  {/if}
{:else}
  <div class="empty card">
    <p class="k">No openly licensed photograph yet</p>
    <p class="muted">Photographs shown here must be CC0, public domain, CC BY or CC BY-SA so they can be shown to everyone. A photograph you add to your own plant stays on your device and in your sync; it is never shown here.</p>
  </div>
{/if}

<style>
  /* A thumbnail the host did not serve: a word in its square, not the browser's broken-image icon (round fifty-two, 6). */
  .ph .nope { display: none; position: absolute; inset: 0; align-items: center; justify-content: center; font-family: var(--ui); font-size: var(--fs-xs); color: var(--ink3); text-align: center; padding: 4px; }
  .ph:global(.failed) img { visibility: hidden; }
  .ph:global(.failed) .nope { display: flex; }
  .hero { margin: 0 0 0.6rem; overflow: hidden; }
  .hero img { width: 100%; max-height: 440px; object-fit: cover; }
  .hero figcaption { padding: 0.45rem 0.8rem; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); grid-auto-flow: dense; gap: 10px; margin-top: 12px; }
  .ph { position: relative; display: block; border-radius: var(--r-card); overflow: hidden; background: var(--sunk); }
  .ph img { display: block; height: 100%; }
  .ph img { width: 100%; aspect-ratio: 1; object-fit: cover; }
  /* Round 159 (the look hand-off's 53): each photograph's tag and its credit on the photograph, always showing (rule 4). */
  .ph .pcap { position: absolute; left: 0; right: 0; bottom: 0; display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 6px; padding: 18px 8px 6px; background: linear-gradient(transparent, rgba(0, 0, 0, 0.72)); color: #fff; font-family: var(--ui); font-size: var(--fs-xs); line-height: 1.3; }
  .ph .tag { padding: 0.05em 0.45em; border-radius: 999px; background: rgba(255, 255, 255, 0.92); color: #1b1d1c; font-weight: 600; }
  .ph .pcr { min-width: 0; overflow-wrap: anywhere; text-shadow: 0 1px 2px rgba(0, 0, 0, 0.6); }
  .ph:global(.failed) .pcap { display: none; }
  /* Round 186 (the review hand-off's 71.8): on a wider screen four across, each row of a kind a whole rectangle. The first
     drawn large beside three in a six-column grid left an L-shaped hole; four a kind stays the owner's (round 136). */
  @media (min-width: 701px) { .grid { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
  .rowhead { margin: 14px 0 0; font-size: var(--fs-xs); letter-spacing: 0.08em; text-transform: uppercase; color: var(--mut); font-weight: 600; }
  .credits { font-size: var(--fs-sm); margin: 0.45rem 0 0; line-height: 1.4; }
  .showall { margin: 10px 0 0; }
  .showall .btn { min-height: var(--tap); }
  .empty { padding: 1rem 1.2rem; }
  .small { font-size: var(--fs-md); }
</style>
