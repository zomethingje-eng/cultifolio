<script lang="ts">
  /**
   * A species page's photograph opened in place (round 381; Design's reply 14, 4): larger and whole, in the sheet the six
   * figures use, with its credit, its licence and a link to its source always under it (rule 4). A tap left the site for the
   * source's page until then. Previous and Next go through the page's photographs, the arrow keys and a swipe too; Escape,
   * Back and the × close it, and the focus returns to the photograph pressed (Sheet.svelte, back-layer.svelte.ts).
   *
   * Its size is one the site already holds: the lead's own srcset, any other photograph its kept thumbnail (500 px, GBIF's
   * 400), which the gallery cuts square and this shows whole (img-wanted.ts lists no larger copy of it). It says nothing of
   * where the photograph was taken: the page does not either.
   */
  import type { Photo } from '$dossier/schema';
  import { imgSrcset, imgUrl, leadImgUrl, LEAD_PHONE_Q80 } from '$core/img';
  import { ownSize, photoOf, shownAt, srcsetOf } from '$dossier/photo-size';
  import { leadQ80 } from '$dossier/img-wanted';
  import { heroOf } from '$dossier/dedupe';
  import Sheet from '$lib/ui/kit/Sheet.svelte';
  import { backLayer } from '$lib/ui/back-layer.svelte';
  import { creditParts, licenceLink } from './head';
  import { markWords } from './photos';
  let { photos, at, name, back, ontell, onclose }: { photos: Photo[]; at: Photo; name: string; /** the photograph pressed, where the focus returns */ back: HTMLElement | null; /** Round 440 (Design's reply 36): the page's form for a problem, given this photograph; none while the editor's desk is closed. */ ontell?: (p: Photo) => void; onclose: () => void } = $props();

  let open = $state(true);
  // Kept from the start: the page lets go of the photograph as the sheet closes, before the focus is given back. WebKit
  // does not focus a link that is pressed, so nothing else would return it there.
  // svelte-ignore state_referenced_locally
  const pressed = back;
  backLayer('species-photo', () => open, () => (open = false));
  // svelte-ignore state_referenced_locally
  let i = $state(Math.max(0, photos.indexOf(at))); // where it opened; the buttons move it from then on
  const p = $derived(photos[i]);
  const hero = $derived(heroOf(photos));
  const heroSrc = $derived(hero ? shownAt(hero) : undefined);
  const alt = $derived(`${name}, photograph ${i + 1} of ${photos.length}`);
  const c = $derived(creditParts(p));
  const lic = $derived(licenceLink(p));
  const site = $derived(p.src === 'inat' ? 'iNaturalist' : p.src === 'commons' ? 'Wikimedia Commons' : p.src === 'gbif' ? 'GBIF' : 'its source');
  /** Round 454: what a paper's picture says under its credit: which picture of which paper, the paper's name for the plant, and what it says of the plant shown. */
  const from = $derived(p.paper ? `${p.paper.cut[0].toUpperCase()}${p.paper.cut.slice(1)} of “${p.paper.title.replace(/\.$/, '')}”${/^one /.test(p.paper.cut) ? ', cut out by this site' : ''}.${p.paper.as ? ` The paper calls the plant ${p.paper.as}.` : ''}${p.paper.counted ? ` The paper counts it as ${p.paper.counted}; Kew keeps it apart.` : ''}${p.paper.taxon ? ` The picture is of ${p.paper.taxon}.` : ''}${p.paper.note ? ` ${p.paper.note}` : ''}${p.paper.shown ? ` The plant shown is ${p.paper.shown}.` : ''}${p.paper.unplaced ? ' The paper does not say where this plant grew.' : ''}` : '');
  const own = $derived(ownSize(p));
  let failed = $state(false);

  const go = (n: number) => { failed = false; i = (i + n + photos.length) % photos.length; };
  const key = (e: KeyboardEvent) => {
    if (photos.length < 2 || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowRight') go(1);
    else if (e.key === 'ArrowLeft') go(-1);
  };
  let x0 = 0, y0 = 0;
  const down = (e: TouchEvent) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; };
  const up = (e: TouchEvent) => {
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    if (photos.length > 1 && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
  };
</script>

<svelte:window onkeydown={key} />

<Sheet bind:open id="photo-sheet" title={name} refocus={() => pressed} {onclose}>
  <figure class:paper={!!from}>
    <!-- The box keeps its size from photograph to photograph, so the buttons under it stay under the finger. -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="pic" ontouchstart={down} ontouchend={up}>
      {#if failed}<span class="nope">This photograph did not load.</span>
      {:else}{#key p}
        {#if p === hero}<img src={leadImgUrl(photoOf(p, 'large'))} srcset={imgSrcset(srcsetOf(heroSrc!, ['medium', 'large']), new Set(leadQ80(p, LEAD_PHONE_Q80)))} sizes="(max-width: 700px) 100vw, 436px" {alt} style:max-width={own?.w} style:max-height={own?.h} onerror={() => (failed = true)} />
        {:else}<img src={imgUrl(p.thumb)} {alt} style:max-width={own?.w} style:max-height={own?.h} onerror={() => (failed = true)} />{/if}
      {/key}{/if}
    </div>
    {#if photos.length > 1}
      <div class="nav"><button type="button" class="btn small" onclick={() => go(-1)}>‹ Previous</button><span role="status"><span class="vh">Photograph</span>{' '}{i + 1} of {photos.length}</span><button type="button" class="btn small" onclick={() => go(1)}>Next ›</button></div>
    {/if}
    <figcaption>
      <p id="photo-sheet-credit">{c.whoAlone}{#if c.lic}{' · '}{#if lic}<a href={lic.href} rel="noopener">{lic.label}</a>{:else}{c.lic}{/if}{/if}{c.disagree ? "; the author's line names another licence" : ''}{markWords(p) ? ` · ${markWords(p)}` : ''}{#if p.observedOn}{' · '}<span class="nobr">observed {p.observedOn}</span>{/if}</p>
      {#if from}<p id="photo-sheet-paper">{from}</p>{/if}
      <p class="ways"><a class="src" href={p.page ?? p.url} rel="noopener">{p.src === 'paper' ? 'Read the paper' : `See it at ${site}`}</a>{#if ontell}{' '}<a class="tell" id="photo-tell" href="#page-problem" onclick={() => ontell(p)}>Is this the wrong plant? Tell us</a>{/if}</p>
    </figcaption>
  </figure>
</Sheet>

<style>
  figure { margin: 0; }
  /* What the sheet holds besides (its head, the buttons, the credit and the link) keeps its room, so the credit is on the
     screen with the photograph. */
  .pic { display: flex; align-items: center; justify-content: center; height: clamp(160px, calc(88dvh - 312px), 480px); border-radius: var(--r-card); overflow: hidden; background: var(--sunk); touch-action: pan-y pinch-zoom; }
  @media (min-width: 700px) { .pic { height: clamp(160px, calc(80dvh - 292px), 480px); } }
  /* Round 454: a paper's picture has its paper named under the credit, so the picture gives up that room. */
  .paper .pic { height: clamp(160px, calc(88dvh - 400px), 480px); }
  @media (min-width: 700px) { .paper .pic { height: clamp(160px, calc(80dvh - 372px), 480px); } }
  .pic img { max-width: 100%; max-height: 100%; width: 100%; height: 100%; object-fit: contain; }
  .nope { padding: 12px; font-size: var(--fs-md); color: var(--ink2); }
  .nav { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: 10px; font-size: var(--fs-md); color: var(--ink2); font-variant-numeric: var(--figs); }
  .nav .btn { min-height: var(--tap, 44px); }
  figcaption { margin-top: 10px; font-size: var(--fs-md); line-height: 1.45; color: var(--ink2); }
  figcaption p { margin: 0; overflow-wrap: anywhere; }
  /* Room for a credit of three lines whatever this one takes: the sheet stands on the screen's foot on a phone, so one line
     more moved the buttons under the finger. */
  #photo-sheet-credit { min-height: 4.35em; }
  .src { display: inline-flex; align-items: center; min-height: var(--tap, 44px); font-weight: 600; }
  .ways { display: flex; flex-wrap: wrap; gap: 0 18px; }
  .tell { display: inline-flex; align-items: center; min-height: var(--tap, 44px); font-size: var(--fs-sm); }
  .nobr { white-space: nowrap; }
  .vh { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
</style>
