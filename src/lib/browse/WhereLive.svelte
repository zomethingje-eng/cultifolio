<script lang="ts">
  /**
   * Round 415 (Design's reply 25): "Native where you live", the first thing on the Regions page. A box matched as the reader
   * types, in this browser alone; under it the same choice as a list, a country and then its states. Without scripts the box
   * is a form the server answers (`?where=`) and the list is links. Nothing is guessed and nothing typed is kept.
   * Round 469 (the owner typed a ZIP code first): a town or a postal code, looked up on a press (`/api/place`), each place with the
   * region it is in, found on the device.
   */
  import { onMount, tick } from 'svelte';
  import { afterNavigate, goto } from '$app/navigation';
  import { regionsTyped } from '$core/region-names';
  import { isPostalCode, type Place } from '$lib/weather/place';
  import type { Found, LiveRow } from './where-live';
  interface CountryLine { name: string; n: number; href: string; said: string; rest: Array<{ code: string; label: string; slug: string; n: number; part: string }>; parts: Array<{ code: string; label: string; slug: string; n: number }> }
  let { regions, countryN, countries, asked, found, near }: { regions: Record<string, number>; countryN: Record<string, number>; countries: CountryLine[]; asked: string; found: LiveRow[]; near: boolean } = $props();
  const fmt = (n: number) => n.toLocaleString('en-GB');
  // svelte-ignore state_referenced_locally
  let typed = $state(asked);
  let input = $state<HTMLInputElement | null>(null);
  let mod = $state<typeof import('./where-live') | null>(null);
  const load = () => (mod ? Promise.resolve() : import('./where-live').then((m) => void (mod = m), () => {}));
  const word = $derived(typed.trim());
  const live = $derived(mod && word.length >= 2 ? mod.liveRows(word, { region: (c) => regions[c] ?? 0, country: (c) => countryN[c] ?? 0 }) : null);
  /** What the server answered for the word asked, until the names have arrived; after, where no name begins so (the near spellings). */
  const rows = $derived(live?.rows.length ? live.rows : word === asked ? found : []);
  const nearly = $derived(near && word === asked && rows === found);
  const code = $derived(isPostalCode(word));
  const none = $derived(!code && !!word && !rows.length && (word === asked || (!!live && word.length >= 3)));
  /** The town or postal code looked up last, what was found, and what went wrong; gone as another word is typed. */
  let look = $state<{ for: string; busy: boolean; rows: Found[]; credit: string; msg: string } | null>(null);
  const looked = $derived(look && look.for === word ? look : null);
  async function town() {
    const q = word;
    look = { for: q, busy: true, rows: [], credit: '', msg: '' };
    const end = (x: Partial<NonNullable<typeof look>>) => { if (look?.for === q) look = { ...look, busy: false, ...x }; };
    try {
      const [r, { foundRows }, { regionAt }] = await Promise.all([fetch(`/api/place?q=${encodeURIComponent(q)}`), import('./where-live'), import('$lib/where/region-at')]);
      const j = (await r.json().catch(() => null)) as { places?: Place[]; credit?: string; error?: string } | null;
      if (!r.ok || !j?.places) return end({ msg: `${j?.error ? `${j.error[0].toUpperCase()}${j.error.slice(1)}` : 'The place search did not answer'}. Try again, or type the state or country.` });
      const found = foundRows(await Promise.all(j.places.map(async (p) => ({ name: p.name, at: await regionAt(p.lat, p.lon) }))), (c) => regions[c] ?? 0);
      if (!found.length) return end({ msg: `No place found for “${q}”. Try the nearest town, or type the state or country.` });
      if (found.length === 1 && look?.for === q) { end({ rows: found, credit: j.credit ?? '' }); return void goto(found[0].href); }
      end({ rows: found, credit: j.credit ?? '' });
    } catch { end({ msg: 'The place search did not answer. Try again, or type the state or country.' }); }
  }
  let on = $state(false);
  onMount(() => { on = true; if (input?.value && input.value !== typed) typed = input.value; if (typed) void load(); if (asked && isPostalCode(asked) && typed.trim() === asked) void town(); });
  /** The cursor in the box for a reader who came by a link to it, after SvelteKit has gone to the address's part (a timer of its own, set just before). */
  afterNavigate(({ to }) => { if (to?.url.hash === '#where') setTimeout(() => input?.focus({ preventScroll: true })); });
  /** Enter opens the place where the word names one; where it names several the reader says which. */
  let tried = false;
  function go(e: SubmitEvent) {
    // Go pressed before the names have come: read with them, once; where they do not come, the server reads the word.
    if (!mod && !code && !tried) { e.preventDefault(); const f = e.currentTarget as HTMLFormElement; tried = true; void load().then(tick).then(() => f.requestSubmit()); return; }
    if (code || (word.length > 1 && word === asked && !rows.length)) { e.preventDefault(); if (!looked?.busy) void town(); return; }
    if (!live?.rows.length) { // a town, unless a name is spelt nearly so: the server reads a typing error
      if (!mod || word.length < 2 || mod.nearRows(word, { region: () => 0, country: () => 0 }, regionsTyped).length) return;
      e.preventDefault();
      if (!looked?.busy) void town();
      return;
    }
    e.preventDefault();
    if (live.one) void goto(live.one.href);
    else document.querySelector<HTMLElement>('#where-rows a')?.focus();
  }
