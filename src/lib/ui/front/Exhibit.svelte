<script lang="ts">
  /**
   * The front page's plant (round 360; Welwitschia every day since round 371): the site's one worked example, every figure and word read from that species' record by the
   * server (`$lib/server/todays-plant`), so nothing here can disagree with its page.
   */
  import SpeciesName from '$lib/ui/SpeciesName.svelte';
  import Placeholder from '$lib/ui/Placeholder.svelte';
  import { failedBeforeHydration } from '$lib/ui/ref/failed';
  import { markWords } from '$lib/ui/ref/photos';
  import { temp, rain } from '$core/units';
  import { rainTail } from '$core/rain-note';
  import { units } from '$lib/ui/units.svelte';
  import YearChart from './YearChart.svelte';
  import type { Today } from '$lib/server/todays-plant';
  let { today, withClimate }: { today: Today; withClimate: number } = $props();
  const n = (x: number) => x.toLocaleString('en-US');
  const t = (c: number) => temp(c, units.current, 1).replace(/^-/, '−');
  const at = $derived(`/species/${today.slug}`);
  const day = $derived(`${Number(today.date.slice(8, 10))} ${today.month}`);
  /**
   * The season's phrase as this card says it (round 371; the Reviewer's words): the page's row says "No rainy season read",
   * which a first reader cannot place. The reason is said, then the cooler months; since
   * round 412 by what the rule asks: "under 120 mm" beside the plant's own 78 mm read as another figure of it. Round 433 (an outside
   * review): the sentence says it plainly, and the rule stands by the rain figure alone.
   */
  const none = $derived(/^No rainy season read(?:; the cooler months are (.+)|, and an even temperature)$/.exec(today.year ?? ''));
  const cooler = $derived(none?.[1] ? `The cooler months are ${none[1]}` : 'The temperature is even');
  const year = $derived(none ? `${rain(today.rainMm, units.current)} of rain in an average year${rainTail(today.rainHigh)}, too little for the site to name a rainy season. ${cooler}` : today.year);
  const rule = $derived(none ? `A rainy season is named from ${rain(120, units.current)}${today.turn ? `. ${cooler}` : ''} · ` : today.turn && year ? `${year} · ` : '');
  /** The front page's own plant (round 371), or the day's standing in for it. */
  const chosen = $derived(today.chosen);
  const mark = $derived(markWords(today.photo));
  let failed = $state(false);
</script>

