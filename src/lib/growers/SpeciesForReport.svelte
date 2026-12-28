<script lang="ts">
  /**
   * The species a report from memory is on (round 424; the fourth outside review): the site search's own answer, as you
   * type, everyday names and older names too ("jade plant", "christmas cactus"), each row the way to that plant's form.
   * The box took a page's botanical name alone, and told anyone who typed "jade plant" that no species page has the name,
   * which was untrue.
   *
   * Enter goes on only where one species is surely meant: a name typed whole that one species holds, the one species an
   * everyday name leads to, or the only species that answers by its names. Else the rows stay and the line under the box
   * says to choose (rule 3). A search that was refused, was not reached or found nothing says which (rule 2). As in the
   * site's search nothing shaped like one of the collection's plant numbers is sent, nor anything before the collection
   * has opened, while the shape is not known. The rows stand in the page, under the box, not over what follows it.
   */
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { searchCatalogue, plantNumberShaped, type SearchFound } from '$lib/ui/index.svelte';
  import { collection } from '$lib/db/open';
  import { olderNameOf, mergedOf, foundBy, searchedSentence, narrowSentence, limitSentence } from '$lib/ui/ref/searched';
  // The bar's own search box is on every page, and brings these words with it. Named here so that the build keeps them in its
  // file: taken alone they became a file of their own, which every page then sent (284 bytes; /about/how stood at its ceiling).
  import '$lib/browse/SiteSearch.svelte';
  import { everydayHeading, everydayLeads, everydayWords, levelNote } from '$lib/browse/everyday';
  import { everydayName, namesTheHit } from '$core/search';
  import { units } from '$lib/ui/units.svelte';
  import { rowFigures, nativeTo } from '$lib/browse/row-words';

  type Hit = SearchFound[number];
  const ROWS = 6;
  const href = (h: Hit) => `/growers/write?species=${encodeURIComponent(h.slug)}`;
  const fold = (s: string) => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/×/g, ' ').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

  let q = $state('');
  let hits = $state<SearchFound | null>(null);
  /** The words the rows were answered for. */
  let answered = $state<string | null>(null);
  let note = $state<string | null>(null);
  /** The words found nothing: the line has the way to the results page beside it. */
  let none = $state(false);
  let busy = $state(false);
  let active = $state(-1);
  let going = false;
  let asked = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let waiting = $state<string | null>(null);
  $effect(() => { if (waiting !== null && (collection.ready || collection.failed)) { const t = waiting; waiting = null; ask(t); } });

  const rows = $derived<Hit[]>(hits ? hits.slice(0, ROWS) : []);
  const heading = $derived(hits && answered !== null ? everydayHeading(answered, hits, hits) : null);
  const as = $derived(hits && answered !== null ? everydayWords(answered, hits, hits) : null);
  const leads = $derived(hits && answered !== null ? everydayLeads(answered, hits, rows) : []);
  const whole = $derived.by(() => {
    const t = answered === null ? '' : fold(answered);
    if (!t || !hits) return [];
    const own = hits.filter((h) => fold(h.name) === t);
    return own.length ? own : hits.filter((h) => fold(olderNameOf(answered!, h) ?? '') === t || fold(mergedOf(answered!, h) ?? '') === t);
  });
  /** The one species surely meant, or null. */
  const sure = $derived.by((): Hit | null => {
    if (!hits?.length || answered === null) return null;
    if (whole.length) return whole.length === 1 ? whole[0] : null;
    if (leads.length) return leads.length === 1 ? leads[0] : null;
    return hits.length === 1 && !hits.near && !hits.relaxed && !hits.narrow && namesTheHit(answered, hits[0]) ? hits[0] : null;
  });
  /** The plants the writer is asked to choose between, by a name they share: where each grows wild tells them apart (round 431). */
  const between = $derived(whole.length > 1 ? whole : leads.length > 1 ? leads : []);
  /** What a row says beside the botanical name: the English name, why it answers, its figures or its range. */
  const said = (h: Hit) => ({ name: everydayName(as ?? answered ?? q, h) ?? h.common, sub: [foundBy(answered ?? q, h), (between.includes(h) && nativeTo(h)) || rowFigures(h, units.current) || h.family].filter(Boolean).join(' · ') });

  function ask(text: string) {
    const n = ++asked;
    clearTimeout(timer);
    active = -1;
    if (!text.trim()) { hits = null; note = null; none = false; busy = false; waiting = null; answered = null; return; }
    if (!collection.ready && !collection.failed) { waiting = text; busy = true; return; }
    if (plantNumberShaped(text, collection.ready ? collection.scheme : null)) { hits = null; none = false; note = 'Not searched: it is shaped like one of your plant numbers, which stay on this device. A report from memory starts from a plant’s name.'; busy = false; answered = text; return; }
    busy = true;
    timer = setTimeout(async () => {
      const s = await searchCatalogue(text, ROWS);
      if (n !== asked) return;
      const ok = Array.isArray(s);
      hits = ok ? s : null;
      answered = text;
      none = ok && !s.length && !s.narrow;
      note = s === null ? 'The reference could not be reached, so no plants are listed. Try again in a moment.'
        : !ok ? limitSentence(s.limited)
        : s.narrow ? narrowSentence(text)
        : none ? `No name in the reference matches “${text.trim()}”. Botanical names and English names are searched.`
        : whole.length > 1 ? `“${text.trim()}” is a name of more than one species here. Choose the one you mean.`
        : leads.length > 1 && as ? levelNote(as)
        : searchedSentence(text, s, s);
      busy = false;
      if (going) { going = false; go(); }
    }, 120);
  }
  // Words typed before the scripts were ready are searched as the box comes alive (round 437).
  onMount(() => { if (q.trim()) ask(q); });
  function go() {
    if (active >= 0 && rows[active]) return void goto(href(rows[active]));
    if (sure) return void goto(href(sure));
    if (rows.length) { note = note && (whole.length > 1 || leads.length > 1) ? note : 'More than one plant answers. Choose yours in the list.'; if (rows.length === 1) note = 'Is it this one? Choose it in the list to go on.'; }
  }
  /** Enter and the button: the answer to the words in the box is waited for. */
  function submit(e: SubmitEvent) {
    e.preventDefault();
    if (!q.trim()) { hits = null; none = false; note = 'Type the plant’s name, everyday or botanical.'; return; }
    if (active < 0 && (busy || answered !== q)) { going = true; if (!busy) ask(q); return; }
    go();
  }
  function onkeydown(e: KeyboardEvent) {
    if (!rows.length) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); active = (active + 1) % rows.length; }
    else if (e.key === 'ArrowUp') { e.preventDefault(); active = active <= 0 ? rows.length - 1 : active - 1; }
    else if (e.key === 'Escape') { e.preventDefault(); q = ''; ask(''); }
  }
  const status = $derived(busy ? 'Searching' : rows.length ? `${rows.length} plant${rows.length === 1 ? '' : 's'} listed` : '');