</script>

<section class="where" id="where" aria-labelledby="where-h">
  <h2 id="where-h" class="sec">Native where you live</h2>
  <form method="get" action="/region" onsubmit={go}>
    <label for="where-q">Your town, postal code, state or country</label>
    <span class="line"><input id="where-q" name="where" type="search" class="searchbar" bind:this={input} bind:value={typed} onfocus={() => void load()} oninput={() => void load()} autocomplete="off" autocapitalize="words" spellcheck="false" maxlength="80" enterkeyhint="go" aria-describedby="where-note" /><button class="btn" type="submit">Go</button></span>
  </form>
  <p class="status" role="status">{#if looked}{looked.busy ? 'Looking it up…' : looked.msg || `${looked.rows.length} places. Choose yours:`}{:else if code}{on ? 'Press Go to look up this postal code.' : 'A postal code needs JavaScript here. Type the state or country.'}{:else if none}{live && word !== asked ? 'No state or country of that name. Press Go to look for a town.' : word.length < 3 ? 'Two letters can mean more than one place. Write the name out.' : `Kew counts no country or region of that name. ${on ? 'Press Go to look for a town, or try the country.' : 'Try a wider one, such as the country.'}`}{:else if nearly}No name is spelt so. {rows.length === 1 ? 'One is' : `${rows.length} are`} spelt nearly so:{:else if word && rows.length}<span class="vh">{rows.length === 1 ? '1 match' : `${rows.length} matches`}</span>{/if}</p>
  {#if looked?.rows.length}
    <ul class="rows plain" id="where-found">
      {#each looked.rows as x, i (i)}<li><a href={x.href}><span class="nm">{x.place}</span>{' '}<span class="sd own">{x.region} · {x.n ? `${fmt(x.n)} species` : 'none here'}</span></a></li>{/each}
    </ul>
    {#if code}<p class="note">Not here? Add the country, as in “{word}, Australia”.</p>{/if}
    <p class="note">{looked.credit}.</p>
  {:else if rows.length}
    <ul class="rows plain" id="where-rows">
      {#each rows as x (x.href)}<li><a href={x.href}><span class="nm">{x.label}</span>{#if x.said}{' '}<span class="sd">{x.said}</span>{/if}</a> <span class="n">{x.n ? `${fmt(x.n)} species` : 'none here'}</span></li>{/each}
    </ul>
  {/if}
  {#if rows.length && !looked && !live?.one && word.length > 2}<p class="note"><button class="linkish" type="button" id="where-town" onclick={() => void town()}>Look for a town called “{word}”</button></p>{/if}
  {#if live?.more}<p class="note">{live.more} more. Type another letter to narrow them.</p>{/if}
  <p class="note" id="where-note">The site does not guess where you are. A town or postal code goes to OpenStreetMap’s search when you press Go; a state or country does not.</p>
  <details class="wherelist">
    <summary>Or choose from a list of countries</summary>
    <p class="note">Kew counts the larger countries by state, province or region, and some small ones together. The number is the species in this reference that are native there.</p>
    <ul class="countries plain">
      {#each countries as x (x.name)}
        <li>{#if x.parts.length}<details class="wherein"><summary>{x.name} <span class="n">{fmt(x.n)}</span></summary>
            <ul class="plain">
              <li><a href={x.href}>{x.said ? x.said[0].toUpperCase() + x.said.slice(1) : 'The whole of it'}</a> <span class="n">{fmt(x.n)}</span></li>
              {#each x.parts as p (p.code)}<li><a href="/region/{p.slug}">{p.label}</a> <span class="n">{p.n ? fmt(p.n) : 'none here'}</span></li>{/each}
              {#each x.rest as o (o.code)}<li><a href="/region/{o.slug}">{o.label} <span class="sd">takes in {o.part}</span></a> <span class="n">{fmt(o.n)}</span></li>{/each}
            </ul></details>
          {:else}<a href={x.href}>{x.name}{#if x.said}{' '}<span class="sd">{x.said}</span>{/if}</a> <span class="n">{fmt(x.n)}</span>{/if}</li>
      {/each}
    </ul>
  </details>
</section>

<style>
  .where { margin: 14px 0 22px; }
  .sec { margin: 0 0 8px; }
  label { display: block; font-size: var(--fs-ui); color: var(--ink2); margin-bottom: 4px; }
  .line { display: flex; gap: 8px; max-width: 34rem; }
  .line input { flex: 1; min-width: 0; min-height: var(--tap); font-size: 1rem; }
  .status { margin: 0; font-size: var(--fs-ui); color: var(--ink2); }
  .status:not(:empty) { margin-top: 8px; }
  .status:has(.vh) { margin: 0; }
  .vh { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  ul { list-style: none; margin: 0; padding: 0; }
  .rows { margin-top: 8px; max-width: 34rem; border: 1px solid var(--rule); border-radius: var(--r-card); background: var(--card-bg); overflow: hidden; }
  .rows li { display: flex; align-items: center; gap: 8px; padding: 0 14px 0 0; }
  .rows li + li { border-top: 1px solid var(--rule2); }
  .rows a { flex: 1; min-width: 0; min-height: var(--tap); box-sizing: border-box; padding: 8px 0 8px 14px; display: flex; flex-wrap: wrap; align-items: baseline; align-content: center; gap: 0 8px; }
  .nm { font-weight: 600; }
  .sd, .n { color: var(--mut); font-size: var(--fs-sm); }
  .own { flex-basis: 100%; }
  .n { font-variant-numeric: tabular-nums lining-nums; white-space: nowrap; }
  .note { margin: 8px 0 0; font-size: var(--fs-sm); color: var(--mut); max-width: 80ch; }
  .wherelist { margin-top: 6px; }
  .wherelist > summary { display: flex; align-items: center; gap: 8px; width: fit-content; color: var(--link); font-size: var(--fs-ui); list-style: none; }
  .wherelist > summary::-webkit-details-marker { display: none; }
  .countries { columns: 4 220px; column-gap: 32px; margin-top: 8px; font-size: var(--fs-ui); }
  .countries li { border-top: 1px solid var(--rule2); break-inside: avoid; }
  .countries li:not(:has(details)) { display: flex; gap: 8px; align-items: center; min-height: 32px; }
  .countries li a { flex: 1; min-width: 0; }
  .wherein > summary { display: flex; align-items: center; gap: 8px; min-height: 32px; list-style: none; }
  .wherein > summary::-webkit-details-marker { display: none; }
  .wherelist > summary::before, .wherein > summary::before { content: '›'; content: '›' / ''; color: var(--accent); font-weight: 600; }
  .wherelist[open] > summary::before, .wherein[open] > summary::before { transform: rotate(90deg); }
  .wherein > summary .n { margin-left: auto; }
  .wherein > ul { padding-left: 16px; }
  @media (max-width: 899px), (pointer: coarse) { .countries li:not(:has(details)), .wherein > summary { min-height: var(--tap); } .countries li:not(:has(details)) a { min-height: var(--tap); display: flex; flex-wrap: wrap; align-items: center; gap: 0 8px; } }
</style>