<section class="exhibit" id="front-today" aria-labelledby="front-today-h">
  <div class="top">
    <div class="shot">
      <a class="ph" href={at} tabindex="-1" aria-hidden="true">{#if failed}<Placeholder name={today.name} caption="photograph did not load" />{:else}<img src={today.photo.src} alt="" width="500" height="333" use:failedBeforeHydration={() => (failed = true)} />{/if}</a>
      <p class="cred" class:gone={failed}>Photograph: {#if mark}<span id="today-photo-mark">{mark.charAt(0).toUpperCase()}{mark.slice(1)}.</span>{' '}{/if}{today.photo.who}{#if today.photo.lic}, {#if today.photo.licHref}<a class="hit" href={today.photo.licHref} rel="license noopener" id="today-photo-licence">{today.photo.lic}</a>{:else}{today.photo.lic}{/if}{/if}, via {#if today.photo.href}<a class="hit" href={today.photo.href} rel="noopener" id="today-photo-source">{today.photo.via}</a>{:else}{today.photo.via}{/if}.</p>
    </div>
    <div class="who">
      <p class="sechead kick">{chosen ? 'From the reference' : "Today's plant"}<span class="dot">{' · '}</span><span class="day">{day}</span></p>
      <h2 id="front-today-h"><a href={at}><SpeciesName name={today.name} /></a></h2>
      {#if today.common}<p class="cn">{today.common}</p>{/if}
      {#if today.turn}<p class="now">This month where it grows wild: {today.turn}.</p>{:else if year}<p class="now">{year}.</p>{/if}
    </div>
  </div>
  <YearChart months={today.months} />
  <ul class="figs" id="front-figs">
    <li class="heat"><b>{t(today.highC)}, a typical {today.month} day's high</b><span>median across the {n(today.places)} grid cell{today.places === 1 ? '' : 's'} it grows wild in · CHELSA, 1981 to 2010</span></li>
    <li class="cold"><b>{t(today.low.c)}, the coldest night on record{today.low.note ? `, ${today.low.note}` : ''}</b><span>in {today.low.year}, the lowest of {today.years} years of modelled nights at one typical spot · NASA POWER</span></li>
    <li class="rain"><b>{rain(today.rainMm, units.current)} of rain in an average year{rainTail(today.rainHigh)}</b><span>{rule}{today.rainAcross ? 'median across its range' : "the months' medians added"} · CHELSA 1981–2010</span></li>
  </ul>
  <p class="know"><b>How we know:</b> {today.read != null ? `${n(today.read)} published record${today.read === 1 ? '' : 's'} read` : 'Published records'} → {n(today.kept)} {today.wild ? 'wild ' : ''}spot{today.kept === 1 ? '' : 's'} kept{today.wild ? " inside Kew's native range" : ''}, in {n(today.places)} grid cell{today.places === 1 ? '' : 's'} → the climate there → this chart</p>
  <p class="all">Every plant with a habitat climate has a page like this: {n(withClimate)} so far.</p>
  <p class="open"><a class="hit" href={at}>Open this one →</a></p>
</section>

<style>
  .exhibit { margin: 16px 0 0; padding: 14px; border: 1px solid var(--ink); border-radius: var(--r-card); background: var(--card-bg); }
  /* Round 371 (Design's reply 7): the photograph at 3:2, its room kept before it comes: across the card's top on a phone, at
     the head's left on a wide screen, its credit under it. */
  .shot { margin: -14px -14px 10px; }
  .ph { display: block; aspect-ratio: 3 / 2; border-radius: calc(var(--r-card) - 1px) calc(var(--r-card) - 1px) 0 0; overflow: hidden; background: var(--sunk); }
  img { display: block; width: 100%; height: 100%; object-fit: cover; }
  p, h2 { margin: 0; }
  .kick { font-size: 0.6875rem; letter-spacing: 0; text-transform: none; } /* round 417: with its day it is more than two words */
  h2 { font-family: var(--serif); font-weight: 400; font-size: 1.5rem; line-height: 1.2; overflow-wrap: anywhere; }
  h2 a { display: inline-flex; align-items: center; min-height: var(--tap); color: var(--ink); text-decoration: none; }
  h2 a:hover { text-decoration: underline; }
  .cn { color: var(--ink2); }
  .now { margin: 10px 0 12px; font-size: var(--fs-md); line-height: 1.45; }
  .figs { list-style: none; margin: 12px 0; padding: 0; display: grid; gap: 8px; }
  .figs li { border-left: 3px solid var(--c); padding-left: 10px; }
  .figs .heat { --c: var(--m-heat); }
  .figs .cold { --c: var(--m-cold); }
  .figs .rain { --c: var(--m-rain); }
  .figs b { display: block; font-weight: 600; line-height: 1.35; }
  .figs span { display: block; font-size: var(--fs-xs); line-height: 1.4; color: var(--mut); }
  .know { padding: 8px 12px; border-radius: var(--r-ctl); background: var(--sunk); font-size: var(--fs-sm); line-height: 1.45; }
  .all { margin-top: 10px; font-size: var(--fs-sm); color: var(--ink2); }
  .open { margin-top: 6px; font-weight: 600; }
  .cred { margin: 6px 14px 0; font-size: var(--fs-xs); color: var(--mut); overflow-wrap: anywhere; }
  .cred.gone { visibility: hidden; }
  /* On narrower phones the day has its own line, in every face (round 371: up to 379 px, "From the reference" being the longer). */
  @media (max-width: 379px) { .kick .dot { display: none; } .kick .day { display: block; } }
  @media (min-width: 900px) {
    .exhibit { margin: 28px 0 0; padding: 16px 18px; }
    .top { display: grid; grid-template-columns: 200px minmax(0, 1fr); gap: 16px; align-items: start; }
    .shot { margin: 0; }
    .ph { border-radius: var(--r-ctl); }
    .cred { margin: 4px 0 0; }
    /* Round 372 (Design's reply 9): the year's sentence beside the photograph, under the name; the day on its own line, which broke inside itself. */
    .kick .dot { display: none; }
    .kick .day { display: block; }
    .now { margin: 6px 0 0; font-size: var(--fs-sm); }
    .top { margin-bottom: 12px; }
    /* Round 433: the rain's rule is a line more, and the card still ends on a 1280 by 800 px first screen (r360b 1). */
    .figs { margin: 8px 0; gap: 6px; }
  }
</style>