</script>

<form class="frommem" id="growers-memory" onsubmit={submit}>
  <label class="field"><span>Or from memory, for a plant you grow or grew: its name, everyday or botanical</span>
    <input id="growers-species" type="text" autocomplete="off" spellcheck="false" enterkeyhint="go" placeholder="Jade plant" bind:value={q}
      role="combobox" aria-autocomplete="list" aria-expanded={rows.length > 0} aria-controls="growers-species-list" aria-activedescendant={active >= 0 ? `growers-sp-${active}` : undefined} aria-describedby={note ? 'growers-species-msg' : undefined}
      oninput={() => { going = false; ask(q); }} {onkeydown} /></label>
  <!-- Design's reply 30: what answers the box stands straight under it, and the button after it, not between the two. -->
  <div class="answers">{#if note}<p class="small" role="status" id="growers-species-msg">{note}{#if none}{' '}<a href="/search?q={encodeURIComponent(answered?.trim() ?? '')}" class="hit">Search for it ›</a>{/if}</p>{/if}
<span class="sr" role="status">{status}</span>
<div id="growers-species-list" class="splist" role="listbox" aria-label="Plants of that name" hidden={!rows.length}>
  {#if heading}<div class="gh small" role="presentation">{heading}</div>{/if}
  {#each rows as h, i (h.slug)}
    {@const s = said(h)}
    <a id="growers-sp-{i}" role="option" aria-selected={i === active} tabindex="-1" href={href(h)} data-slug={h.slug} onmousemove={() => (active = i)}><i>{h.name}</i>{#if s.name || s.sub}<span class="small">{#if s.name}<b>{s.name}</b>{s.sub ? ' · ' : ''}{/if}{s.sub}</span>{/if}</a>
  {/each}
</div></div>
  <button class="btn" type="submit">Go on</button>
</form>

<style>
  .frommem { display: grid; column-gap: 12px; margin: 8px 0; justify-items: start; }
  .frommem .field, .answers { width: 100%; min-width: 0; margin: 0; }
  .answers p { margin: 8px 0 0; }
  .frommem .btn { min-height: 48px; margin-top: 8px; }
  /* Wide, the button stands beside the box, on its line; the answers under both. */
  @media (min-width: 480px) {
    .frommem { grid-template-columns: minmax(0, 1fr) auto; align-items: end; }
    .frommem .field { grid-area: 1 / 1; }
    .frommem .btn { grid-area: 1 / 2; margin-top: 0; }
    .answers { grid-area: 2 / 1 / auto / span 2; }
  }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
  .splist { border: 1px solid var(--rule); border-radius: var(--r-sm); margin: 6px 0 0; padding: 4px 0; }
  .splist[hidden] { display: none; }
  .gh { padding: 4px 12px 2px; font-weight: 600; color: var(--ink3); }
  .splist a { display: grid; gap: 1px; align-content: center; min-height: 44px; padding: 6px 12px; color: var(--ink); text-decoration: none; overflow-wrap: anywhere; }
  .splist a[aria-selected='true'] { background: var(--rule2, var(--rule)); }
  .splist i { font-family: var(--serif); }
  .splist span { color: var(--ink2); }
</style>
