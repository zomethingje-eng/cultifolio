<script lang="ts">
  import PlantName from '$lib/ui/PlantName.svelte';
  import { app } from '$lib/ui/started';
  import { imgUrl, imgHosts } from '$core/img';
  import Placeholder from '$lib/ui/Placeholder.svelte';
  import SpeciesName from '$lib/ui/SpeciesName.svelte';
  import Term from '$lib/ui/ref/Term.svelte';
  import { goto, replaceState, afterNavigate } from '$app/navigation';
  import { browser } from '$app/environment';
  import { page } from '$app/state';
  import { accNo } from '$lib/db/types';
  import SiteSearch from '$lib/browse/SiteSearch.svelte';
  import type { PageId } from '$core/page-id';
  import { photoAt } from '$dossier/photo-size';
  import { entriesFor, searchCatalogue, catalogueRows, plantNumberShaped, gbifNamedOr, isUnreached, type Found, type SearchRegion, type SearchHeld } from '$lib/ui/index.svelte';
  import { fillBefore } from '$lib/ui/fill';
  import PageHead from '$lib/ui/PageHead.svelte';
  import ToggleGroup from '$lib/ui/ToggleGroup.svelte';
  import { collection } from '$lib/db/open';
  import { onMount, tick, untrack } from 'svelte';
  import { prefs } from '$lib/ui/prefs.svelte';
  import { slugify, speciesSlug, genusOf, withoutSign } from '$core/names';
  import { groupFor } from '$core/regions';
  import type { MySpecies } from '$lib/db/species-list';
  import RefPhotoOffer from '$lib/ui/RefPhotoOffer.svelte';
  import { failedBeforeHydration } from '$lib/ui/ref/failed';
  import { tileCredit, OG_ALT } from '$lib/ui/ref/head';
  import { SITE_SHORT, SITE_TITLE, SEARCH_PLACEHOLDER } from '$lib/ui/site-words';
  import { limitSentence, searchedSentence, narrowSentence, countSentence, moreOf, regionSentence, olderNameOf, homonymOf, mergedOf, mergedSentence, gbifNameWords, isGbifName, SEARCH_PAGE, SEARCH_MORE, type SearchedAnswer } from '$lib/ui/ref/searched';
  import { plantHref } from '$lib/db/links';
  import { site } from '$lib/ui/site.svelte';
  import { PAGE_IN_DEMO } from '$lib/db/demo';
  import { addLeavesExample, enterExample, notEnteredWords, type NotEntered } from '$lib/ui/grow/example.svelte';
  import { units } from '$lib/ui/units.svelte';
  import { markWords } from '$lib/ui/ref/photos';
  import HabitatLine from '$lib/ui/ref/HabitatLine.svelte';
  import YearStrip from '$lib/ui/ref/YearStrip.svelte';
  import { myMonthsShift } from '$lib/climate/my-months';
  import { readerLat as readerLatOf } from '$lib/ui/ref/reader-lat.svelte';
  import { previewOf } from '$lib/ui/front-plants';
  import { pairHref, PAIR_ROWS } from '$lib/ui/front-pair';
  import { temp, rain } from '$core/units';
  import { dayWords } from '$lib/ui/ref/lead-figure';
  import { sourceLineOf, sourceLineText, sourceLinesOf } from '$lib/ui/ref/source-line';
  import { kindToSay, olderWords, type OlderKind } from '$lib/ui/ref/older-kind';
  import PinnedViews from '$lib/browse/PinnedViews.svelte';
  let { data } = $props();
  /**
   * What changed lately (round eighty-seven): the newest lines of the rounds' records, as /changes gives them, from the
   * changelog's own module (`changedLately`, $lib/changes/rounds), never lines written here; read by the page's server
   * load since round 208, so the whole changelog is not in a visitor's first download.
   */
  const lately = $derived(data.lately);
  /** The browse pages and the changes page, linked where they are in the build; the catalogue's groupings until then. */
  const ROUTES = import.meta.glob(['/src/routes/region/+page.svelte', '/src/routes/family/+page.svelte', '/src/routes/genus/+page.svelte', '/src/routes/browse/+page.svelte', '/src/routes/changes/+page.svelte', '/src/routes/views/+page.svelte']);
  const has = (r: string) => `/src/routes${r}/+page.svelte` in ROUTES;
  /**
   * The Browse table (round eighty-seven; the review of stage 1, B1 and B2): the browse pages where the corpus has their
   * table (`data.groups`), each with the count its own page lists, in plain words; there was "By region: on a map, 3
   * regions", where /region has no map (the map is stage 2) and lists 14 on the fixture, the 3 being the old catalogue's
   * origin groups. Where the corpus has no table (`data.catalogueGroups`), every browse page is a 503, and the rows are the
   * catalogue's own groupings with their counts. "Grown by someone" says "not counted" where the reference counts none.
   */
  const browseRows = $derived.by(() => {
    const g = data.groups, cg = data.catalogueGroups;
    if (g && has('/region')) return [
      // Round 194 (72.17): the rows in plain words; each page they open names its source (TDWG's regions on /region).
      { label: 'By country or region', note: 'continent by continent', n: g.regions, href: '/region' },
      { label: 'By family', note: 'every family in the reference', n: g.families, href: '/family' },
      { label: 'By genus', note: 'A to Z, the genera of two species or more', n: g.genera, href: '/genus' },
      // The browse page's own filter (round eighty-seven, C1): the species iNaturalist holds observations of in cultivation.
      // Not counted at all is said, with no number (never 0); counted for some, how many are not.
      ...(has('/browse') ? [{ label: 'Recorded in cultivation (iNaturalist)', note: g.grownUncounted ? 'not counted in this build' : g.grownNotCounted ? `species observed in cultivation; ${fmtN(g.grownNotCounted)} not counted` : 'species observed in cultivation', n: g.grown, href: '/browse?grown=1' }] : []),
      // Round 250 (the second review's 89): the ready-made views, each a browse address named by its rule.
      ...(has('/views') ? [{ label: 'Ready-made views', note: 'filtered lists, each named for the rule that makes it', n: data.viewsCount ?? null, href: '/views' }] : []),
    ];
    if (cg) return [
      { label: 'By region of origin', note: "the reference's groups of origins", n: cg.origins, href: '/?by=origin' },
      { label: 'By family', note: "the reference's families", n: cg.families, href: '/?by=family' },
      { label: 'By genus', note: "the reference's genera", n: cg.genera, href: '/?by=genus' }
    ];
    return [];
  });
  const lead = $derived(data.lead ?? null);
  /** Round 194 (72.19): the lead photograph's mark in the species page's own words (`markWords`), as a sentence. */
  const markSay = (captive: boolean | null) => { const w = markWords({ captive }); return `${w.charAt(0).toUpperCase()}${w.slice(1)}.`; };
  // The search lives in the URL (?q=) so the back button and a shared link bring it back; the server ignores it.
  let q = $state(browser ? (new URLSearchParams(location.search).get('q') ?? '') : '');
  /**
   * The text sent to the catalogue on purpose (round eighty-one; review-w 1, review-p 1 and 4): a search opened by its
   * address, which only the catalogue's view writes (a reload, a shared link, Back), or one taken there by "Search the
   * whole catalogue". It is searched as it is, whatever the collection holds and before the collection has opened.
   */
  // svelte-ignore state_referenced_locally
  let sent = $state(q.trim());
  /**
   * SvelteKit's router is up: the address is written only then (round eighty-one; review-w 1, review-p 4). Written at the
   * first render, before hydration had finished, `replaceState` threw ("reading '$set'"), the page said nothing in the
   * reference matched, and its effects never ran again: a reloaded or shared `/?q=` stopped the search until `/` was
   * loaded fresh. `afterNavigate` runs once the router has the page, and the effect then runs after it.
   */
  let routerUp = $state(false);
  // Only on the catalogue view: on "Your species" the box searches your own plants and species, and what is typed there
  // (a number, a field number, a name as received) is the collection's, so it goes neither to the URL nor to the server (round forty, R2-1).
  // While the collection is still opening the view is not known, and the address keeps what it has: it lost `?q=` there,
  // so Back to a search came back to `/` (round eighty-one; review-p 1).
  $effect(() => {
    if (!browser || !routerUp) return;
    const u = new URL(location.href);
    if (q.trim() && !keepLocal) u.searchParams.set('q', q.trim());
    else if (collection.ready) u.searchParams.delete('q');
    if (u.href !== location.href) replaceState(u, page.state);
  });
  /** Enter in the search opens the first match: the way a search box is expected to behave. While a catalogue search is in flight, Enter waits for its answer rather than opening the previous query's first hit (round forty, R1-2). */
  async function openTop(e: KeyboardEvent) {
    // Down from the box goes to the first match, as a search box's list is expected to (round eighty-five; outside
    // review A16h: the box had no arrow keys). The matches are links: Up and Down move between them, Up from the first
    // and Escape come back to the box (`resultKeys`).
    if (e.key === 'ArrowDown') {
      const first = resultLinks()[0];
      if (first) { e.preventDefault(); searchBox = e.currentTarget as HTMLInputElement; first.focus(); }
      return;
    }
    if (e.key !== 'Enter') return;
    if (plantHits.length) {
      e.preventDefault();
      // A number typed whole that two plants share opens the chooser at that number: the first hit by list order was one of
      // the two by chance (round sixty-one; records 4). Otherwise the first hit, by id while its number is shared (round sixty).
      const typed = q.trim().toLowerCase();
      const same = plantHits.filter((a) => accNo(a).toLowerCase() === typed);
      goto(same.length > 1 ? `/plants/${encodeURIComponent(accNo(same[0]))}` : plantHref(plantHits[0]));
      return;
    }
    if (yourView) {
      const own = ownHits[0];
      if (own) { e.preventDefault(); goto(`/species/${own.slug}`); }
      return;
    }
    e.preventDefault();
    const gen = searchGen;
    if (searching && pendingSearch) await pendingSearch;
    if (gen !== searchGen) return; // the text changed while waiting: nothing opens
    const top = shownFound[0];
    if (top) goto(`/species/${top.slug}`);
  }
  /** The search's matches as the page lists them, in order: the grower's plants, then their species or the catalogue's. */
  const RESULTS = '.plantsfound a.accrow, .rows.hits a.hitrow';
  const resultLinks = () => (typeof document === 'undefined' ? [] : [...document.querySelectorAll<HTMLElement>(RESULTS)]);
  /** The box the arrow keys left, to come back to. */
  let searchBox: HTMLInputElement | null = null;
  /** Up and Down between the matches, Up from the first and Escape back to the box; any other key is the link's own. */
  function resultKeys(e: KeyboardEvent) {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp' && e.key !== 'Escape') return;
    const at = e.target instanceof HTMLElement ? e.target.closest<HTMLElement>(RESULTS) : null;
    if (!at) return;
    const all = resultLinks();
    const i = all.indexOf(at);
    if (i < 0) return;
    e.preventDefault();
    const box = searchBox && searchBox.isConnected ? searchBox : document.querySelector<HTMLInputElement>('input.searchbar');
    if (e.key === 'Escape' || (e.key === 'ArrowUp' && i === 0)) box?.focus();
    else (all[e.key === 'ArrowDown' ? Math.min(i + 1, all.length - 1) : i - 1] ?? at).focus();
  }
  /** The one search box also finds the grower's own plants by number, field number or name: a returning grower types "2026-0007" here first. */
  const plantHits = $derived.by(() => {
    const needle = q.trim().toLowerCase();
    if (!needle || !collection.ready || needle.length < 2) return [];
    return collection.accessions.filter((a) => accNo(a).toLowerCase().includes(needle) || (a.fieldNumber ?? '').toLowerCase().includes(needle) || (a.nameAsReceived ?? '').toLowerCase().includes(needle) || (a.cultivar ?? '').toLowerCase().includes(needle)).slice(0, 5);
  });
  /** Focus the box on a desktop (a keyboard is there); never on a phone, where focus raises the keyboard over the page. */
  const focusOnDesktop = (el: HTMLInputElement) => { if (window.matchMedia('(min-width: 701px)').matches && !el.value) el.focus({ preventScroll: true }); };
  /** Featured tiles whose photograph did not load: shown as placeholders rather than blank cards. */
  let failedTiles = $state(new Set<string>());
  /** Round 271: the lead's, the hero card's and the pair's photographs that did not load ('lead', 'hero', 'pair:<slug>'),
   *  each shown as the species page shows one, the placeholder saying so and no credit under it. */
  let failedPh = $state(new Set<string>());
  const phFailed = (k: string) => { if (!failedPh.has(k)) failedPh = new Set([...failedPh, k]); };
  /** The climate chips are the server's now (`?chip=`): they filter the grouped catalogue rather than flattening the whole index on the client (round thirty-nine). */
  const chip = $derived(data.chip);
  // Shown from the server's render, so a stranger's first screen has it before hydration and nothing moves when the
  // scripts arrive: inserted on hydration it pushed the featured strip down by a line or two (a layout shift of 0.05,
  // half the home page's score; round forty-five, 1). A device that dismissed it hides it before first paint by a
  // flag app.html's inline script sets from localStorage, and the state here catches up at mount.
  let welcomeHidden = $state(false);
  /** The welcome's "See the example collection" did not open it: said under the line, never a press answered with nothing (round sixty-three, the fix pass; R1, 7). */
  let exampleRefused = $state<NotEntered | null>(null);
  // A returning grower's device remembers that the page will be their species, not the catalogue: until the collection is
  // open, the server-rendered catalogue is swapped for a light skeleton so neither the wrong head nor "You grow 0" shows.
  // The server never sees the hint, so crawlers and first visits get the catalogue at once.
  const HINT = 'cultifolio.hasMine';
  let expectMine = $state(false);
  /*
   * The catalogue is 1,321 genera; as HTML that is ten thousand nodes, which a phone lays out before it can scroll, and as
   * data it was fifty kilobytes gzipped in every copy of the page before anything could paint (round forty-seven, 1). So
   * the server sends a first window of rows (enough to fill several screens) and the page fetches the rest from /api/rows
   * as the reader nears the end, in chunks large enough that a fling does not outrun it. A letter tap, a `#l-X` link and
   * a `?open=` row fetch what they need before they scroll to it, so they land where they say. Search and the chips read
   * the index, not these rows, and are unaffected. The "More" link is a plain navigation (`?at=`) for a reader without
   * JavaScript, and the fallback when a fetch fails.
   */
  const CHUNK = 160;
  /** The rows loaded, contiguous from `start`: the server's window first, then what the API appended. */
  // svelte-ignore state_referenced_locally
  let start = $state(data.start);
  // svelte-ignore state_referenced_locally
  let rows = $state<Row[]>(data.rows);
  /** Bumped when the server's window replaces the rows (a new grouping, letter or opened row): a fetch begun before it lands nowhere (round forty-nine, 2). */
  let rowsGen = 0;
  let firstWindow = true;
  // svelte-ignore state_referenced_locally
  let shownStart = data.start;
  $effect(() => {
    data.rows; data.start;
    const moved = data.start !== shownStart;
    shownStart = data.start;
    start = data.start; rows = data.rows; rowsGen++; tailPad = 0;
    if (!firstWindow) fromPad = page.url.searchParams.has('from');
    // A row opened from a window other than the server's (after a letter jump, the server's window for `?open=` starts
    // fifteen rows above the row, not where the jump did) replaced the rows under a scroll position that no longer
    // meant anything, and the short tail of the catalogue clamped at the footer (the author's phone, round forty-nine).
    // When the window's start moved, the opened row is placed under the bar; when it did not (a row tapped within the
    // first window), the rows are the same rows and the row stays where it was tapped.
    if (firstWindow) { firstWindow = false; return; }
    if (data.open && moved) void tick().then(() => placeRow(data.open));
    // A row opened near the foot of a phone's screen opened below the tab bar, and the only sign was its "+" turning "−":
    // its tiles are brought into view, the row under the pinned bar (round sixty; visitor 11).
    else if (data.open) void tick().then(() => revealRow(data.open));
  });
  /** The top bar's height: 44 px until round eighty-seven, 52 to 57 px since (its rule of ink, the search); measured. */
  const barH = () => document.getElementById('topbar')?.getBoundingClientRect().height ?? 44;
  /** Bring an opened row's first tiles into view when they would start under the bottom bar or below the fold. */
  function revealRow(id: string | null) {
    if (!id) return;
    const el = document.getElementById(`g-${id}`);
    if (!el) return;
    const tabbar = document.getElementById('tabbar')?.getBoundingClientRect().height ?? 0;
    if (el.getBoundingClientRect().bottom + 120 > window.innerHeight - tabbar) placeRow(id);
  }
  /** Put the opened row under the pinned bar, padding the list when the page is too short to. */
  function placeRow(id: string) {
    const el = document.getElementById(`g-${id}`);
    if (!el) return;
    const under = barH() + Math.max(document.querySelector<HTMLElement>('.stickyhead')?.offsetHeight ?? 0, document.querySelector<HTMLElement>('.stickyhead .toolrow')?.offsetHeight ?? 0) + 4;
    const top = el.getBoundingClientRect().top;
    window.scrollTo({ top: top + window.scrollY - under });
    const short = el.getBoundingClientRect().top - under;
    if (short > 2) { tailPad = short; void tick().then(() => window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - under })); }
  } // a new grouping, letter or opened row: start again from what the server sent
  const visibleRows = $derived(rows);
  const end = $derived(start + rows.length);
  let sentinel = $state<HTMLElement | null>(null);
  let fetching: Promise<boolean> | null = null;
  /** Append the next chunk from the API; false when it could not be reached (the "More" link then navigates). */
  function growOnce(): Promise<boolean> {
    if (fetching) return fetching;
    if (end >= data.rowCount) return Promise.resolve(false);
    const at = end;
    const gen = rowsGen;
    fetching = catalogueRows(data.by, data.chip, at, CHUNK).then((got) => {
      fetching = null;
      // A window from another catalogue than the page's (the corpus was replaced since the HTML was rendered: a different
      // row count) is not spliced in; the link then navigates, and the page comes back whole (round forty-nine, 2).
      if (!got || gen !== rowsGen || got.count !== data.rowCount || got.at !== at || at !== start + rows.length) return false;
      rows = [...rows, ...got.rows.map((r) => ({ ...r, items: undefined }))];
      return got.rows.length > 0;
    });
    return fetching;
  }
  /**
   * Prepend the chunk before the loaded rows, keeping what is on screen where it is: a window opened at a letter (W) has
   * everything before it still to come, and scrolling up must find it, not the top of the page (round forty-eight, 2).
   * The scroll is corrected by hand, since Safari does not anchor it.
   */
  let fetchingBefore: Promise<boolean> | null = null;
  /** Where the pinned bar ends: what is above it is out of sight. */
  const pinnedEdge = () => barH() + (document.querySelector<HTMLElement>('.stickyhead .toolrow')?.offsetHeight ?? 0);
  /** The first loaded row's top, on screen. */
  const anchorTop = () => document.querySelector<HTMLElement>('.rows .grow')?.getBoundingClientRect().top ?? Infinity;
  function growBefore(): Promise<boolean> {
    if (fetchingBefore) return fetchingBefore;
    if (start <= 0) return Promise.resolve(false);
    const at = Math.max(0, start - CHUNK);
    const n = start - at;
    const gen = rowsGen;
    fetchingBefore = catalogueRows(data.by, data.chip, at, n).then(async (got) => {
      fetchingBefore = null;
      if (!got || gen !== rowsGen || got.count !== data.rowCount || got.at !== at || at + n !== start) return false;
      // The view is moved by what the first loaded row moved, so what was on screen stays where it was: round
      // forty-eight corrected only when that row sat above the pinned edge, and after a jump to W it sat just under
      // it, so the chunk above pushed W down, the sentinel came back into reach, and the fill ran to A (round
      // forty-nine, 2; round twenty-seven, 1). Whether the fill runs on its own is decided before, in `fillBefore`.
      const anchor = document.querySelector<HTMLElement>('.rows .grow'); // the row itself, since the first row is another once the chunk is in
      const wasAt = anchor?.getBoundingClientRect().top;
      rows = [...got.rows.map((r) => ({ ...r, items: undefined })), ...rows];
      start = at;
      // Round 214: the scroll is corrected while the padding is still there, and then only the padding the view still
      // needs is kept. Dropped in the same step as the rows went in, the page was too short to hold W under the bar, the
      // browser clamped the scroll and the correction fell short, W 75 px low (a letter tapped before the page started,
      // followed by the browser to the server's window at it: smoke-3:1335 in merge6's gate e, 239.89 px; 240.48 here).
      const padded = fromPad || tailPad > 0;
      await tick();
      if (anchor && wasAt != null && anchor.isConnected) window.scrollBy(0, anchor.getBoundingClientRect().top - wasAt);
      if (padded) {
        const rowsEl = document.querySelector<HTMLElement>('.rows');
        const pad = rowsEl ? parseFloat(getComputedStyle(rowsEl).paddingBottom) || 0 : 0;
        const without = document.documentElement.scrollHeight - pad;
        tailPad = Math.max(0, Math.ceil(window.scrollY + window.innerHeight - without));
        fromPad = false;
      }
      return got.rows.length > 0;
    });
    return fetchingBefore;
  }
  let topSentinel = $state<HTMLElement | null>(null);
  $effect(() => {
    if (!topSentinel || start <= 0) return;
    // The fill runs on its own only while the reader is within the rows (the first row at or under the pinned bar): on the
    // chips or the letters above them, as after A–Z, nothing is fetched, and the view stays on them (round forty-nine, 2).
    const el = topSentinel;
    const near = () => el.getBoundingClientRect().bottom > -1600 && el.getBoundingClientRect().top < window.innerHeight + 1600;
    const maybe = () => { if (!restoring && near() && fillBefore(anchorTop(), pinnedEdge())) growBefore(); };
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) maybe(); }, { rootMargin: '1600px 0px' });
    io.observe(el);
    // The observer fires on a change of reach, not on every scroll: a sentinel already within reach while the reader was on the
    // chips must still be filled from once they scroll into the rows.
    window.addEventListener('scroll', maybe, { passive: true });
    return () => { io.disconnect(); window.removeEventListener('scroll', maybe); };
  });
  /** Keep appending while the end of the list is still within reach of the viewport (a tall screen, a fling that landed on it). */
  async function growWhileNear() {
    while (!restoring && sentinel && end < data.rowCount && sentinel.getBoundingClientRect().top < window.innerHeight + 1600) {
      if (!(await growOnce())) return;
      await tick();
    }
  }
  $effect(() => {
    if (!sentinel || end >= data.rowCount) return;
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) growWhileNear(); }, { rootMargin: '1600px 0px' });
    io.observe(sentinel);
    return () => io.disconnect();
  });
  /**
   * Scroll to a letter's heading, fetching its rows first when they are not loaded: a letter past the loaded rows opens a
   * window from its first row (as `?from=` does on the server); a letter above them is already there. The hash is kept
   * so the back button and a copied link behave.
   */
  async function jumpToLetter(l: string) {
    const first = data.letterAt[l];
    if (first == null) return;
    if (first < start || first >= end) {
      const gen = rowsGen;
      // The letter pressed shows it is fetching, and the index says it is busy, for as long as its rows take (round
      // eighty-five; outside review A16h: up to three seconds of nothing on a phone).
      jumping = l;
      let got: Awaited<ReturnType<typeof catalogueRows>>;
      try {
        got = await catalogueRows(data.by, data.chip, first, CHUNK);
      } finally {
        if (jumping === l) jumping = null;
      }
      if (gen !== rowsGen) return; // the page moved on meanwhile
      if (!got || got.count !== data.rowCount) { location.href = `?by=${data.by}${chip !== 'all' ? `&chip=${chip}` : ''}&from=${l}#l-${l}`; return; }
      start = first;
      rows = got.rows.map((r) => ({ ...r, items: undefined }));
      tailPad = 0; // new rows: their own padding, worked out below
      fromPad = false;
    }
    await tick();
    // Placed by hand under whatever is pinned (the whole head on a desktop, the search row on a phone), rather than by a
    // fixed scroll margin that left the previous letter's last card showing above the heading on a phone (round forty-nine).
    const h = document.getElementById(`l-${l}`);
    if (h) {
      // On a desktop the whole head is pinned and has a height; on a phone it is `display: contents` (height 0) and the
      // search row inside it is what is pinned. The larger of the two is what is in the way. (Reading the head's computed
      // position found "sticky" on the phone too, where the rule still applies to a box that no longer exists, and placed
      // the heading under the row; the author's phone, M.)
      const pinned = document.querySelector<HTMLElement>('.stickyhead .toolrow');
      const head = document.querySelector<HTMLElement>('.stickyhead');
      const under = barH() + Math.max(head?.offsetHeight ?? 0, pinned?.offsetHeight ?? 0) + 4;
      window.scrollTo({ top: h.getBoundingClientRect().top + window.scrollY - under });
      // A letter near the end (W, Z) has fewer rows below it than a screen holds, so the page could not scroll far enough
      // and the browser clamped at the footer with the heading just above the fold (the author's phone, round forty-nine).
      // The list is padded by what was short, so the heading sits under the bar; the padding goes once a chunk has filled in above.
      // Padding already under the rows (the server's window at a letter, or an earlier jump) is kept while it is what
      // lets the heading sit there: taken away, the page would clamp and the heading move down.
      const short = h.getBoundingClientRect().top - under;
      tailPad = short > 2 ? tailPad + short : tailPad;
      if (tailPad) { await tick(); window.scrollTo({ top: h.getBoundingClientRect().top + window.scrollY - under }); }
    }
    history.replaceState(history.state, '', `#l-${l}`);
  }
  /** The letter whose rows are being fetched, while they are. */
  let jumping = $state<string | null>(null);
  /** Padding under the rows after a jump to a letter the page is too short to place; see `jumpToLetter`. Dropped once a chunk has filled in above (the page is tall enough then, and taking it away moves nothing on screen) or the server's window replaces the rows. */
  let tailPad = $state(0);
  /**
   * The server's window at a letter (`?from=`, the letters' own addresses, opened by a tap before the page has started
   * or with no JavaScript) is drawn with a screen's padding under its rows, so the browser's own jump to `#l-X` can place
   * a letter near the end under the pinned row rather than clamp at the footer, and the page's jump, once it starts,
   * finds it placed and moves nothing (merge6's gate e: smoke-3:1335, a tap before hydration, which round 208 made
   * longer on a reader's page). Dropped as `tailPad` is: once a chunk has filled in above, or the rows are replaced.
   */
  // svelte-ignore state_referenced_locally
  let fromPad = $state(page.url.searchParams.has('from'));
  let lettersEl = $state<HTMLElement | null>(null);
  /** Scroll the chips and the letter index back under the pinned search row, and put the keyboard on the first letter. */
  function showLetters() {
    if (!lettersEl) return;
    const bar = document.querySelector<HTMLElement>('.stickyhead .toolrow');
    const under = barH() + (bar?.offsetHeight ?? 0) + 8;
    const chips = lettersEl; // the chips are in the toolbar now (round sixty)
    // An instant move, not a smooth one: a smooth scroll upward crosses the sentinel above the rows, the chunk it fetches
    // lands mid-animation, and Safari stops the animation where it is, part of the way (the author's phone, round forty-nine).
    window.scrollTo({ top: chips.getBoundingClientRect().top + window.scrollY - under });
    lettersEl.querySelector<HTMLElement>('a')?.focus({ preventScroll: true });
  }
  /*
   * Back to the catalogue puts the reader where they left it, by row, not by pixel (round eighty; the phone review's 1).
   * The page that comes back holds the server's window of rows, not the rows the reader had loaded above and below it, so
   * the browser's saved position (13,014 px on the phone review's iPhone) was past the end of a page a few thousand pixels
   * long: it was clamped to the foot, the foot's sentinel was in reach, and as each chunk went in above the foot Chromium's
   * scroll anchoring kept the foot in view, so the page ran to 206,123 px and kept asking for rows. Now the row (or the
   * opened row's tile) at the top of the screen is kept with the page's history entry, and Back loads the rows around it
   * if they are not there and puts it back where it was on the screen. Nothing is appended or prepended while that is
   * done, and the sentinels and the footer take no part in scroll anchoring (the styles below).
   */
  type Place = { by: string; chip: string; count: number; open: string | null; row: string; rowAt: number; tile: number | null; top: number };
  /** While Back puts the reader's row back, the sentinels fetch nothing. */
  let restoring = false;
  const openedTiles = () => [...document.querySelectorAll<HTMLElement>('.rows > .hgrid.opened > *')];
  /** The row or opened tile at the top of the screen, under the pinned bar, and where it is. */
  function placeNow(): Place | null {
    if (typeof document === 'undefined' || flat) return null;
    const edge = pinnedEdge();
    const tiles = openedTiles();
    for (const el of document.querySelectorAll<HTMLElement>('.rows > .grow, .rows > .hgrid.opened > *')) {
      const b = el.getBoundingClientRect();
      if (b.bottom <= edge) continue;
      const isRow = el.classList.contains('grow');
      const row = isRow ? el.id.slice(2) : data.open;
      const i = row ? rows.findIndex((r) => r.id === row) : -1;
      if (!row || i < 0) return null;
      return { by: data.by, chip: data.chip, count: data.rowCount, open: data.open, row, rowAt: start + i, tile: isRow ? null : tiles.indexOf(el), top: b.top };
    }
    return null;
  }
  async function restorePlace(s: Place) {
    if (s.by !== data.by || s.chip !== data.chip || s.count !== data.rowCount || s.open !== data.open) return;
    restoring = true;
    try {
      if (!rows.some((r) => r.id === s.row)) {
        // The row is outside the server's window (the reader had scrolled away from the opened row): its own window, the
        // opened row's tiles kept from the server's rows if it is in it.
        const at = Math.max(0, s.rowAt - 15);
        const gen = rowsGen;
        const got = await catalogueRows(data.by, data.chip, at, CHUNK);
        if (gen !== rowsGen || !got || got.count !== data.rowCount || got.at !== at || !got.rows.some((r) => r.id === s.row)) return;
        const served = new Map(data.rows.map((r) => [r.id, r]));
        rows = got.rows.map((r) => served.get(r.id) ?? { ...r, items: undefined });
        start = at;
        rowsGen++;
        tailPad = 0;
      }
      await tick();
      const row = document.getElementById(`g-${s.row}`);
      const el = (s.tile != null ? openedTiles()[s.tile] : null) ?? row;
      if (!el) return;
      window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - s.top });
      // Too few rows below to scroll that far: the list is padded by what was short, as a letter near the end is.
      const short = el.getBoundingClientRect().top - s.top;
      if (short > 2) { tailPad = short; await tick(); window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - s.top }); }
      await holdPlace(el, s.top);
    } finally {
      restoring = false;
    }
    void growWhileNear();
  }
  /**
   * What is drawn just after the rows (the tiles' last lines, the opened row's fold) moved the tile by up to 40 px after it
   * was placed: it is held where it was for a moment, until the reader moves the page themselves.
   *
   * And after that moment, for a few seconds more, whenever the page changes size (round eighty-seven, the owner's
   * predeploy: r80u back 1 in Safari's engine, the tile 71.7 px off). Round eighty-seven put the lead, the facts line and
   * Browse above the catalogue, and the strip's photograph that failed after Back turned into its placeholder a second
   * after the tile was placed, past the 900 ms: the page above changed and the engine's own scroll moved it 63 px besides.
   * Held on the page's size changing, not every frame and not on a scroll (a scroll bar dragged sends no press), and let
   * go at the reader's first wheel, touch, key or press, as before.
   */
  const SETTLE_MS = 4000;
  function holdPlace(el: HTMLElement, top: number): Promise<void> {
    return new Promise((done) => {
      const t0 = performance.now();
      const until = t0 + 900;
      let theirs = false;
      const mine = () => { theirs = true; };
      const kinds = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const;
      for (const k of kinds) addEventListener(k, mine, { passive: true });
      const fix = () => { const off = el.getBoundingClientRect().top - top; if (Math.abs(off) > 1) window.scrollBy(0, off); };
      // The few seconds after the first moment: each change of the page's size, read once it is laid out.
      const settle = () => {
        const main = el.closest('main') ?? document.body;
        let frame = 0;
        const soon = () => { if (!frame) frame = requestAnimationFrame(() => { frame = 0; if (!theirs && el.isConnected) fix(); }); };
        const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(soon) : null;
        ro?.observe(main);
        const stop = () => { ro?.disconnect(); if (frame) cancelAnimationFrame(frame); for (const k of kinds) removeEventListener(k, mine); clearInterval(watch); };
        const watch = setInterval(() => { if (theirs || !el.isConnected || performance.now() > t0 + SETTLE_MS) stop(); }, 250);
      };
      const step = () => {
        if (theirs || !el.isConnected) { for (const k of kinds) removeEventListener(k, mine); done(); return; }
        if (performance.now() > until) { settle(); done(); return; }
        fix();
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }
  // A search's place (round eighty-one; review-p 1), or the catalogue's row (round eighty).
  export const snapshot = {
    capture: (): Place | SearchPlace | null => (flat ? searchPlaceNow() : placeNow()),
    restore: (s: Place | SearchPlace | null) => { if (!s) return; if ('kind' in s && s.kind === 'search') restoreSearch(s); else void restorePlace(s as Place); }
  };
  // A page opened at ?open=<row> (a link or a bookmark) starts at the row, not at the top of a thousand rows. Not on Back:
  // there the browser's own saved position is the grower's place in the genus, and placing the row over it sent them to the
  // top of a forty-species genus on every return from a species page (round sixty; visitor 6).
  afterNavigate((nav) => {
    routerUp = true;
    if (nav.type === 'popstate') return;
    if (nav.type === 'enter' && performance.getEntriesByType?.('navigation')?.[0] && (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming).type === 'back_forward') return;
    if (data.open && window.scrollY < 10) placeRow(data.open);
  });
  onMount(() => {
    site.load();
    const fromHash = () => { const m = /^#l-(.+)$/.exec(location.hash); if (m) jumpToLetter(decodeURIComponent(m[1])); };
    fromHash();
    window.addEventListener('hashchange', fromHash);
    try {
      expectMine = localStorage.getItem(HINT) === '1';
    } catch {
      expectMine = false;
    }
    try {
      welcomeHidden = localStorage.getItem('cultifolio.welcomed') === '1';
    } catch {
      welcomeHidden = false;
    }
    void collection.load();
    return () => window.removeEventListener('hashchange', fromHash);
  });
  $effect(() => {
    if (!collection.ready) return;
    if (PAGE_IN_DEMO) return; // the hint is the grower's own collection's, never the sample's (round sixty-one; the records review, 17); the page's collection, not the tab's flag (round sixty-seven; triage-66 V3)
    try {
      if (hasMine) localStorage.setItem(HINT, '1');
      else localStorage.removeItem(HINT);
    } catch {
      /* fine */
    }
  });
  const dismissWelcome = () => {
    welcomeHidden = true;
    try {
      localStorage.setItem('cultifolio.welcomed', '1');
    } catch {
      /* fine */
    }
  };
  // What you own, by species slug: the number when one, a count when several.
  const owned = $derived.by(() => {
    const m = new Map<string, string[]>();
    if (!collection.ready) return m;
    for (const a of collection.accessions) if (a.status === 'growing') m.set(speciesSlug(a.taxonName), [...(m.get(speciesSlug(a.taxonName)) ?? []), accNo(a)]);
    // and by key, so a tile under a suffixed homonym slug still shows the plants grown of it (round eighteen, 6)
    for (const a of collection.accessions) if (a.status === 'growing' && a.taxonKey != null) { const k = `key:${a.taxonKey}`; m.set(k, [...(m.get(k) ?? []), accNo(a)]); }
    return m;
  });
  // Your species: what you grow or follow. Empty until the collection is open, so the server-rendered catalogue stands until then.
  const mine = $derived(collection.ready ? collection.mySpecies : new Map<string, MySpecies>());
  const hasMine = $derived(mine.size > 0);
  // The page is a switch: your species when you have any, the catalogue otherwise or when you ask to browse it.
  // A link that names a group, a grouping or a letter (the genus pages' canonical addresses, the sitemap's) opens the
  // catalogue whatever the collection holds: a grower following `/?by=genus&open=copiapoa` got their own species
  // under a title that said Copiapoa (round thirty-four, 1).
  /** Round 214 (the owner's rule of 6 December 2026, b): until the page has started, the controls a visitor may tap first
   *  are links the browser follows (the example, the letter index); once started, the buttons, as before. */
  let live = $state(app.started);
  onMount(() => { live = true; });
  // svelte-ignore state_referenced_locally
  // And a search opened by its address: `?q=` is the catalogue's, so the catalogue is the view (round eighty-one; review-p 1).
  let browsing = $state(data.browse || !!sent);
  $effect(() => { if (data.browse) browsing = true; });
  /**
   * Round 135 (the owner's request, 28 November 2026): the bare address is the front page for everyone, the pitch and the
   * one large search, a grower too; the grower's species view is its own address, `/?view=mine`, linked from the front page.
   */
  const mineAsked = $derived(page.url.searchParams.get('view') === 'mine');
  const yourView = $derived(hasMine && !browsing && mineAsked);
  // And in three more cases the text stays here whichever view this is (round forty-nine, 3; round thirty-five, R1-2):
  // before the collection has opened (the view is not yet known, and a grower's first keystrokes were going to the
  // server), while the text matches one of the grower's plants, and when it is shaped like a plant number under the
  // collection's own scheme ("ACC-0013" went to the server; round sixty-two, the self-review's triage N4).
  // Not the text sent on purpose (`sent`): that has been to the catalogue already, by its address or by the grower's step.
  const keepLocal = $derived(yourView || (q.trim() !== sent && (!collection.ready || plantHits.length > 0 || plantNumberShaped(q, collection.scheme))));
  // The hint says "your species" is coming; hold the catalogue back until the collection says which view this is.
  /**
   * Today's panel, asked once your species are asked for (round 208: not in a visitor's first download). The view waits
   * for it with the rest, under the skeleton, so it does not come after the tiles and push them down (merge6's gate:
   * r62a 61-5 measured a shift of 0.10 at 1280 px when it arrived late). The wait has a ceiling: past TODAY_WAIT the
   * view is drawn without it, in a box that holds its room (`.today-wait`), so a slow panel neither keeps a grower on
   * the skeleton nor moves the tiles when it comes. A panel that cannot be fetched is left out.
   */
  const TODAY_WAIT = 1500;
  let TodayC = $state<typeof import('$lib/ui/Today.svelte').default | null>(null);
  let todayOut = $state(false);
  let todayLate = $state(false);
  let todayAsked = false;
  $effect(() => {
    if (!mineAsked || todayAsked) return;
    todayAsked = true;
    const t = setTimeout(() => (todayLate = true), TODAY_WAIT);
    void import('$lib/ui/Today.svelte').then((m) => (TodayC = m.default), () => (todayOut = true)).finally(() => clearTimeout(t));
  });
  const settling = $derived(mineAsked && ((expectMine && !collection.ready) || (hasMine && !browsing && !TodayC && !todayOut && !todayLate)));
  type Row = (typeof data.rows)[number];
  type Item = NonNullable<Row['items']>[number];
  // The search is the server's: the index never comes to the browser whole (round thirty-nine). Debounced a little,
  // and an answer is used only if it is still for the text in the box.
  let found = $state<Found[]>([]);
  /**
   * How many answer and how many the server can list (round eighty; review-w 2, review-p 3: the page said "60 matches"
   * where 60 was the cap), and the regions of origin the query names (review-w 6).
   */
  let foundTotal = $state<number | undefined>(undefined);
  let foundKept = $state<number | undefined>(undefined);
  let foundRegions = $state<SearchRegion[]>([]);
  /** The genus a query nothing answered begins with (round 104; the third hand-off's 15a): named, never listed as hits. */
  let foundHeld = $state<SearchHeld | undefined>(undefined);
  let loadingMore = $state(false);
  let searching = $state(false);
  /** Why the last search gave nothing usable: not reached, rate-limited (with the wait in seconds), or offline. */
  // `unread` and `refused`: the server answered that it could not search just now, or refused (round sixty-nine; triage-68 W6, R46-7).
  let searchFailed = $state<null | { kind: 'unreached' | 'limited' | 'offline' | 'unread' | 'refused'; wait?: number }>(null);
  let searchGen = 0;
  let searchTimer: ReturnType<typeof setTimeout> | undefined;
  let pendingSearch: Promise<unknown> | null = null;
  /**
   * What the server's answer says of the words it searched (`relaxed`) and of a similar spelling (`near`), said on the
   * page (round sixty; round sixty-two, the search review's 3 and 18: a name pasted with its author matched, and was said
   * to have matched nothing).
   */
  let relaxedFor = $state<SearchedAnswer | null>(null);
  const relaxedOf = (r: unknown): SearchedAnswer | null => (r && typeof r === 'object' ? (r as SearchedAnswer) : null);
  const searchedLine = $derived(searchedSentence(q, relaxedFor, found));
  /** The hits, whether the answer is the list itself or carries it as `hits` beside `relaxed`. */
  const hitsOf = (r: unknown): Found[] => (Array.isArray(r) ? (r as Found[]) : Array.isArray((r as { hits?: unknown } | null)?.hits) ? (r as { hits: Found[] }).hits : []);
  $effect(() => {
    const text = q.trim();
    const gen = ++searchGen;
    clearTimeout(searchTimer);
    // The catalogue is searched only on the catalogue view (round forty, R2-1), and never with text that is the collection's (`keepLocal`).
    if (!text || keepLocal) { found = []; foundTotal = foundKept = undefined; foundRegions = []; foundHeld = undefined; searching = false; searchFailed = null; relaxedFor = null; answered = null; return; }
    searching = true;
    searchTimer = setTimeout(() => {
      pendingSearch = searchCatalogue(text, SEARCH_PAGE).then((r) => {
        if (gen !== searchGen) return;
        searching = false;
        answered = text;
        if (r === null) { searchFailed = { kind: typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : 'unreached' }; found = []; relaxedFor = null; return; }
        if (!Array.isArray(r) && 'limited' in r) { searchFailed = { kind: r.kind ?? 'limited', wait: r.limited }; found = []; relaxedFor = null; return; }
        searchFailed = null;
        found = hitsOf(r);
        foundTotal = r.total;
        foundKept = r.kept;
        foundRegions = r.regions ?? [];
        foundHeld = r.held;
        relaxedFor = relaxedOf(r);
        if (backTo && backTo.q === text) void putBack(backTo, gen);
      });
    }, 150);
  });
  /**
   * The text the hits are the answer to: until the server has answered the text in the box, the page says "Searching…",
   * never "Nothing in the reference matches" (round eighty-one; review-p 4, rule 2: the first render of a reloaded
   * search said nothing matched before anything was asked).
   */
  let answered = $state<string | null>(null);
  /*
   * Back to a search puts the reader where they left it (round eighty-one; review-p 1): the same text, as many hits as were
   * shown ("Show more" pressed again for them), and the hit at the top of the screen back where it was. The page that
   * comes back is a new one, with the text from the address and its first page of hits; the place is kept with the page's
   * history entry (`snapshot`), as the catalogue's row is.
   */
  type SearchPlace = { kind: 'search'; q: string; n: number; slug: string | null; top: number };
  let backTo: SearchPlace | null = null;
  function searchPlaceNow(): SearchPlace | null {
    const text = q.trim();
    if (!text || keepLocal || !found.length) return null;
    const edge = pinnedEdge();
    for (const el of document.querySelectorAll<HTMLAnchorElement>('.rows.hits > a.hitrow')) {
      const b = el.getBoundingClientRect();
      if (b.bottom <= edge) continue;
      return { kind: 'search', q: text, n: found.length, slug: el.dataset.slug ?? null, top: b.top };
    }
    return { kind: 'search', q: text, n: found.length, slug: null, top: 0 };
  }
  async function putBack(s: SearchPlace, gen: number) {
    backTo = null;
    // The hits the reader had: their pages asked again as "Show more" asked them (the browser holds most of them).
    while (gen === searchGen && found.length < s.n && more.more) {
      const had = found.length;
      await showMore();
      if (found.length <= had) break;
    }
    if (gen !== searchGen || !s.slug) return;
    await tick();
    const el = [...document.querySelectorAll<HTMLAnchorElement>('.rows.hits > a.hitrow')].find((a) => a.dataset.slug === s.slug);
    if (!el) return;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - s.top });
    await holdPlace(el, s.top);
  }
  function restoreSearch(s: SearchPlace) {
    if (s.q !== q.trim()) return;
    // Answered already (a fast answer, or one the browser held): put back now; otherwise when the answer comes.
    if (answered === s.q && found.length) void putBack(s, searchGen);
    else backTo = s;
  }
  /** The next page of the same search's hits, after those loaded (round eighty): asked from where they end, and added once. */
  async function showMore() {
    const text = q.trim();
    const gen = searchGen;
    if (!text || loadingMore) return;
    loadingMore = true;
    const r = await searchCatalogue(text, SEARCH_MORE, found.length);
    loadingMore = false;
    if (gen !== searchGen || r === null || (!Array.isArray(r) && 'limited' in r)) return;
    const have = new Set(found.map((f) => f.slug));
    found = [...found, ...hitsOf(r).filter((f) => !have.has(f.slug))];
    if (r.total !== undefined) foundTotal = r.total;
    if (r.kept !== undefined) foundKept = r.kept;
  }
  const more = $derived(moreOf({ loaded: found.length, total: foundTotal, kept: foundKept }));
  /**
   * A genus typed alone, whose matches are more than the page holds: its row of the catalogue lists every one of its
   * species in parts (round eighty; review-w 2: Echeveria has 220). The genus is the first hit's, typed in full.
   */
  const genusRow = $derived.by(() => {
    const t = q.trim().toLowerCase();
    const g = found[0] ? genusOf(found[0].name) : '';
    return g && t === g.toLowerCase() && !relaxedFor?.relaxed && (foundTotal === undefined || foundTotal > found.length) ? g : null;
  });
  const retrySearch = () => { const t = q; q = ''; q = t; };
  const flat = $derived(!!q.trim());
  /** Typing is a mode: with text in the box the strip, the grouping, the chips and the letters step aside and the matches draw as rows under the pinned box; Cancel or an empty box puts the page back (round fifty, 2). */
  const searchMode = $derived(!!q.trim());
  let toolrowEl = $state<HTMLElement | null>(null);
  let filtersEl = $state<HTMLElement | null>(null);
  /** On a phone, focus pins the box under the top bar, so what is typed and what matches share the half of the screen the keyboard leaves. */
  function pinSearch() {
    if (!toolrowEl || !window.matchMedia('(max-width: 640px)').matches) return;
    const top = toolrowEl.getBoundingClientRect().top;
    if (top > 46) window.scrollTo({ top: window.scrollY + top - 44 });
  }
  function cancelSearch() {
    q = '';
    (document.activeElement as HTMLElement | null)?.blur?.();
  }
  /** The search's hits under the chip: a chip that is on filters the matches too (round forty, R1-4). */
  const shownFound = $derived(chip === 'climate' ? found.filter((c) => c.climate === 'ok') : chip === 'noclimate' ? found.filter((c) => c.climate !== 'ok') : chip === 'grown' ? found.filter((c) => grownNames.has(genusOf(c.name))) : found);
  /** The matches among your own species, found here and not on the server (round forty, R2-1). */
  const ownHits = $derived.by(() => {
    const needle = q.trim().toLowerCase();
    if (!needle || !yourView) return [];
    // A hybrid's name is read past its sign, typed as "×", as "x" or not at all (round eighty-one, H): "aloe nobilis" finds Aloe × nobilis.
    const plainNeedle = withoutSign(needle.replace(/(^|\s)x(?=\s)/g, '$1'));
    return [...mineTiles.grow, ...mineTiles.follow].filter((t) => t.name.toLowerCase().includes(needle) || withoutSign(t.name.toLowerCase()).includes(plainNeedle) || (t.common ?? '').toLowerCase().includes(needle) || (t.family ?? '').toLowerCase().includes(needle));
  });
  /** Take the typed text to the catalogue: the one deliberate step on which what was typed leaves the device. */
  // The text goes with it, whether or not it also matches one of the grower's plants: the catalogue was asked for it (round eighty-one).
  const searchTheCatalogue = () => { browsing = true; sent = q.trim(); };
  // A grower's own tiles come from a small request for their own species; the whole catalogue is fetched only for a search or a chip.
  let ownEntries = $state<Map<string, Item> | null>(null);
  let ownFailed = $state(false);
  async function loadOwn() {
    if (ownFailed) return;
    const m = await entriesFor([...mine.keys()]);
    if (!m) { ownFailed = true; return; }
    ownEntries = new Map([...m.values()].map((e) => [e.slug, { key: e.key, ...(e.gbif != null ? { gbif: e.gbif } : {}), slug: e.slug, name: e.name, family: e.family, common: e.common, origin: e.origin ?? [], syn: e.syn, thumb: prefs.referencePhotos ? e.thumb : undefined, alt: prefs.referencePhotos && e.thumb ? e.name : undefined, thumbOff: !prefs.referencePhotos && !!e.thumb, credit: prefs.referencePhotos ? e.credit : undefined, photos: e.photos, open: e.open, climate: e.climate } as Item]));
  }
  $effect(() => { if (hasMine) { mine.size; prefs.referencePhotos; loadOwn(); } }); // rebuilt when the photograph preference changes
  const retryOwn = () => { ownFailed = false; loadOwn(); };
  const ownedN = $derived.by(() => {
    if (ownEntries) return [...owned.keys()].filter((k) => ownEntries!.has(k)).length;
    return [...owned.keys()].length; // until the entries are here, count what you grow, not what the corpus has of it
  });
  const byLabel = { genus: 'Genus', origin: 'Origin', family: 'Family' } as const;
  /** "1 genus", "3 genera": the row word by count (round sixty; visitor 7: "1 genera"). */
  const rowWord = (n: number) => (data.by === 'genus' ? (n === 1 ? 'genus' : 'genera') : data.by === 'family' ? (n === 1 ? 'family' : 'families') : n === 1 ? 'region' : 'regions');
  /** The species under the chip, not the whole catalogue's: each species sits in one row of a grouping (round sixty; visitor 7). */
  /** The species with no habitat climate derived: those not checked and those pending are counted apart (round eighty-two; the independent review's 11). */
  const noneN = $derived(data.total - data.withClimate - (data.notChecked ?? 0) - (data.pending ?? 0));
  const chipSpecies = $derived(chip === 'climate' ? data.withClimate : chip === 'noclimate' ? data.total - data.withClimate : chip === 'grown' ? (data.grown?.species ?? 0) : data.total);
  /** A row's species whose climate is pending, apart from those whose source did not answer (round sixty; words 10). */
  const pendingOf = (r: object) => (r as { pending?: number }).pending ?? 0;
  /**
   * The species not checked, in words (the merge, round eighty-five; review-s S9 and A's need): those whose GBIF records
   * were not asked, having no GBIF key, are "not asked", and those a source refused "not checked", as the glossary says,
   * where the build counted them apart (`notAsked`); a reference built before did not, so the two are said together.
   */
  const ncParts = (notChecked: number, notAsked: number | null | undefined): string[] =>
    notAsked == null ? (notChecked ? [`${fmtN(notChecked)} not checked or not asked`] : []) : [...(notAsked ? [`${fmtN(notAsked)} not asked`] : []), ...(notChecked - notAsked > 0 ? [`${fmtN(notChecked - notAsked)} not checked`] : [])];
  const chipNc = $derived(ncParts(data.notChecked ?? 0, data.notAsked).join(', '));
  // The pending said on the chip too, not in its title alone (round eighty-six; review S's S15): "No climate 9,773, 934 not
  // asked" beside "All 48,375" and "Climate known 37,667" added to one short, Monsonia lheritieri's pending page.
  const pendingWords = (n: number | undefined) => (n ? `${fmtN(n)} pending` : '');
  const chipRest = $derived([chipNc, pendingWords(data.pending)].filter(Boolean).join(', '));
  /** A tile's second line: the English name, unless it is only the genus again (Welwitschia's is "Welwitschia"), when the family says more (round fifty-nine; self review). */
  const commonOr = (c: { name: string; common?: string; family?: string }) => (c.common && c.common.toLowerCase() !== c.name.split(' ')[0].toLowerCase() ? c.common : c.family);
  const fmtN = (n: number) => n.toLocaleString('en-US');
  /**
   * The home page's description: the counts as they read, under 160 characters (round sixty), and the sync caveat beside
   * the privacy claim (round sixty-two; outside review A2, A35). For every home grower, not one kind (round seventy-four,
   * the owner's decision): the site is for the plants people grow, indoors, on a patio or in a greenhouse.
   */
  // Round 198 (the review hand-off's 72.13): the site's short form, then the index's two counts; under 160 characters at 99,999 species.
  const homeDesc = $derived(`${SITE_SHORT.slice(0, -1)}: ${fmtN(data.total)} species, sourced habitat climate for ${fmtN(data.withClimate)}. Your records, encrypted before sync.`);
  // A visitor: no plants on this device (until the collection has opened, the server's catalogue stands as the visitor's page).
  const visitor = $derived(!collection.ready || (!hasMine && !collection.accessions.length));
  /** The welcome line is drawn: a visitor's page, not dismissed, no search typed. */
  const showWelcome = $derived(visitor && !welcomeHidden && !searchMode);
  /** The lead leads a visitor's page, with nothing typed (round eighty-seven): the head and the pitch are its, then. */
  const leading = $derived((visitor || !mineAsked) && !!lead && !searchMode);
  /**
   * The front page (round 102; the launch review's round 1): a visitor's `/` with no catalogue address says what the site
   * is first, in one paragraph read from /about's own sentences, with one large search box (the page's own, `#search`),
   * then the day's figure as the proof, three short principles, Browse and "Changed lately", six tiles of the strip and the
   * tracker's invitation. No catalogue: an address that asks for it (`?by=`, `?open=`, `?chip=`, `?from=`, `?at=`,
   * `data.browse`) draws it as before, and so does a grower's "All" switch (`browsing`). A search typed here draws its
   * results in place, as it always has, and the front page's sections step aside while it does.
   */
  const front = $derived((visitor || !mineAsked) && !data.browse && !browsing);
  const frontIdle = $derived(front && !searchMode);
  /**
   * Round 271 (UX-5 part 3, item 6): the hero card's year chart follows the species page's month rule at that moment, from
   * the same inputs that page reads (`myMonthsShift`: a habitat whose months may shift is drawn in the reader's months,
   * a reader not known read as northern, as there), and its label and caption say which, in that page's words. The
   * hemisphere's cookie is kept to /species and /compare and never reaches this address: the server draws a reader not
   * known, and the reader's place or chosen hemisphere redraws the chart's lines once the page has started (the chart
   * keeps its size).
   */
  const heroShift = $derived(data.leadMonths ? myMonthsShift(data.leadMonths.south, readerLatOf(null), data.leadMonths.shiftable) : 0);
  // The species page's words for its chart: "your months" wherever the habitat's months may be shifted (an unknown reader
  // is read as northern by `myMonthsShift`, as there), else the habitat's own.
  const heroMine = $derived(!!data.leadMonths?.shiftable);
  /** The hero's source line: each source by its name, as the six name them, and the day the climate was read (round 309:
   *  `sourceLineOf`, the one the pair and /compare draw). */
  const heroSrc = $derived.by(() => { const l = sourceLineOf(data.leadSix?.src); return l ? sourceLineText(l) : null; });
  /** Round 309 (the reviewer's reply 15): the pair's sources and days, one line where the two agree. */
  const pairSrc = $derived(data.pair ? sourceLinesOf(data.pair.map((p) => ({ name: p.name, src: p.src }))) : []);
  /** The pair's species that have a photograph, for its credit line (round 309, D85). */
  const pairShot = $derived((data.pair ?? []).filter((p) => p.photo));
  /** "Native to Angola and Namibia": Kew's regions for the lead, as a list. */
  const heroNative = $derived(lead?.regions.length ? new Intl.ListFormat('en-GB', { type: 'conjunction' }).format(lead.regions) : null);
  /**
   * Item 9: the preview of this device's collection, where it holds plants; otherwise the example's, read on the server.
   * Plants still growing, the spaces, the batches still going with how many came up (as a batch's page counts them).
   */
  const myPreview = $derived.by(() => {
    if (!hasMine || !collection?.ready) return null;
    const where = new Map(collection.locations.map((l) => [l.id, l.name]));
    const plants = collection.accessions.filter((a) => a.status === 'growing').map((a) => ({ no: accNo(a), name: a.taxonName, space: a.locationId ? (where.get(a.locationId) ?? null) : null, acquired: a.acquired ?? null }));
    const batches = collection.sowings.filter((b) => b.status === 'active').map((b) => ({ no: b.no ?? b.id, name: b.taxonName, sown: b.count, up: collection.sowingStats(b.id).germinated }));
    return previewOf(plants, collection.locations.length, batches);
  });
  const plantsPreview = $derived(myPreview ?? data.examplePlants ?? null);
  /** "Changed lately" on the front page: one plain sentence a round, the newest three (round 102). */
  const readers = $derived(data.readers); // `latestReaders(3)`, read by the server load (round 208)
  /**
   * The "Try" line (round 102): a species, an English name, a genus and a place, each read from the day's own species so
   * each lands on a page that holds it, and none is typed here. The species is the lead's (else the strip's first); the
   * English name the first of the strip's others that has one of its own; the genus the next one's; the place the lead's
   * first native region, as its region page. A search's link sets the box, as typing it does; the address is its fallback.
   */
  const tries = $derived.by(() => {
    const out: Array<{ label: string; href: string; sci?: boolean; search?: string }> = [];
    const first = lead ? { name: lead.name, slug: lead.slug } : data.featured[0];
    if (first) out.push({ label: first.name, href: `/species/${first.slug}`, sci: true });
    const rest = data.featured.filter((f) => f.slug !== first?.slug);
    const named = rest.find((f) => f.common && f.common.toLowerCase() !== genusOf(f.name).toLowerCase());
    if (named?.common) out.push({ label: named.common.toLowerCase(), href: `/search?q=${encodeURIComponent(named.common.toLowerCase())}`, search: named.common.toLowerCase() });
    const g = rest.find((f) => f !== named && genusOf(f.name) !== genusOf(first?.name ?? ''));
    if (g) out.push({ label: genusOf(g.name), href: `/genus/${slugify(genusOf(g.name))}`, sci: true });
    const r = lead ? data.leadRegion : null; // read on the server (round 208)
    if (r && has('/region')) out.push({ label: `plants native to ${r.label}`, href: `/region/${r.slug}` });
    return out;
  });
  /** A "Try" search: put in the box, as if typed (the address `/?q=` is the link's fallback with no script). */
  function trySearch(e: MouseEvent, text: string) {
    e.preventDefault();
    // The front page's large box (round 104) takes the words and opens its panel; elsewhere the catalogue's box, as before.
    if (frontSearch) { frontSearch.fill(text); return; }
    q = text;
    document.getElementById('search')?.focus();
  }
  let frontSearch = $state<ReturnType<typeof SiteSearch> | undefined>(undefined);
  const openRow = $derived(data.rows.find((r) => r.id === data.open));
  const rowDesc = $derived(openRow ? `${openRow.label}: ${fmtN(openRow.count)} species in the reference, ${fmtN(openRow.withClimate)} with a habitat climate; every figure sourced.` : '');
  /** Species per page of an opened row (the server's HOME_ITEMS). */
  const ITEMS = 240;
  const partHref = (id: string, part: number) => `?by=${data.by}${chip !== 'all' ? `&chip=${chip}` : ''}&open=${id}${part > 0 ? `&part=${part}` : ''}`;
  const rowHref = (id: string) => `?by=${data.by}${chip !== 'all' ? `&chip=${chip}` : ''}${id === data.open ? '' : `&open=${id}`}`;
  /** The genera of "Popular genera" while that chip is on, for its search (round seventy-five); the server sends them only then. */
  const grownNames = $derived(new Set(data.grown?.names ?? []));
  /* ---- your species ---- */
  // A tile's data: a catalogue entry, or, until the index is here, the name alone. `missing`: the index is here and has no such species.
  type Tile = { /** the page a missing name's plants say it is an older name of, or GBIF's name for (round eighty-six; review-w W2); `kind` null while not known (the final review's U3), the reference's answer first and the plant's record where the reference is not reached (round eighty-seven, `kindToSay`) */ olderOf?: { name: string; kind: OlderKind | null }; slug: string; key?: PageId; /** the page's GBIF key, which a grower's plants are matched by (round seventy-eight) */ gbif?: number; name: string; family?: string; common?: string; thumb?: string; /** the photograph's credit, licence first, as the catalogue's tiles say it (round sixty-three, the fix pass; R1, 6b) */ credit?: string; alt?: string; open?: number; climate?: string; missing?: boolean; /** the reference has a photograph, and the grower has it switched off for their own tiles */ thumbOff?: boolean; /** plants filed under their genus: the genus's tile, whose link is its row of the catalogue (round eighty-one, H) */ genus?: boolean };
  const mineTiles = $derived.by(() => {
    const list = [...mine.values()].sort((a, b) => a.name.localeCompare(b.name));
    const bySlug = ownEntries;
    const toTile = (s: { slug: string; name: string; genus?: boolean; olderOf?: string; olderKind?: string }): Tile => {
      // A genus is no species of the index: its tile links its row, which `/species/<genus>` opens (round eighty-one, H).
      if (s.genus) return { slug: s.slug, name: s.name, genus: true };
      const found = bySlug?.get(s.slug) as Tile | undefined;
      // A hybrid's name with its sign, where the index entry has it without (an index made before round eighty-one).
      const e = found && s.name.includes('×') && !found.name.includes('×') && withoutSign(s.name) === withoutSign(found.name) ? { ...found, name: s.name } : found;
      if (!e) return { slug: s.slug, name: s.name, missing: !!bySlug, ...(bySlug && s.olderOf ? { olderOf: { name: s.olderOf, kind: kindToSay(s.olderKind, gbifKind(s.slug, s.olderOf)) } } : {}) };
      // From the whole index (after a search) the entry carries its photograph; an own tile shows it only when switched on.
      return e.thumb && !prefs.referencePhotos ? { ...e, thumb: undefined, alt: undefined, thumbOff: true } : e;
    };
    return { grow: list.filter((s) => s.grown > 0).map(toTile), follow: list.filter((s) => !s.grown && s.followed).map(toTile) };
  });
  /**
   * Of the names a grower's plants carry with the page they were found to belong to (`olderOf`) and no page of their own,
   * those that are GBIF's name for that page's key, by the copy of its sheet the build files under the name, read by hash
   * group as a plant's page reads it (round eighty-six; review-w W1, W2): the tile then says "GBIF's name for", as the
   * plant's page does. Asked once a name.
   *
   * Until the answer is read, and when the group is not reached, the kind is not known, and the tile says only that the
   * reference files the name under that page, as the species page's line does (`wasLine`): "an older name of" there was
   * the false wording W1 took away for GBIF's name (round eighty-six, the final review's U3: Ceropegia alstonii, offline).
   */
  let gbifNamed = $state(new Map<string, string | false | 'asking' | 'unreached'>());
  /** GBIF's name for the page (true), an older name of it (false), or not known (null). */
  const gbifKind = (slug: string, olderOf: string): boolean | null => { const g = gbifNamed.get(slug); return g === olderOf ? true : g === false ? false : null; };
  $effect(() => {
    if (!ownEntries) return;
    for (const s of mine.values()) {
      if (!s.olderOf || ownEntries.has(s.slug) || untrack(() => gbifNamed.has(s.slug) && gbifNamed.get(s.slug) !== 'unreached')) continue;
      gbifNamed.set(s.slug, 'asking');
      const slug = s.slug, want = s.olderOf;
      void gbifNamedOr(s.name).then((g) => { gbifNamed = new Map(gbifNamed).set(slug, isUnreached(g) ? 'unreached' : g && g.name === want ? g.name : false); }, () => { gbifNamed = new Map(gbifNamed).set(slug, 'unreached'); });
    }
  });
  const grownN = $derived(mineTiles.grow.length);
  const followingN = $derived(mineTiles.follow.length);
  const startBrowsing = () => {
    browsing = true;
    q = '';
  };
  const stopBrowsing = () => {
    browsing = false;
    q = '';
    // Round 135: the grower's species view is its own address; from the catalogue's, the switch goes there.
    if (!mineAsked) void goto('/?view=mine');
  };
  /** The climate state in words: a refusal is never shown as an absence. */
  /** A page without a GBIF key (round seventy-nine; `$core/no-gbif`): a page (it has an id) whose entry carries no GBIF key. Its climate is not asked (round eighty-six: "not checked" here was the old word). */
  const keyless = (c: { key?: string; gbif?: number }) => !!c.key && c.gbif == null;
  const climateWord = (c: string, noKey = false) => (c === 'ok' ? 'habitat climate known' : c === 'pending' && noKey ? "habitat climate not asked: GBIF's records were not asked, the page having no GBIF key" : c === 'pending' ? 'habitat climate pending' : c === 'refused' ? 'habitat climate not checked: a source refused or did not answer' : 'no habitat climate derived');
</script>

<!-- The arrow keys between a search's matches (round eighty-five; A16h): one listener, for whichever list is drawn. -->
<svelte:document onkeydown={resultKeys} />

<svelte:head>
  {#if openRow}
    <!-- A genus (or family, or origin) opened by its address is its own page to a crawler: its own title, description and canonical, not the home page's 1,321 times over (round thirty-one, 5). -->
    <title>{openRow.label}, {openRow.count} species · Cultifolio</title>
    <!-- Only what holds for the row: its counts and how many have a climate (round sixty; the self-review's 14, A5). Not "where the
         sources answered": most without one lack it because their records allow none, which is no refusal (round sixty-two; the words review's 11). -->
    <meta name="description" content={rowDesc} />
    <link rel="canonical" href="https://cultifolio.com/?by={data.by}&open={data.open}" />
    <meta property="og:title" content="{openRow.label}, {openRow.count} species · Cultifolio" />
    <meta property="og:description" content={rowDesc} />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Cultifolio" />
    <meta property="og:url" content="https://cultifolio.com/?by={data.by}&open={data.open}" />
    <meta property="og:image" content={openRow.thumb ? imgUrl(photoAt(openRow.thumb, 'medium')) : 'https://cultifolio.com/og.png'} />
    {#if !openRow.thumb}<meta property="og:image:alt" content={OG_ALT} />{/if}
    <meta name="twitter:card" content="summary_large_image" />
  {:else}
    <!-- For every home grower, not one kind of plant (round seventy-four, the owner's decision). -->
    <title>{SITE_TITLE}</title>
    <!-- Under 160 characters, so a search result shows it whole (round sixty). -->
    <meta name="description" content={homeDesc} />
    <link rel="canonical" href="https://cultifolio.com/" />
    <!-- Round 152 (the search hand-off's 46): the site's name for search engines, on the home page only, and nothing else:
         no search box entry, no ratings, no claims (rule 5). -->
    {@html `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebSite', name: 'Cultifolio', url: 'https://cultifolio.com/' })}</script>`}
    <meta property="og:title" content={SITE_TITLE} />
    <meta property="og:description" content={homeDesc} />
    <meta property="og:site_name" content="Cultifolio" />
    <meta property="og:type" content="website" />
    <meta property="og:url" content="https://cultifolio.com/" />
    <meta property="og:image" content="https://cultifolio.com/og.png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <!-- The image's own words: the alt described a line the image does not hold (round sixty-two; the words review's 2). -->
    <meta property="og:image:alt" content={OG_ALT} />
    <meta name="twitter:card" content="summary_large_image" />
  {/if}
  {#if (visitor || !mineAsked) && lead?.photo && !searchMode}
    <!-- The lead's photograph is a visitor's largest first-screen paint since round eighty-seven, and the strip starts
         past a desktop's first screen (1,091 px at 1280): the lead's is preloaded at high priority, and the strip's first
         tile is not, where it once took the bandwidth from the photograph the page leads with (the review of stage 1, S6). -->
    <link rel="preload" as="image" href={lead.photo.src} fetchpriority="high" />
    {#each imgHosts([lead.photo.src]) as h (h)}<link rel="preconnect" href={h} />{/each}
  {:else if (visitor || !mineAsked) && data.featured.length}
    <!-- A visitor's largest first-screen paint is a featured tile on a third party's host: the first is preloaded from the head and the
         hosts of the first three are preconnected, so the handshakes start with the stylesheet (round forty-two, 1). A grower's own
         page replaces the strip after the collection opens; the one small file this costs them is cached by then. -->
    <!-- At every width since round seventy-six: the strip is above the search on a phone too (the owner's decision), and its
         first tile is on a phone's first screen again (round sixty-three, V4, had made it a desktop's only). -->
    <link rel="preload" as="image" href={imgUrl(photoAt(data.featured[0].thumb, 'small'))} fetchpriority="high" />
    {#each imgHosts(data.featured.slice(0, 3).map((c) => c.thumb)) as h (h)}<link rel="preconnect" href={h} />{/each}
  {/if}
</svelte:head>

{#snippet plantsFound()}
  {#if plantHits.length}
    <div class="plantsfound" role="status" data-sveltekit-preload-data="off">
      {#each plantHits.slice(0, 60) as a (a.id)}<a class="azrow accrow" href={plantHref(a)}><span class="im"></span><span><span class="nm"><span class="accno lead">{accNo(a)}</span><PlantName plant={a} /></span><span class="fam">your plant{a.locationId ? ` · ${collection.locationName(a.locationId)}` : ''}</span></span><span class="fig">open →</span></a>{/each}
    </div>
  {/if}
{/snippet}

{#snippet trail(lead: NonNullable<typeof data.lead>)}
  <!-- The chain behind the lead's figure (round eighty-seven); round 271 shows it on the front page under "How it is made". -->
  <table class="trail">
    <tbody>
      <tr><th scope="row">Records</th><td><span class="num">{fmtN(lead.records)}</span> <Term k="wildRecord">wild record{lead.records === 1 ? '' : 's'}</Term> in <span class="num">{fmtN(lead.cells)}</span> grid cell{lead.cells === 1 ? '' : 's'}, inside Kew's native range{#if lead.regions.length}{' '}({lead.regions.join(', ')}){/if}</td></tr>
      <tr><th scope="row">From</th><td>{#if lead.from.download}{#if lead.from.href}<a href={lead.from.href} rel="noopener">GBIF occurrence download</a>{:else}GBIF occurrence download{/if}{#if lead.from.day}{' '}of {dayWords(lead.from.day)}{/if}{:else}GBIF's occurrence search{#if lead.from.day}, asked {dayWords(lead.from.day)}{/if}{/if}</td></tr>
      <tr><th scope="row">Temperatures</th><td>NASA POWER, daily, over {lead.years} years, at the grid cell of a typical spot{#if lead.place}{' '}({lead.place}){/if}{#if lead.lapseM}, corrected for {fmtN(Math.abs(lead.lapseM))}&nbsp;m of elevation{/if}{#if lead.powerDay}; read {dayWords(lead.powerDay)}{/if}</td></tr>
      <tr><th scope="row">Counted only</th><td>records inside Kew's native range and placed to within 10&nbsp;km; <a href="/about/how#records">the rules</a></td></tr>
    </tbody>
  </table>
{/snippet}

{#snippet leadBlock(proof: boolean)}
  {#if lead}
    <!-- The lead (round eighty-seven; plan D1, the owner's look): one figure from the reference and its trail, each part
         read from the species' record (`leadOf`), the day's species chosen by the strip's rule. On a catalogue's address it
         heads the page; on the front page it is the proof under the pitch (round 102), an H2. -->
    <section class="lead" class:proof aria-labelledby="lead-h">
      <div class="leadtext">
        <p class="sechead leadkick">A figure from the reference, and where it came from</p>
        <svelte:element this={proof ? 'h2' : 'h1'} id="lead-h" class="leadh">The coldest night on record at a typical spot where <SpeciesName name={lead.name} /> grows wild: <span class="leadfig">{temp(lead.coldC, units.current, 1).replace(/^-/, '−')}</span>.</svelte:element>
        {#if !proof}
          <!-- A phone's first screen held the figure and its photograph alone, and nothing on it said what the site is (the
               review of stage 1, S7; the owner's decision): on a phone, one sentence of what this is, from the facts line's own
               live counts, under the figure and over the photograph. A desktop's first screen has the facts line itself. -->
          <p class="leadwhat">{fmtN(data.total)} plant species, named as Kew names them, with their wild records and, for {fmtN(data.withClimate)}, the climate where they grow. Free, with no account and no tracking.</p>
        {/if}
          {@render trail(lead)}
          <p class="leadmore"><a href="/species/{lead.slug}">The whole page for <SpeciesName name={lead.name} /></a>{#if lead.slug !== 'welwitschia-mirabilis'} <span class="muted2">(a different species each day, from pages with a habitat climate and an open photograph)</span>{/if}</p>
        </div>
        {#if lead.photo}
          <figure class="leadph">
            <!-- Round 168 (the owner's word): the photograph opens the species' page, as a tile does; its source keeps its link in
                 the credit, where the licence's credit is read (until round 168 the photograph itself went to the source). -->
            <a href="/species/{lead.slug}" tabindex="-1" aria-hidden="true">{#if failedPh.has('lead')}<span class="phfail"><Placeholder name={lead.name} caption="photograph did not load" /></span>{:else}<img src={lead.photo.src} alt="" width="300" height="300" fetchpriority="high" use:failedBeforeHydration={() => phFailed('lead')} />{/if}</a>
            <svelte:element this={failedPh.has('lead') ? 'div' : 'figcaption'} class="leadcap" class:gone={failedPh.has('lead')} aria-hidden={failedPh.has('lead') ? 'true' : undefined}>{#if lead.photo.captive != null}<span id="lead-photo-mark">{markSay(lead.photo.captive)}</span>{' '}{/if}{lead.photo.who}{lead.photo.lic ? `, ${lead.photo.lic}` : ''}, via {#if lead.photo.href}<a class="hit" href={lead.photo.href} rel="noopener" id="lead-photo-source">{lead.photo.via}</a>{:else}{lead.photo.via}{/if}{#if lead.photo.read}, credit read {dayWords(lead.photo.read)}{/if}</svelte:element>
          </figure>
        {/if}
      </section>
  {/if}
{/snippet}

{#snippet featured(titled: boolean | string = false, n = 0, list: typeof data.featured = data.featured)}
  <!-- One strip, drawn once, at every width: between the welcome and the search, where a desktop has always had it (round
       seventy-six, the owner's decision). Round sixty-three (V4) drew a second copy after the first three catalogue rows on
       a phone, so the search and a row were on Safari's first screen; on the owner's iPhone it read as three random plants
       dropped into the A section of the list. -->
  <section class="featured" aria-label="From the reference">
    {#if titled}<h2 class="q grouptitle">{typeof titled === 'string' ? titled : 'From the reference'}</h2>{/if}
    <div class="strip" class:six={n === 6}>
      {#each n ? list.slice(0, n) : list as c, i (c.slug)}
        <a class="ftile" href="/species/{c.slug}">
          <!-- One size by surface, not by pixel density: a 150 px tile at `small` (240 px), never `medium`, which a phone's density promoted every tile to and made the phone's home page seven megabytes (round thirty-five, R2-7). -->
          <!-- The first screen shows two or three tiles at every width now, and the first is preloaded from the head: the first
               three are fetched at once, the first two with priority, the rest of the strip lazily (round thirty-seven, R2-4;
               round forty, R2-5; round seventy-six, measured). A photograph that does not load leaves a placeholder with the
               name, not a blank card (round forty, own). -->
          {#if failedTiles.has(c.slug)}<div class="fph"><Placeholder name={c.name} family={c.family} caption="photograph did not load" /></div>{:else}<img src={imgUrl(photoAt(c.thumb, 'small'))} width="240" height="240" alt="" loading={i < 3 ? 'eager' : 'lazy'} fetchpriority={i < 2 ? 'high' : 'auto'} use:failedBeforeHydration={() => (failedTiles = new Set([...failedTiles, c.slug]))} />{/if}
          <!-- The name and the English name may be cut to one line on a phone; both are whole in the link's name. -->
          <span class="fnm"><SpeciesName name={c.name} /></span>
          {#if commonOr(c)}<span class="fcom">{commonOr(c)}</span>{/if}
          <!-- The photograph's source on the tile, its author and licence on the page it opens (round sixty; rule 1, the round forty-two review G). -->
          <!-- Whole, on as many lines as it takes (round seventy-six; rule 4): two lines cut "Photo: CC BY, Sandy Wolkenberg" to
               "Sandy…" on a phone. The strip's tiles share one grid row, so every tile takes the tallest one's height. -->
          <!-- A photograph that does not load takes its credit with it, but not the credit's height: the strip shrank as the
               photograph failed, and the rows under the reader moved a moment after a fill had put them back (round
               sixty-five; smoke 2819). The same words, hidden, keep the same lines. -->
          {#if tileCredit(c)}<span class="fcred" class:gone={failedTiles.has(c.slug)} aria-hidden={failedTiles.has(c.slug) ? 'true' : undefined}>{tileCredit(c)}</span>{/if}
        </a>
      {/each}
    </div>
  </section>
{/snippet}

{#snippet tile(c: Tile)}
  {@const own = owned.get(c.slug) ?? (c.gbif != null ? owned.get(`key:${c.gbif}`) : undefined)}
  <a class="tile" href="/species/{c.slug}">
    {#if c.thumb}<div class="im"><img src={imgUrl(c.thumb)} alt={c.alt} loading="lazy" use:failedBeforeHydration={(im) => { const box = im.parentElement; im.style.display = 'none'; box?.classList.add('ph'); if (box) box.textContent = 'photograph did not load'; }} /></div>{:else if c.thumbOff}<div class="im"><Placeholder name={c.name} family={c.family} caption="reference photograph off" title="The reference has a photograph; showing it on your own tiles is off" /></div>{:else if c.climate}<div class="im"><Placeholder name={c.name} family={c.family} caption="no open photograph on file" /></div>{:else if c.missing}<div class="im"><Placeholder name={c.name} family={c.family} caption="no page under this name" /></div>{:else if c.genus}<div class="im"><Placeholder name={c.name} caption="genus" /></div>{:else}<div class="im ph">{ownFailed ? 'reference not reached' : 'loading…'}</div>{/if}
    <!-- A genus's tile has no photograph to wait for: it is its row of the catalogue, said so, never "loading…" for good (round eighty-five; review-w W8). -->
    <div class="tx">
      <div class="nm"><SpeciesName name={c.name} /></div>
      <!-- The grower's plant of it, or "following", as a line under the name, not a chip over the photograph (round
           eighty-seven; the review of stage 2's pages, 8). -->
      {#if own?.length}<span class="ownchip" title="You grow {own.length === 1 ? own[0] : own.length + ' of these'}" aria-label="You grow {own.length === 1 ? own[0] : own.length + ' of these'}">{own.length === 1 ? own[0] : `${own.length} plants`}</span>{:else if mine.get(c.slug)?.followed}<span class="ownchip following" title="On your list without a plant of it" aria-label="Following: on your list without a plant of it">following</span>{/if}
      <!-- An English name is set as a name, the family in small capitals: one style for two kinds of words read as one (the merge, round eighty-five; review-w W11). -->
      <div class="fam" class:common={!!commonOr(c) && commonOr(c) !== c.family}>{commonOr(c) ?? ''}</div>
      {#if c.thumb && tileCredit(c)}<div class="cred">{tileCredit(c)}</div>{/if}
      <!-- the index carries the openly licensed count only; the species page's "in range" total is another figure, so this one is named for what it is (round eighteen, 7) -->
      <div class="fig" title={c.climate ? climateWord(c.climate, keyless(c)) : undefined}>{c.climate === 'ok' ? `${c.open ? `${c.open} open record${c.open === 1 ? '' : 's'}` : 'habitat climate'}` : c.climate === 'pending' && keyless(c) ? 'climate not asked' : c.climate === 'pending' ? 'climate pending' : c.climate === 'refused' ? 'climate not checked' : c.climate ? 'no habitat climate' : c.genus ? 'genus: its row of the catalogue' : c.missing && c.olderOf ? olderWords(c.olderOf.name, c.olderOf.kind) : ''}</div><!-- a name with no page and no word of one: the caption says "no page under this name", and nothing more is known (round eighty-six; review-w W2: "not in the reference" was said of older names) -->
    </div>
  </a>
{/snippet}

{#snippet regionLinks()}
  {#each foundRegions as r (r.name)}<p class="seccount regionline">{regionSentence(r)} <a href="/?by=origin&open={r.row.id}#g-{r.row.id}">{r.row.label}</a>.</p>{/each}
{/snippet}

{#snippet hit(c: Tile, catalogue = false)}
  <!-- A match as a row, not a tile: five or six fit between the pinned box and a phone's keyboard, and update as the letters go in (round fifty, 2). -->
  <!-- A catalogue hit found by an older name says so, and its page is opened as the older name's address opens it, with the line saying whose name it is (round eighty-one; review-w 5). -->
  <!-- Found by the name of a page merged into it, said as that, and opened as itself: it is first for that name, and the
       name is no older name of this one alone (round eighty-three; "Echeveria peacockii is merged into this page"). -->
  {@const merged = catalogue ? mergedOf(q, c as unknown as Found) : null}
  {@const older = catalogue && !merged ? olderNameOf(q, c as unknown as Found) : null}
  <!-- Or found by a name of its record by another author, said as that (round eighty-two; review 1's 3). -->
  {@const homonym = catalogue && !older && !merged ? homonymOf(q, c as unknown as Found) : null}
  {@const was = older ?? homonym?.name}
  <a class="azrow hitrow" href="/species/{c.slug}{was ? `?was=${encodeURIComponent(was)}` : ''}" data-slug={c.slug}>
    <!-- The thumbnail's letter and the "›" are for the eye: the link's name is the species' (round eighty-one; the desktop review's 7). -->
    <span class="im" aria-hidden="true">{#if c.thumb}<img src={imgUrl(photoAt(c.thumb, 'square'))} width="40" height="40" alt="" loading="lazy" use:failedBeforeHydration={(im) => { const ini = document.createElement('span'); ini.className = 'ini'; ini.textContent = c.name[0] ?? ''; im.replaceWith(ini); }} />{:else}<span class="ini">{c.name[0] ?? ''}</span>{/if}</span>
    <span>
      <span class="nm"><SpeciesName name={c.name} /></span>
      <span class="fam">{[merged ? mergedSentence(merged) : older && isGbifName(older, c as unknown as Found) ? gbifNameWords(older) : older ? `older name: ${older}` : homonym ? `older name under another author: ${homonym.text}` : '', c.common, c.family, c.climate === 'ok' ? 'climate known' : c.climate === 'pending' && keyless(c) ? 'climate not asked' : c.climate === 'pending' ? 'climate pending' : c.climate === 'refused' ? 'climate not checked' : c.climate ? 'no habitat climate' : ''].filter(Boolean).join(' · ')}</span>
    </span>
    <span class="fig" aria-hidden="true">›</span>
  </a>
{/snippet}

{#if settling}
  <div class="skeleton" aria-busy="true" aria-label="Opening your species">
    <div class="sk head"></div>
    <div class="sk line"></div>
    <div class="hgrid">
      {#each [0, 1, 2, 3, 4, 5] as i (i)}<div class="sk tile"></div>{/each}
    </div>
  </div>
{:else if yourView}
  <PageHead title="Species" compact sub="The species you grow, want or are reading up on. The whole reference is one switch away." count="{grownN} you grow{followingN ? ` · ${followingN} following` : ''}">
    <a class="btn pri headadd" href="/plants/new" onclick={(e) => addLeavesExample(e, '/plants/new')}>Add a plant</a>
  </PageHead>

  <!-- The box above Today, focused on a desktop: a returning grower's first act is "find 2026-0013" (round forty-one, R11).
       Its placeholder fits a phone's box; the field number is named in its label (round sixty-two; the grower review's 7). -->
  <div class="stickyhead">
  <div class="toolrow" bind:this={toolrowEl}>
    <input class="searchbar" type="search" placeholder="Search your plants by number or name…" id="search" bind:value={q} onkeydown={openTop} onfocus={pinSearch} aria-label="Search your plants by number, name or field number, and species (on this device)" use:focusOnDesktop />
    {#if searchMode}
      <button class="btn small cancelsearch" type="button" onclick={cancelSearch}>Cancel</button>
    {:else}
      <!-- A switch of view on this page, not a move to another address: the one toggle group, not a nav of buttons marked current (round fifty-eight; the accessibility review). -->
      <ToggleGroup class="viewseg" label="Which species" options={[{ value: 'mine', label: 'Your species' }, { value: 'all', label: `All ${fmtN(data.total)}` }]} value="mine" onchange={(v) => { if (v === 'all') startBrowsing(); }} />
    {/if}
  </div>
  </div>

  <!-- Hidden while a search is typed, not unmounted: it was built again on every cleared box (round fifty-two, 5). -->
  <!-- Round 208: asked only on this view, not in a visitor's first download; the view waits for it under the skeleton. -->
  <div hidden={!!q.trim()}>{#if TodayC}<TodayC />{:else if !todayOut}<div class="today-wait" aria-busy="true" aria-label="Opening Today"></div>{/if}</div>

  {#if q.trim()}
    {@render plantsFound()}
    {#if ownHits.length}
      <p class="seccount" style="margin: 8px 0" role="status">{fmtN(ownHits.length)} of your species {ownHits.length === 1 ? 'matches' : 'match'}{plantHits.length ? '' : ' · Enter opens the first'}</p>
      <div class="rows hits" data-sveltekit-preload-data="off">
        {#each ownHits.slice(0, 60) as c (c.slug)}{@render hit(c)}{/each}
        {#if ownHits.length > 60}<p class="seccount">{ownHits.length - 60} more: type more of the name.</p>{/if}
      </div>
    {:else if !plantHits.length}
      <div class="emptybox"><p class="muted">None of your plants or species matches.</p></div>
    {/if}
    <!-- Searched here, on the device; the catalogue is one deliberate step away, and that step is the one on which the text leaves the device (round forty, R2-1). -->
    <p class="seccount" style="margin-top: 10px"><button class="linkish" type="button" id="search-catalogue" onclick={searchTheCatalogue}>Search the whole reference for “{q.trim()}”</button></p>
  {:else}
    {#if ownFailed}
      <p class="seccount" style="margin-top: 14px">The reference could not be reached, so your tiles show no photographs or climate. <button class="linkish" type="button" onclick={retryOwn}>Try again</button></p>
    {/if}
    {#if mineTiles.grow.length}
      <h2 class="q grouptitle">You grow</h2>
      <div class="hgrid mine" data-sveltekit-preload-data="off">
        {#each mineTiles.grow as c (c.slug)}{@render tile(c)}{/each}
      </div>
      <!-- The offer after the tiles, one line: it was a heading, a link and a paragraph between the grower and their plants (round fifty, 1). -->
      {#if [...mineTiles.grow, ...mineTiles.follow].some((c) => c.thumbOff)}
        <div class="offer"><RefPhotoOffer link what="the reference’s photographs on your tiles" /></div>
      {/if}
    {/if}
    {#if mineTiles.follow.length}
      <h2 class="q grouptitle">Wanted</h2>
      <div class="hgrid mine" data-sveltekit-preload-data="off">
        {#each mineTiles.follow as c (c.slug)}{@render tile(c)}{/each}
      </div>
    {/if}
    <!-- The grower's pinned views, with what changed in each since (round eighty-seven, C6; the browse agent's section). -->
    <PinnedViews />
    {#if mineTiles.grow.length + mineTiles.follow.length < 6 && data.featured.length}
      {@render featured(true)}
    {/if}

  {/if}
{:else}
  <!-- While a search is typed on a phone the head steps aside with the strip and the chips: the box is the page then (round fifty, 2). -->
  {#if front}
    <!-- The front page (round 102): what the site is, first. Every count is the index's; every claim is /about's own. -->
    {#if frontIdle}
      <section class="frontpitch" aria-labelledby="front-h">
        <p class="sechead frontkick">A reference for the plants people grow</p>
        <!-- Round 271 (UX-5 part 3, items 1 to 3; amendment 1, the owner's ruling): the three parts of the site, the second in
             green. Where a species has no native range or is a cultigen its page says so; the owner does not count this
             headline as a break of rule 5. One line under it, with the source link on "open source" (amendment 4). -->
        <h1 id="front-h"><span>Where each plant grows wild.</span> <span class="hg">How others grow it.</span> <span>A record of your own.</span></h1>
        <p class="frontwhat">{fmtN(data.total)} species, every figure with its source. Free and <a href="/about#source">open source</a>, with no account.</p>
        <!-- Round 280 (the layout-shift audit, 9): drawn from the first paint where the device's hint says a collection is kept
             (html[data-mine], app.html), its counts filled once the collection opens; it used to arrive over the search box. -->
        <p class="frontmine small" class:shown={hasMine} id="front-mine"><a href="/?view=mine">Your species</a>{#if hasMine}: {grownN} you grow{followingN ? `, ${followingN} following` : ''}{/if}. <a href="/plants">My plants</a></p>
      </section>
    {/if}
  {:else if leading && lead}
    {@render leadBlock(false)}
    <section class="factsline" aria-label="What this is">
      <p>{fmtN(data.total)} plant species, named as Kew's World Checklist names them, with wild records from GBIF and iNaturalist, and for {fmtN(data.withClimate)} of them the climate where they grow. Free, with no account, no adverts and no tracking. Your own plants stay on your device unless you turn on sync, which is encrypted before it leaves.</p>
    </section>
    <section class="browselate">
      <div>
        <h2 class="sechead">Browse</h2>
        <table class="browse plain">
          <tbody>
            {#each browseRows as b (b.label)}<tr><td><a class="hit" href={b.href}>{b.label}</a></td><td class="note">{b.note}</td><td class="n">{b.n != null ? fmtN(b.n) : ''}</td></tr>{/each}
          </tbody>
        </table>
      </div>
      {#if lately.length}
        <div>
          <h2 class="sechead">Changed lately</h2>
          {#each lately as c, i (i)}<div class="lateline"><span class="d">{dayWords(c.date)}</span><span>{c.text}</span></div>{/each}
          <p class="latemore">{#if has('/changes')}<a class="hit" href="/changes">Every round's record</a>{:else}<a href="https://github.com/zomethingje-eng/cultifolio/tree/main/docs">Every round's record</a>{/if}</p>
        </div>
      {/if}
    </section>
  {/if}
{#if !leading && !front}
  <div class="headwrap" class:searching={searchMode} class:withwelcome={showWelcome}>
  <!-- To a visitor the head says what this is in three short lines, not a 62-word sentence that read as a disclaimer, and then
       shows it: one species' figures and its chart, as its page shows them (round sixty; visitor 1, the self-review's
       experience item 1). To a grower it is the catalogue's head, as before. -->
  <PageHead title={visitor ? 'Cultifolio' : 'Species'} kick="Reference" compact countRow count="{fmtN(data.total)} species · {fmtN(data.withClimate)} with habitat climate{ownedN ? ` · ${ownedN} you grow` : ''}">
    {#if !visitor}<a class="btn pri headadd" href="/plants/new" onclick={(e) => addLeavesExample(e, '/plants/new')}>Add a plant</a>{/if}
  </PageHead>
  {#if visitor}
    <ul class="pitch">
      <!-- The species count, the live figure the head shows too (round seventy-four: the owner's words for every home grower,
           with the count the coordinator asked for, in place of round sixty-one's one count per screen, visitor 22). -->
      <!-- On a phone this line alone is the introduction, so the
           search, the grouping and a whole catalogue row fit above the tab bar (round sixty-two; outside review A10, B1). -->
      <li>A reference for the plants people grow, {fmtN(data.total)} species so far, each with its habitat climate where its records allow one.</li>
      <!-- Precise, and said first: the templates were written once, and nothing is written for one species (round sixty-one; visitor 11). -->
      <li>Every figure names its source. Nothing about a species is written per page by a person or by AI, apart from credited quotations (<a href="/about/how#written">how</a>).</li>
      <li>Your plants stay on your device unless you turn on sync. Free and <a href="/about#source">open source</a>, with no account.</li>
    </ul>
  {/if}
  </div>
  {/if}

  <!-- The way in, in one line (round twenty-eight, 13; one line since round fifty, 1: the first screen is for the search, a glimpse of the photographs and the first rows). -->
  {#if showWelcome && !front}
    <!-- The example first: the quickest way to see the record half without typing a plant (round sixty-one; decision 9).
         It opens on Today, the page that shows most of what the record does at once (round sixty-three, V2). What a grower
         gets is said in a few words, each a page the app has (round sixty-three, V3: a visitor "isn't given the knowledge
         of the app's capabilities"); short, so the first screen still holds a whole row on a phone (V4). -->
    <!-- Its first sentence says both halves of the app, on a phone's first screen too, where the pitch waits while this line
         is shown (round eighty-two; the second review's 7). The example is a control of its own, 44 px tall (its 6): it
         was a run of text 20 px tall. -->
    <p class="welcome" id="welcome"><span><span class="wlead"><b>A reference to {fmtN(data.total)} species, every figure sourced, and a record of your own plants, kept on this device.</b></span><span class="wfeat"><b>Keep your plants' record on this device:</b> watering read against each species' habitat season, spaces, seed batches, frost warnings, labels.</span><span class="wacts"><button class="btn small trysample" type="button" id="try-sample-home" onclick={() => { const r = enterExample('/plants'); exampleRefused = r === true ? null : r; }}>See the example collection</button><span><a class="hit" href="/plants/new" onclick={(e) => addLeavesExample(e, '/plants/new')}>add your first plant</a> or <a href="/backup">restore a backup</a></span></span></span><button class="linkish dismiss" type="button" onclick={dismissWelcome} aria-label="Not now" title="Not now">×</button></p>
    {#if exampleRefused}<p class="small" role="status" id="try-sample-home-refused">{notEnteredWords(exampleRefused)}</p>{/if}
  {/if}
  {#if visitor && !searchMode && !front}
    <!-- "Not now" hides the welcome for good; the way in stays, in one line, or a visitor who comes back has to find /plants/new by the tab bar (round forty-one, R9). -->
    <!-- No "nothing leaves it": the about page lists what does (round sixty; words 17). -->
    <!-- Drawn from the server for every visitor and shown by the dismissal's flag before the first paint, as the welcome is
         hidden by it: drawn once the collection had opened, it pushed the rows down 49 px at 750 ms on every load of a
         returning visitor's front page (round sixty-seven; triage-66 V10; R45-8). -->
    <p class="welcome quiet" class:shown={welcomeHidden} id="welcome-after"><a href="/plants/new" onclick={(e) => addLeavesExample(e, '/plants/new')}>Keep a record of your plants</a>. It stays on this device unless you turn on sync.</p>
  {/if}

  {#if visitor && data.featured.length && !searchMode && !front}
    <!-- A stranger sees plants before a list of them: one photographed species from each of the largest genera, by rule,
         rotated daily; above the one toolbar now, so the search, the grouping and the chips sit together (round sixty; visitor 16).
         At every width since round seventy-six (the owner's decision): the list below is unbroken on a phone too. -->
    {@render featured(false)}
  {/if}


  <!-- One toolbar: the search, then Group by, then the chips, then A–Z, the same shape in every grouping and chip
       (round sixty; visitor 16). The letters scroll away under it; A–Z brings them back. -->
  <div class="stickyhead" class:frontidle={frontIdle}>
  <div class="toolrow" class:frontbox={front} class:searching={searchMode} bind:this={toolrowEl}>
    {#if hasMine && !searchMode && !front}
      <!-- round fifty-eight; the accessibility review: the same toggle group as on the grower's view -->
      <ToggleGroup class="viewseg" label="Which species" options={[{ value: 'mine', label: 'Your species' }, { value: 'all', label: `All ${fmtN(data.total)}` }]} value="all" onchange={(v) => { if (v === 'mine') stopBrowsing(); }} />
    {/if}
    {#if frontIdle}
      <!-- One search, the header's, everywhere (round 104; the second hand-off's round 9): the front page's large box is the
           header's engine and rows (Your plants, Browse, Species), its panel under it; the catalogue's list of every species
           matching is its last row (/?q=), which draws the box below as before. -->
      <div class="frontsearch"><SiteSearch bind:this={frontSearch} size="large" id="search" label="Search the reference and your own plants" /></div>
    {:else}
    <input class="searchbar" type="search" placeholder={front ? SEARCH_PLACEHOLDER : 'Search species, genus, family or origin…'} id="search" bind:value={q} onkeydown={openTop} onfocus={pinSearch} aria-label="Search the whole reference" />
    {/if}
    {#if searchMode}
      <!-- Typing is a mode on a phone: the box pinned under the top bar, the strip, the grouping, the chips and the letters out of the way, the matches as rows under it, and Cancel to put the page back (round fifty, 2). -->
      <button class="btn small cancelsearch" type="button" onclick={cancelSearch}>Cancel</button>
    {:else if !front}
      <div class="tools">
        <!-- Links between addresses: the current one is the page (round fifty-eight; the accessibility review). -->
        <nav class="seg" aria-label="Group by">
          {#each ['genus', 'origin', 'family'] as const as b (b)}<a href="?by={b}{chip !== 'all' ? `&chip=${chip}` : ''}" class:on={data.by === b} aria-current={data.by === b ? 'page' : undefined}>{byLabel[b]}</a>{/each}
        </nav>
        <!-- Links between addresses, so the current one is the page, not "true" (round fifty-eight; the accessibility review). -->
        <nav class="chiprow" aria-label="Filter the reference">
          <!-- Each chip named in one phrase: read from its parts, "No climate" was "No climate , 9,711 , 919 not checked" to a
               screen reader (round eighty-four; outside review A13). The name starts with the chip's visible words. -->
          <a class="chipbtn" class:on={chip === 'all'} aria-current={chip === 'all' ? 'page' : undefined} href="?by={data.by}" data-sveltekit-noscroll aria-label="All: {fmtN(data.total)} species">All<span class="sep0">{', '}</span><span class="n">{fmtN(data.total)}</span></a>
          <!-- "Popular genera" (round seventy-five, the owner's decision; "Most grown" until round eighty-two, the second review's
               3: the measure is a genus's, not a count of growers): the species of the genera most observed in cultivation, a
               filter like the others, off by default and the same on every device; the about page says how they are chosen. -->
          {#if data.grown}<a class="chipbtn" class:on={chip === 'grown'} aria-current={chip === 'grown' ? 'page' : undefined} href="?by={data.by}&chip=grown" title="The species of the {data.grown.genera === 1 ? 'genus' : `${fmtN(data.grown.genera)} genera`} most observed in cultivation on iNaturalist" data-sveltekit-noscroll aria-label="Popular genera: {fmtN(data.grown.species)} species">Popular genera<span class="sep0">{', '}</span><span class="n">{fmtN(data.grown.species)}</span></a>{/if}
          <a class="chipbtn" class:on={chip === 'climate'} aria-current={chip === 'climate' ? 'page' : undefined} href="?by={data.by}&chip=climate" data-sveltekit-noscroll aria-label="Climate known: {fmtN(data.withClimate)} species">Climate known<span class="sep0">{', '}</span><span class="n">{fmtN(data.withClimate)}</span></a>
          <a class="chipbtn" class:on={chip === 'noclimate'} aria-current={chip === 'noclimate' ? 'page' : undefined} href="?by={data.by}&chip=noclimate" data-sveltekit-noscroll aria-label="No climate: {fmtN(noneN)} species{chipRest ? `; besides them, ${chipRest}` : ''}" title="{fmtN(noneN)} with no habitat climate derived{chipNc ? `; besides them, ${chipNc} (not asked: the page has no GBIF key, so its records were not asked; not checked: a source did not answer)` : ''}{data.pending ? `, ${fmtN(data.pending)} pending` : ''}">No climate<span class="sep0">{', '}</span><span class="n">{fmtN(noneN)}</span>{#if chipRest}<span class="nc"><span class="sep0">{', '}</span>{chipRest}</span>{/if}</a>
        </nav>
        <!-- Kept in place with no index to show (regions), so the toolbar does not change shape (round sixty; visitor 16). -->
        {#if data.letters.length > 1}<a class="btn small azbtn" href="#letters" aria-label="A–Z, show the letter index" onclick={(e) => { e.preventDefault(); showLetters(); }}>A–Z</a>{:else}<button class="btn small azbtn" class:noaz={data.letters.length <= 1} type="button" onclick={showLetters} aria-label="A–Z, show the letter index" aria-hidden={data.letters.length <= 1 ? 'true' : undefined} tabindex={data.letters.length <= 1 ? -1 : undefined} disabled={data.letters.length <= 1}>A–Z</button>{/if}
      </div>
    {/if}
  </div>
  </div>

  {#if searchedLine && searchMode}<p class="seccount relaxed" role="status">{searchedLine}</p>{/if}

  {#if frontIdle}
    <!-- The front page under its box (round 102): where to start, then the day's figure as the proof, the principles, the
         ways to browse beside what changed, six plants and the record's invitation. -->
    {#if tries.length}<p class="tries"><span class="trylabel">Try</span>{#each tries as t (t.href)}<a href={t.href} onclick={t.search ? (e) => trySearch(e, t.search!) : undefined}>{#if t.sci}<SpeciesName name={t.label} />{:else}{t.label}{/if}</a>{/each}</p>{/if}
    <!-- Round 271 (UX-5 part 3, item 5): from 900 px, beside the search, the three parts, each a link to its block below. -->
    <nav class="frontindex" aria-label="The parts of the site">
      <a href="#front-ref"><span class="ixn">1</span><span class="ixh">The reference</span><span class="ixd">The habitat climate of {fmtN(data.withClimate)} species, month by month, with every source named.</span></a>
      <a href="#front-growers"><span class="ixn">2</span><span class="ixh">From growers</span><span class="ixd">Signed, dated reports of what growers did. The site gives no advice of its own.</span></a>
      <a href="#front-plants"><span class="ixn">3</span><span class="ixh">My plants</span><span class="ixd">Your collection, spaces, seed batches and log, kept on your device unless you turn on sync.</span></a>
    </nav>
    {#if lead}
      <!-- Round 271 (item 6): the hero card for the species the page picks (round 135: Welwitschia mirabilis, else the
           day's strip): its photograph with the name and Kew's native regions over it, the year chart in the species page's
           months, the six tiles on its own record, the sources with the day read, and the photograph's credit. -->
      <section class="fronthero" aria-labelledby="hero-h">
        {#if lead.photo}
          <figure class="leadph heroph">
            <a href="/species/{lead.slug}" tabindex="-1" aria-hidden="true">{#if failedPh.has('hero')}<span class="phfail"><Placeholder name={lead.name} caption="photograph did not load" /></span>{:else}<img src={lead.photo.src} alt="" width="400" height="240" fetchpriority="high" use:failedBeforeHydration={() => phFailed('hero')} />{/if}</a>
            <figcaption class="heroname"><h2 id="hero-h"><SpeciesName name={lead.name} /></h2>{#if heroNative}<p>Native to {heroNative}</p>{/if}</figcaption>
          </figure>
        {:else}
          <h2 id="hero-h" class="heroname plain"><SpeciesName name={lead.name} /></h2>
        {/if}
        {#if data.leadSix}
          <div class="heroyear">
            <p class="sechead">{heroMine ? 'The year in your months' : 'The year at the habitat'}</p>
            <YearStrip months={data.leadSix.months} shift={heroShift} words="Days and nights by month, with rain below{heroMine ? ', in your months' : ', in the habitat\'s own months'}. From {fmtN(lead.records)} wild record{lead.records === 1 ? '' : 's'} in {fmtN(lead.cells)} grid cell{lead.cells === 1 ? '' : 's'}." />
          </div>
          <div class="frontsix" id="front-six">
            <HabitatLine {...data.leadSix} units={units.current} page="/species/{lead.slug}" href="/species/{lead.slug}#s-climate" coldHref="/species/{lead.slug}#{data.leadSix.extremes ? 'hardiness' : 's-climate'}" />
          </div>
        {/if}
        <p class="herosrc">{#if heroSrc}<span>{heroSrc}</span>{/if}<a class="hit" href="/species/{lead.slug}">The whole page →</a></p>
      </section>
      {#if lead.photo}<p class="herocredit" class:gone={failedPh.has('hero')} aria-hidden={failedPh.has('hero') ? 'true' : undefined}>Photograph: {#if lead.photo.captive != null}<span id="lead-photo-mark">{markSay(lead.photo.captive)}</span>{' '}{/if}{lead.photo.who}{lead.photo.lic ? `, ${lead.photo.lic}` : ''}, via {#if lead.photo.href}<a class="hit" href={lead.photo.href} rel="noopener" id="lead-photo-source">{lead.photo.via}</a>{:else}{lead.photo.via}{/if}.</p>{/if}
    {/if}
    <div class="frontparts">
      <!-- Item 7, with amendments 4 and 5: the count, the range rule and the site's one name for the records. -->
      <section class="part" id="front-ref" aria-labelledby="front-ref-h">
        <p class="sechead partn">1 · The reference</p>
        <h2 id="front-ref-h">Where each plant grows wild</h2>
        <p class="partwhat">A habitat climate for <b>{fmtN(data.withClimate)} of {fmtN(data.total)}</b> species, month by month, worked out from <Term k="wildRecord">wild records</Term>. Only records inside a species' native range are used. Set two side by side.</p>
        {#if data.pair}
          {@const [a, b] = data.pair}
          <div class="pair" id="front-pair">
            <div class="pairhead">
              {#each data.pair as p (p.slug)}<a class="pairsp" href="/species/{p.slug}">{#if p.photo && failedPh.has(`pair:${p.slug}`)}<span class="pairnoph"><Placeholder name={p.name} caption="photograph did not load" /></span>{:else if p.photo}<img src={p.photo.src} alt="" width="160" height="110" loading="lazy" use:failedBeforeHydration={() => phFailed(`pair:${p.slug}`)} />{:else}<span class="pairnoph"></span>{/if}<span class="pn"><SpeciesName name={p.name} /></span>{#if p.place}<span class="pp">{p.place}</span>{/if}</a>{/each}
            </div>
            <table class="pairt">
              <caption class="vh">{a.name} and {b.name}, five figures from their species pages</caption>
              <thead class="vh"><tr><th scope="col">Figure</th><th scope="col">{a.name}</th><th scope="col">{b.name}</th></tr></thead>
              <tbody>
                {#each PAIR_ROWS as r (r.key)}<tr class={r.cls}><th scope="row">{r.label}</th>{#each data.pair as p (p.slug)}<td>{r.cell(p, units.current)}{#if r.note?.(p)}<small> {r.note(p)}</small>{/if}</td>{/each}</tr>{/each}
              </tbody>
            </table>
            {#each pairSrc as l (l.name ?? '')}<p class="pairsrc">{#if l.name}<i>{l.name}</i>:{' '}{/if}{l.text}</p>{/each}
            <p class="pairfoot"><span>Each figure from its species page.</span> <a class="hit" href={pairHref(a.slug, b.slug)} id="front-pair-compare">Compare these two →</a></p>
          </div>
          <!-- Round 309 (D85): each photograph's credit whole (who, licence, via), and hidden with its room kept when that photograph
               did not load; each is its own sentence, so what remains reads as a whole credit. -->
          {#if pairShot.length}<p class="herocredit" class:gone={pairShot.every((p) => failedPh.has(`pair:${p.slug}`))}>Photographs:{#each pairShot as p (p.slug)}{' '}<span class="pcred" class:gone={failedPh.has(`pair:${p.slug}`)}>{p.photo!.who}{p.photo!.lic ? `, ${p.photo!.lic}` : ''}, via {p.photo!.via}.</span>{/each}</p>{/if}
        {/if}
      </section>
      <!-- Item 8, with amendment 2: the count of live reports and the newest first report, the one kind the editor has read
           (reports\2026-12-16-271-report-card.md). No report: the sentence without its count. Not read: no count either. -->
      <section class="part" id="front-growers" aria-labelledby="front-growers-h">
        <p class="sechead partn">2 · From growers</p>
        <h2 id="front-growers-h">How others grow it</h2>
        <p class="partwhat">{#if data.growersFront?.n}<b>{fmtN(data.growersFront.n)} report{data.growersFront.n === 1 ? '' : 's'}</b> so far, each signed and dated.{:else}Each report is signed and dated.{/if} The site gives no care advice of its own. Growers say what they did, under their names.</p>
        {#if data.growersFront?.card}
          {@const c = data.growersFront.card}
          <!-- The card's lines are worked out on the server by the growers' cards' rules (`frontCard`): no card code here. -->
          <article class="frontcard" class:loss={c.loss} id="report-{c.rid}" aria-labelledby="report-{c.rid}-h">
            <p class="fcwho"><a href="/growers/{c.grower.id}">{c.grower.name}</a> <span>{c.day}</span></p>
            <p class="fckind">{c.kind}</p>
            <h3 class="fctitle" id="report-{c.rid}-h"><i>{c.name}</i>{c.rest ? `, ${c.rest}` : ''}</h3>
            <p class="fcchips">{#each c.chips as x (x)}<span class="chip">{x}</span>{/each}</p>
            <p class="fcline">{c.where}</p>
            {#if c.evidence}<p class="fcline"><b>From their record:</b> {c.evidence}</p>{/if}
            {#if c.facts.length}<p class="fcline">{c.facts.join(' · ')}</p>{/if}
            {#if c.medium}<p class="fcline"><b>Medium:</b> {c.medium}</p>{/if}
            {#if c.cause}<p class="fcline"><b>What they think killed it:</b> {c.cause}</p>{/if}
            {#if c.words}<p class="fcwords">{c.words}</p>{/if}
            <p class="fcmore"><a class="hit" href="/growers/report/{c.rid}">Read the whole report ›</a></p>
          </article>
        {/if}
        <p class="acts">{#if data.growersFront?.n}<a class="btn" href="/growers/reports">Read growers' reports</a>{/if}<a class="btn" href="/growers/write">Write one</a></p>
      </section>
      <!-- Item 9, with amendments 3 and 4: on a device with plants its own collection, otherwise the example's. -->
      <section class="part" id="front-plants" aria-labelledby="front-plants-h">
        <p class="sechead partn">3 · My plants</p>
        <h2 id="front-plants-h">A record of your own</h2>
        <p class="partwhat">Plants, spaces, seed batches and a log, kept <b>on your device</b> unless you turn on sync. A plant's space, outdoors, in a greenhouse, on a windowsill or under lights, is shown beside its habitat. No account, no tracking, no analytics, no advertising.</p>
        {#if plantsPreview}
          <div class="pv" id="front-preview" data-of={myPreview ? 'mine' : 'example'}>
            <dl class="pvn"><div><dd>{fmtN(plantsPreview.plants)}</dd><dt>plant{plantsPreview.plants === 1 ? '' : 's'}</dt></div><div><dd>{fmtN(plantsPreview.spaces)}</dd><dt>space{plantsPreview.spaces === 1 ? '' : 's'}</dt></div><div><dd>{fmtN(plantsPreview.batches)}</dd><dt>seed batch{plantsPreview.batches === 1 ? '' : 'es'}</dt></div></dl>
            <ul class="pvrows">{#each plantsPreview.rows as r (r.no)}<li><span class="pvno">{r.no}</span><span class="pvname"><SpeciesName name={r.name} /></span><span class="pvwhat">{r.what}</span></li>{/each}</ul>
          </div>
        {/if}
        <div class="acts">
          {#if myPreview}
            <a class="btn pri" href="/plants">Open My plants</a>
            <a class="btn" href="/plants/new" onclick={(e) => addLeavesExample(e, '/plants/new')}>Add a plant</a>
          {:else}
            {#if live}<button class="btn pri trysample" type="button" id="try-sample-home" onclick={() => { const r = enterExample('/plants'); exampleRefused = r === true ? null : r; }}>See the example collection</button>{:else}<a class="btn pri trysample" id="try-sample-home" href="/plants?example=1">See the example collection</a>{/if}
            <a class="btn" href="/plants/new" onclick={(e) => addLeavesExample(e, '/plants/new')}>Add your first plant</a>
          {/if}
        </div>
        {#if exampleRefused}<p class="small" role="status" id="try-sample-home-refused">{notEnteredWords(exampleRefused)}</p>{/if}
      </section>
    </div>
    <div class="frontmade">
      <!-- Item 10: how it is made, with the hero species' record low and the chain it came from. -->
      <section class="part" id="front-how" aria-labelledby="front-how-h">
        <p class="sechead partn">How it is made</p>
        <h2 id="front-how-h">Every figure names its source</h2>
        <p class="partwhat">No text about a species is generated. Each sentence is a quotation, a figure with its source, or a template filled in by a fixed rule.</p>
        {#if lead}
          <div class="chain">
            <p class="chainh">The coldest night on record at a typical spot where <SpeciesName name={lead.name} /> grows wild: <span class="leadfig">{temp(lead.coldC, units.current, 1).replace(/^-/, '−')}</span></p>
            {@render trail(lead)}
          </div>
        {/if}
      </section>
      <!-- Item 11: Browse as now, under its new heading; the doors as chips under the table. -->
      <section class="part browselate front" aria-labelledby="front-browse-h">
        <p class="sechead partn">Browse</p>
        <h2 id="front-browse-h">Find a plant another way</h2>
        <p class="partwhat">Every list is made by a stated rule.</p>
        <table class="browse plain">
          <tbody>
            {#each browseRows as b (b.label)}<tr><td><a class="hit" href={b.href}>{b.label}</a></td><td class="note">{b.note}</td><td class="n">{b.n != null ? fmtN(b.n) : ''}</td></tr>{/each}
          </tbody>
        </table>
        {#if data.doors.length}<p class="doors" id="front-doors">{#each data.doors as d (d.label)}<a class="door" href={d.href} title={d.families.join(', ')}>{d.label}<span class="vh">{` (${d.families.join(', ')})`}</span> <span class="dn">{fmtN(d.n)}</span></a>{/each}</p>{/if}
        <p class="latemore"><a class="hit" href={has('/browse') ? '/browse' : '/?by=genus'}>All {fmtN(data.total)} species</a>{#if has('/views')}{' · '}<a class="hit" href="/random" data-sveltekit-preload-data="off" data-sveltekit-reload>A species at random</a>{/if}</p>
      </section>
    </div>
    {#if data.starters?.length}{@render featured('A few to start with', 6, data.starters)}{:else if data.featured.length}{@render featured('A few to start with', 6)}{/if}
    <!-- Round 194 (72.17): what changed lately, at the foot, as proof of life. -->
    {#if readers.length}
      <section class="latefoot" aria-labelledby="front-late-h">
          <h2 class="sechead" id="front-late-h">Changed lately</h2>
          {#each readers as c (c.round)}<div class="lateline"><span class="d">{dayWords(c.date)}</span><span>{c.text}</span></div>{/each}
          <p class="latemore">{#if has('/changes')}<a class="hit" href="/changes">Every change, round by round</a>{:else}<a href="https://github.com/zomethingje-eng/cultifolio/tree/main/docs">Every change, round by round</a>{/if}</p>
      </section>
    {/if}
  {/if}

  {#if !searchMode && !front && data.letters.length > 1}
  <div class="filters" bind:this={filtersEl}>
    <nav class="letters" id="letters" aria-label="Jump to a letter" aria-busy={jumping ? 'true' : undefined} bind:this={lettersEl}>
      {#each data.letters as l (l)}<a href="?by={data.by}{chip !== 'all' ? `&chip=${chip}` : ''}&from={l}#l-{l}" class:busy={jumping === l} onclick={(e) => { e.preventDefault(); jumpToLetter(l); }}>{l}</a>{/each}
      <span class="sr" role="status">{jumping ? `Fetching the rows from ${jumping}…` : ''}</span>
    </nav>
  </div>
  {/if}

  {#if flat}
    {#if q.trim()}{@render plantsFound()}{/if}
    {#if searchFailed}
      <p class="seccount" style="margin-top: 14px" role="status">{searchFailed.kind === 'offline' ? 'Offline: searching the reference needs a connection. Your own plants are under “Your species”.' : searchFailed.kind === 'limited' ? limitSentence(searchFailed.wait) : searchFailed.kind === 'unread' ? 'The search could not be read just now.' : searchFailed.kind === 'refused' ? 'The server refused this search just now.' : 'The reference could not be reached.'} <button class="linkish" type="button" onclick={retrySearch}>Try again</button></p>
    {:else if keepLocal && collection.ready}
      <!-- Kept on this device: the text is one of the grower's plants' (round forty-nine, 3), so the catalogue was not asked, and the page says so rather than "nothing matches" (round eighty-one; rule 2). -->
      <p class="seccount" style="margin-top: 14px" role="status" id="kept-local">The reference was not searched for “{q.trim()}”: it {plantHits.length ? 'matches your own plants' : 'looks like one of your plant numbers'}, so it stayed on this device. <button class="linkish" type="button" onclick={searchTheCatalogue}>Search the reference for it</button></p>
    {:else if (searching || keepLocal || answered !== q.trim()) && !found.length}
      <p class="seccount" style="margin-top: 14px" role="status">Searching…</p>
    {:else if !found.length && relaxedFor?.narrow === true}
      <!-- Too common to list (round seventy-seven): the server answers no hits and says why, so the page never says "nothing matches". -->
      <p class="seccount" style="margin-top: 14px" role="status">{narrowSentence(q)}</p>
      {@render regionLinks()}
    {:else if !shownFound.length}
      <!-- A way forward, not a dead end: what the reference is, and the record that works without it (round fifty-eight). -->
      {#if foundHeld && chip === 'all'}
      <!-- The genus that is held (round 104; the third hand-off's 15a): the first word is a genus here, the rest no name of it.
           The sentence says nothing of what the other words are, and lists none of the genus's species as hits (rule 3). -->
      <div class="emptybox" id="held"><p class="muted">No name in the reference is spelt “{q.trim()}”. It has {fmtN(foundHeld.n)} species of <i>{foundHeld.genus}</i>: <a href="/genus/{foundHeld.slug}">{foundHeld.n === 1 ? 'that one' : 'all of them'}</a>. The reference lists species (<a href="/about/how#list">which ones</a>), so a cultivar or a trade name has no page of its own. You can still <a href="/plants/new?species={encodeURIComponent(q.trim())}" onclick={(e) => addLeavesExample(e, `/plants/new?species=${encodeURIComponent(q.trim())}`)}>add it as a plant</a>. Its record works without a species page.</p></div>
      {:else}
      <div class="emptybox"><p class="muted">Nothing in the reference matches “{q.trim()}”{chip !== 'all' && found.length ? ` with the chip on (${fmtN(found.length)} without it)` : ''}. It has a fixed list of {fmtN(data.total)} species (<a href="/about/how#list">which ones</a>), so a plant you grow may not be on it. You can still <a href="/plants/new?species={encodeURIComponent(q.trim())}" onclick={(e) => addLeavesExample(e, `/plants/new?species=${encodeURIComponent(q.trim())}`)}>add it as a plant</a>. Its record works without a species page.</p></div>
      {/if}
    {:else}
      <p class="seccount" style="margin: 8px 0" role="status">{countSentence({ loaded: found.length, shown: shownFound.length, total: foundTotal, kept: foundKept, of: data.total, chip: chip !== 'all' })} · Enter opens the first</p>
      {@render regionLinks()}
      <div class="rows hits">
        {#each shownFound as c (c.slug)}{@render hit(c, true)}{/each}
      </div>
      <!-- The rest of the answer, a page at a time, or why it cannot be listed (round eighty; review-w 2, review-p 3). -->
      {#if genusRow}<p class="seccount moresearch">Every species of <i>{genusRow}</i> is on <a href="/genus/{slugify(genusRow)}">its genus page</a>.</p>{/if}
      {#if more.more}<p class="seccount moresearch"><button class="btn small" type="button" onclick={showMore} disabled={loadingMore}>{loadingMore ? 'Loading…' : `Show ${fmtN(more.more)} more`}</button></p>{:else if more.narrow}<p class="seccount moresearch">{more.narrow}</p>{/if}
    {/if}
  {:else if !front}
    <div class="rows" class:withletters={data.letters.length > 1} class:own={live} style:padding-bottom={fromPad ? (tailPad ? `calc(100vh + ${tailPad}px)` : '100vh') : tailPad ? `${tailPad}px` : undefined}>
      {#if start > 0}<div class="more before" bind:this={topSentinel}><a class="btn small" href="?by={data.by}{chip !== 'all' ? `&chip=${chip}` : ''}&at={Math.max(0, start - 60)}" onclick={async (e) => { e.preventDefault(); if (!(await growBefore())) location.href = (e.currentTarget as HTMLAnchorElement).href; }}>Earlier {data.by === 'genus' ? 'genera' : data.by === 'family' ? 'families' : 'regions'}</a></div>{/if}
      {#each visibleRows as r, i (r.id)}
        {#if r.letter && (i === 0 || rows[i - 1].letter !== r.letter)}<h2 class="letter" id="l-{r.letter}">{r.letter}</h2>{/if}
        <a class="grow" class:open={r.id === data.open} id="g-{r.id}" href={rowHref(r.id)} data-sveltekit-noscroll aria-expanded={r.id === data.open}>
          {#if r.map}<div class="gmap">{@html r.map}</div>{:else if r.thumb}<div class="gthumb"><img src={imgUrl(photoAt(r.thumb, 'square'))} width="56" height="56" alt="" loading="lazy" use:failedBeforeHydration={(im) => { const box = im.parentElement; im.remove(); if (box) { box.classList.add('mono'); box.setAttribute('aria-hidden', 'true'); box.textContent = r.label[0] ?? ''; } }} /></div>{:else}<div class="gthumb mono" aria-hidden="true">{r.label[0] ?? ''}</div>{/if}
          <div class="gtx">
            <span class="gname" class:sci={data.by === 'genus'}>{r.label}</span>
            {#if r.sub}<span class="d">{r.sub}</span>{/if}
            <span class="st">{fmtN(r.count)} species · {fmtN(r.withClimate)} with climate{#if pendingOf(r)}{' · '}{fmtN(pendingOf(r))} pending{/if}{#each ncParts(r.notChecked ?? 0, (r as { notAsked?: number }).notAsked) as part (part)}{' · '}{part}{/each}</span>
          </div>
          <span class="chev" aria-hidden="true">{r.id === data.open ? '–' : '+'}</span>
        </a>
        {#if r.id === data.open && r.items}
          <div class="hgrid opened">
            {#each r.items as c (c.slug)}{@render tile(c)}{/each}
          </div>
          {#if (r.itemsCount ?? 0) > r.items.length}
            {@const at = r.itemsAt ?? 0}
            <nav class="parts" aria-label="More of {r.label}">
              <span>{fmtN(at + 1)} to {fmtN(at + r.items.length)} of {fmtN(r.itemsCount ?? 0)}</span>
              {#if at > 0}<a class="btn small" href={partHref(r.id, at - ITEMS)} data-sveltekit-noscroll>Previous {ITEMS}</a>{/if}
              {#if at + r.items.length < (r.itemsCount ?? 0)}<a class="btn small" href={partHref(r.id, at + ITEMS)} data-sveltekit-noscroll>Next {Math.min(ITEMS, (r.itemsCount ?? 0) - at - r.items.length)}</a>{/if}
            </nav>
          {/if}
        {/if}
      {/each}
      {#if end < data.rowCount}<div class="more" bind:this={sentinel}><a class="btn small" href="?by={data.by}{chip !== 'all' ? `&chip=${chip}` : ''}&at={end}" onclick={async (e) => { e.preventDefault(); if (!(await growOnce())) location.href = (e.currentTarget as HTMLAnchorElement).href; }}>More of the {fmtN(data.rowCount)} {rowWord(data.rowCount)}</a></div>{/if}
    </div>
    <p class="seccount" style="margin-top: 14px">{fmtN(data.rowCount)} {rowWord(data.rowCount)} · {fmtN(chipSpecies)} species{chip === 'climate' ? ' with habitat climate' : chip === 'noclimate' ? ` without habitat climate: ${fmtN(noneN)} with none derived${chipNc ? `, ${chipNc}` : ''}${data.pending ? `, ${fmtN(data.pending)} pending` : ''}` : ''}{#if chip === 'grown' && data.grown}{' '}in the popular genera, the genera most observed in cultivation on iNaturalist (<a href="/about/how#list">how they are chosen</a>){/if}</p>
  {/if}
{/if}

<style>
  .plantsfound { margin: 12px 0 4px; }
  .moresearch { margin: 12px 0 4px; }
  .regionline { margin: 4px 0 8px; }
  .plantsfound .accrow .nm .accno { font-style: normal; vertical-align: 2px; }
  .welcome { margin: 10px 0 0; font-size: var(--fs-md); color: var(--ink2); line-height: 1.6; display: flex; justify-content: space-between; align-items: center; gap: 8px; }
  /* A little closer on a phone, where the line is four or five lines and the first row must still show (round sixty-three, V4). */
  @media (max-width: 640px) { .welcome { line-height: 1.45; } :global(html:not([data-welcomed])) .welcome:not(.quiet) ~ .stickyhead .toolrow { margin-top: 6px; } }
  .welcome .dismiss { font-size: var(--fs-xl); line-height: 1; padding: 4px 8px; min-height: var(--tap); min-width: var(--tap); text-decoration: none; } /* 44 px under a finger (round sixty; visitor 17) */
  /* The visitor's three lines, then the product itself (round sixty; visitor 1). */
  .pitch { margin: -8px 0 6px; padding-left: 1.1em; font-size: var(--fs-md); color: var(--ink2); line-height: 1.5; display: grid; gap: 2px; max-width: 60rem; } /* each line whole at 1024 px in the desktop's 15 px text (round eighty-two) */
  .pitch li::marker { color: var(--mut); }
  /* On a phone the introduction is its first line alone, one sentence, so the search, the grouping and a whole catalogue
     row are on the first screen; what the other two lines say is on the about page (round sixty-two; outside
     review A10, B1). */
  @media (max-width: 640px) { .pitch { padding-left: 0; list-style: none; } .pitch li:not(:first-child) { display: none; } }
  /* While the welcome line is shown on a phone it is the introduction, under the head's "Species reference", and the
     pitch's sentence waits until it is dismissed: the two were eight lines, and with the welcome saying what a grower
     gets, Safari's page on an iPhone SE (375 × 548) had no room left for a row (round sixty-three, V3 and V4). A device
     that dismissed the welcome draws the pitch from the first paint (`data-welcomed`, set by app.html). */
  @media (max-width: 640px) { :global(html:not([data-welcomed])) .headwrap.withwelcome .pitch { display: none; } }
  /* On a phone the first letter's heading sits right under the letter index that names it: it is kept for a screen
     reader and for `#l-A`, and not drawn, which gave the first row its 46 px (round sixty-three, V4). */
  @media (max-width: 640px) { .rows > h2.letter:first-child { position: absolute; width: 1px; height: 1px; margin: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap; } }
  /* The toolbar's controls after the box: one line on a desktop; on a phone one line under the box that scrolls sideways (round sixty; visitor 16). */
  .tools { display: flex; align-items: center; gap: 8px; flex-wrap: nowrap; min-width: 0; flex: 0 1 auto; overflow-x: auto; scrollbar-width: none; }
  .tools::-webkit-scrollbar { display: none; }
  .tools .chiprow { flex-wrap: nowrap; margin: 0; gap: 6px; }
  .tools .chiprow .chipbtn, .tools .seg { flex: none; }
  @media (max-width: 900px) { .tools { flex-basis: 100%; } }
  .azbtn.noaz { visibility: hidden; }
  .relaxed { margin: 8px 0 0; }
  /* Whole, on as many lines as it takes: one line cut the licence at 200% text ("Photo: CC …"; round sixty-seven, triage-66
     N13), and two cut the author ("Photo: CC BY, Sandy…" on the owner's iPhone; round seventy-six, rule 4). The tiles of a
     row share its height, so the row stays even. */
  .ftile .fcred, .tile .cred { display: block; font-size: var(--fs-xs); color: var(--ink3); overflow-wrap: anywhere; }
  .ftile .fcred { padding: 0 0 8px; margin-top: -4px; }
  .ftile .fcred.gone { visibility: hidden; }
  .tile .cred { margin-top: 2px; }
  /* the grower's main switch: yours or everything; it leads the tool row on both views */
  /* :global, since the switch is the toggle group's own markup (round fifty-eight; the accessibility review). */
  .toolrow :global(.viewseg) { order: -1; }
  @media (max-width: 700px) { .headadd { display: none; } }
  @media (max-width: 640px) { .headwrap.searching { display: none; } } /* the + in the top bar is the phone's add button */
  .toolrow :global(.viewseg > button) { font-weight: 700; }
  @media (max-width: 700px) { .toolrow :global(.viewseg) { flex-basis: 100%; } .toolrow :global(.viewseg > button) { flex: 1; text-align: center; } }
  .welcome a { font-weight: 600; }
  /* A button in the sentence, read and tapped as its links are (round sixty). */
  /* A link's weight and colour, not a pill: the pill's padding took a line on a phone and pushed the first catalogue row under the tab bar (round fifty, 1; the merge of round sixty-one). */
  /* The example's own button, 44 px tall at every width (round eighty-two; the second review's 6), and the two other ways in beside it. */
  .welcome .wacts { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 14px; margin-top: 6px; }
  .welcome .btn.trysample { min-height: 44px; margin: 0; }
  /* A mouse's target on a desktop, as every other button there (the theme's --tap); a finger's 44 px wherever the pointer is coarse or the window narrow. */
  @media (min-width: 701px) and (pointer: fine) { .welcome .btn.trysample { min-height: var(--tap); } }
  /* On a phone, where the pitch waits while this line is shown, its first sentence is the introduction, both halves of the
     app in one sentence, and the list of what the record does waits on its pages, so the strip and the search stay on the
     first screen with the 44 px button (r63v V4's budgets). On a desktop the pitch above says the reference, and this line
     says the record, as before; the ways in follow it on its line, so a catalogue row stays on the first screen (r62bw). */
  @media (max-width: 640px) { .welcome .wfeat { display: none; } }
  @media (min-width: 641px) { .welcome .wlead { display: none; } .welcome .wacts { display: inline-flex; margin: 0 0 0 12px; vertical-align: middle; } }
  /* The chip's "not checked" count, in words, on a line of its own under its number (round eighty-two; the independent
     review's 11): beside it, the chip pushed the toolbar to a second line at 1024 px and the first row off the screen. */
  .chipbtn:has(.nc) { display: inline-flex; flex-wrap: wrap; align-items: baseline; max-width: 13em; padding-top: 3px; padding-bottom: 3px; line-height: 1.25; }
  .chipbtn .nc { flex-basis: 100%; font-size: var(--fs-xs); font-weight: 500; }
  .tile .fam.common { text-transform: none; letter-spacing: 0; font-weight: 500; font-size: var(--fs-sm); color: var(--ink2); }
  /* So the toolbar stays one line at 1024 px with the chip's second count: a little less padding and gap, and a search box
     that may narrow to 170 px, as it already narrows to fit (r62bw's first screen; round eighty-two). */
  @media (min-width: 901px) { .tools .chiprow .chipbtn { padding-left: 11px; padding-right: 11px; } .tools { gap: 6px; } .tools .chiprow { gap: 5px; } .toolrow .searchbar { min-width: 170px; } }
  .welcome.quiet { color: var(--ink3); font-size: var(--fs-md); display: none; }
  :global(html[data-welcomed]) .welcome.quiet, .welcome.quiet.shown { display: flex; }
  /* Round 280: the grower's line, held from the first paint by the device's hint. */
  .frontmine { display: none; }
  :global(html[data-mine]) .frontmine, .frontmine.shown { display: block; }
  /* dismissed on this device: hidden before first paint, by the flag app.html sets, until the state catches up at mount */
  :global(html[data-welcomed]) .welcome:not(.quiet) { display: none; }
  .linkish { padding: 0 4px; font-size: var(--fs-md); }
  .welcome .linkish { color: var(--ink3); margin-left: 4px; }
  /* the featured strip: one row, scrolls sideways on a phone, six-up on a desktop */
  .featured { margin: 12px 0 2px; }
  /* A sampler, not the page: on a phone the tiles are 112px squares, three and a half across, the first one two tiles
     wide so one photograph gets room; on a desktop the six-up grid as before (round fifty, 1). */
  /* The tiles grow with the text past 112 px (7rem at 16 px), so a credit at 200% text is a few lines, not one word a line (round seventy-six). */
  .strip { display: grid; grid-auto-flow: column; grid-auto-columns: max(112px, 7rem); gap: 10px; overflow-x: auto; scroll-snap-type: x proximity; padding: 2px 2px 8px; margin: 0 -2px; scrollbar-width: thin; }
  .ftile:first-child { grid-column: span 2; }
  .ftile:first-child img, .ftile:first-child .fph { aspect-ratio: 2 / 1; }
  .ftile { scroll-snap-align: start; display: block; overflow: hidden; background: transparent; color: inherit; text-decoration: none; }
  .ftile:hover { text-decoration: none; color: inherit; }
  .ftile:hover .fnm { text-decoration: underline; text-underline-offset: 2px; }
  /* `height: auto`, or the img's height attribute (240) beats the aspect ratio: a loaded photograph drew 240 px tall in a
     112 px tile, and the live strip was 320 px high (round sixty-two; outside review A10, B1: the fixture's photographs
     never load, so no test saw it). */
  .ftile img { width: 100%; height: auto; aspect-ratio: 1; object-fit: cover; display: block; background: var(--sunk); border-radius: var(--r-card); }
  .ftile .fph { width: 100%; aspect-ratio: 1; }
  .ftile .fnm { display: block; padding: 6px 0 0; font-family: var(--ui); font-style: normal; font-size: var(--fs-md); font-weight: 400; line-height: 1.2; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ftile .fcom { display: block; padding: 1px 0 8px; font-size: var(--fs-xs); color: var(--ink2); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ftile .fnm:last-child { padding-bottom: 8px; }
  /* On a desktop the photographs are 3 : 2, not square: the strip was 257 px high, and the search and a whole row now fit a first screen of 768 px (round sixty-two; the outside triage's 2). */
  @media (min-width: 701px) { .ftile .fnm { padding: 8px 0 0; font-size: var(--fs-md); white-space: normal; } .ftile .fcom { padding: 2px 0 10px; font-size: var(--fs-sm); } .ftile:first-child { grid-column: auto; } .ftile img, .ftile .fph, .ftile:first-child img, .ftile:first-child .fph { aspect-ratio: 3 / 2; } }
  @media (min-width: 701px) { .strip { grid-auto-columns: minmax(0, 1fr); grid-template-columns: repeat(6, minmax(0, 1fr)); grid-auto-flow: row; overflow: visible; } .ftile:nth-child(n + 7) { display: none; } }
  @media (min-width: 1000px) { .strip { grid-template-columns: repeat(6, minmax(0, 1fr)); } }
  .muted { color: var(--ink3); }
  .grouptitle { font-size: var(--fs-head); font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: var(--mut); margin: 22px 0 8px; }
  .skeleton { margin-top: 22px; }
  .sk { background: var(--sunk); border-radius: var(--r); }
  .sk.head { height: 34px; width: 40%; max-width: 220px; margin-bottom: 12px; }
  .sk.line { height: 14px; width: 70%; margin-bottom: 26px; }
  .sk.tile { aspect-ratio: 1 / 1.15; }
  /* The search row alone stays pinned under the top bar while the list scrolls, at every width (round fifty, 1: the chips
     and the letters used to pin with it on a desktop; the strip now sits between the row and them, and a pinned strip is
     no strip). The block is `display: contents` so the row's containing block is the page and it stays pinned through the
     whole list (round forty-eight, 1). The A–Z button brings the chips and the index back. */
  .stickyhead { display: contents; }
  .stickyhead .toolrow { position: sticky; top: var(--bar-h, 53px); z-index: 40; background: var(--bg); margin: 10px 0 0; padding: 4px 0 8px; border-bottom: 1px solid var(--rule); }
  @media (max-height: 30em) { .stickyhead .toolrow { position: static; } } /* in em: 960 px at 200% text (round sixty-two; the accessibility review, 1) */
  /* Round 339 (r208b 8, GATE-FAILURES' LATE DRAW of round 271): the page's script keeps the scroll itself as a letter's
     window fills in upward (round forty-eight), so the browser's scroll anchoring is off in the rows; but only once the
     page has started (`live`, round 214: set in its mount, before any jump or fill, each of which waits a tick first).
     Off from the first paint, a letter followed with no script (or before the start) had no anchor: when a line above
     changed height after the load event (the lead's "The whole page for …", two lines in the stand-in face and one in
     Source Sans at 1280 px), the heading moved 21.7 px and the browser no longer re-aimed its jump. */
  .rows.own { overflow-anchor: none; }
  .azbtn { display: inline-flex; margin-left: auto; }
  .cancelsearch { margin-left: auto; }
  .filters { margin: 6px 0 0; }
  /* A match as a row: a 40px thumbnail or the initial, the name, the family and whether its climate is known. */
  .hitrow .im { background: var(--sunk); }
  .hitrow .im .ini { font-family: var(--serif); font-style: italic; font-size: var(--fs-xl); color: var(--ink3); }
  .hitrow .nm, .hitrow .fam { display: block; }
  .hitrow .fam { font-size: var(--fs-sm); text-transform: none; letter-spacing: 0; font-weight: 400; color: var(--ink2); }
  .hitrow .fig { font-size: var(--fs-lg); }
  .hits { margin-top: 4px; }
  /* The grower's tiles three across on a phone, two was a screen per four plants (round fifty, 1). */
  @media (max-width: 640px) { .hgrid.mine { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; } }
  .offer { margin: -4px 0 10px; }
  .letters { display: flex; flex-wrap: wrap; gap: 2px; margin: 0 0 2px; }
  /* Wider than a phone, the letters share the line evenly: wrapped by their own width, 26 letters left "Z" alone on a
     second line at 1440 and 1280 px (round eighty; review-w 8). One line from 1000 px, rows of thirteen below it. */
  @media (min-width: 641px) and (max-width: 999px) { .letters a { flex: 0 0 calc(100% / 13 - 2px); min-width: 0; } }
  @media (min-width: 1000px) { .letters { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); } .letters a { min-width: 0; } }
  /* On a phone the letter index is one line that scrolls sideways: wrapped, the live corpus's 25 letters were four lines,
     176 px, between the chips and the first row (round sixty-two; outside review B1). */
  @media (max-width: 640px) { .letters { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; } .letters::-webkit-scrollbar { display: none; } .letters a { flex: none; } }
  .parts { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; margin: 10px 0 16px; font-size: var(--fs-md); color: var(--ink2); }
  .letters a { font-family: var(--ui); font-size: var(--fs-sm); font-weight: 600; color: var(--ink2); min-width: var(--tap); min-height: var(--tap); display: inline-flex; align-items: center; justify-content: center; border-radius: var(--r-sm); }
  .letters a:hover { background: var(--sunk); text-decoration: none; color: var(--ink); }
  /* The letter whose rows are on their way (round eighty-five; A16h): marked at once, and pulsing while they come. */
  .letters a.busy { background: var(--accent-soft, var(--sunk)); color: var(--accent); animation: letterbusy 0.9s ease-in-out infinite alternate; }
  @keyframes letterbusy { from { opacity: 1; } to { opacity: 0.45; } }
  @media (prefers-reduced-motion: reduce) { .letters a.busy { animation: none; } }
  .letters .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  .letter { font-family: var(--ui); font-weight: 600; font-size: var(--fs-sm); letter-spacing: 0.08em; color: var(--ink3); margin: 22px 0 6px; scroll-margin-top: var(--letter-land, 210px); }
  @media (max-width: 640px) { .letter { scroll-margin-top: var(--letter-land-phone, 150px); } } /* the `#l-X` hash without JavaScript: under the pinned search row, not the desktop's whole head */
  /* Round 208, after merge6's gate e: the browser's own jump (a letter tapped before the page has started, or with no
     JavaScript) adds html's scroll-padding-top, calc(var(--bar-h, 49px) + 12px) with the bar not yet measured, to this
     margin; jumpToLetter places the heading at the top bar, the pinned head and 4 px. So the margin is that place less
     61 px. Measured on ?by=genus&from=W on 6 December 2026, alike in Chromium, WebKit and Firefox: the page's jump put W
     at 164.7 px at 390 and 115.7 px at 1280; the browser's, with 150 and 210 here, at 211.1 and 270.9. So 104 and 55, and
     the page's jump, when it starts, finds the heading where it puts it (r208b 8, within 4 px at 390 and 1280). Round 268:
     the shared buttons and fields make the pinned search row taller, and the page's jump put W at 167.4 px at 390 and
     121.2 at 1280 (the mean of Chromium, WebKit and Firefox, 15 December 2026), the browser's at 165.3 and 116.2; so 106
     and 60. */
  .rows { --letter-land: 60px; --letter-land-phone: 106px; }
  .rows { display: flex; flex-direction: column; gap: 0; }
  /* Neither sentinel is a scroll anchor: anchored on the foot's, a page whose rows went in above it kept the foot in view
     and asked for the next chunk, without end (round eighty; the phone review's 1). */
  .more { display: flex; justify-content: center; padding: 18px 0 6px; overflow-anchor: none; } /* a button for a reader without the observer (or without JavaScript, where it does nothing) */
  .grow { display: grid; grid-template-columns: 56px minmax(0, 1fr) 28px; gap: 14px; align-items: center; background: transparent; border-radius: 0; border-top: 1px solid var(--rule2); padding: 8px 4px; color: inherit; text-decoration: none; min-height: 56px; scroll-margin-top: 210px; }
  .grow:hover { text-decoration: none; color: inherit; background: var(--sunk); }
  .grow:hover .gname { text-decoration: underline; text-underline-offset: 2px; }
  .grow.open { background: var(--sunk); border-top-color: var(--ink); }
  .grow .gthumb.mono, .grow .gthumb:empty { display: flex; align-items: center; justify-content: center; font-family: var(--serif); font-style: italic; font-size: var(--fs-2xl); color: var(--ink3); }
  .grow .gthumb { width: 56px; height: 56px; border-radius: 4px; overflow: hidden; background: var(--sunk); }
  .grow .gthumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .grow .gmap { width: 56px; aspect-ratio: 2 / 1; border-radius: var(--r-sm); overflow: hidden; background: var(--map-sea); }
  .grow .gmap :global(.map) { border-radius: 0; aspect-ratio: 2 / 1; }
  .grow .gtx { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 12px; min-width: 0; }
  /* A long family name ("Welwitschiaceae") breaks rather than push the page sideways at 320 px and 200% text (round
     sixty-two, second pass; the self-review's N10, a11y 9: /?by=family was 323 px wide). */
  .grow .gname { font-family: var(--ui); font-weight: 600; font-size: var(--fs-base); color: var(--ink); max-width: 100%; overflow-wrap: anywhere; }
  .grow .gname.sci { font-family: var(--serif); font-style: italic; font-weight: 400; font-size: var(--fs-lg); }
  .grow .d { font-size: var(--fs-md); color: var(--ink2); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 100%; }
  .grow .st { font-family: var(--ui); font-variant-numeric: var(--figs); font-size: var(--fs-sm); color: var(--ink3); flex-basis: 100%; }
  .grow .chev { font-family: var(--ui); font-size: var(--fs-xl); color: var(--ink3); text-align: center; }
  .hgrid.opened { margin: 8px 0 18px; animation: fold 0.2s ease-out; transform-origin: top; }
  @keyframes fold { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: none; } }
  @media (max-width: 700px) { .grow { grid-template-columns: 48px minmax(0, 1fr) 24px; gap: 10px; } .grow .gthumb { width: 48px; height: 48px; } .grow .gmap { width: 48px; } }
  /* The number's chip sits over the top of the tile: a placeholder under it starts below the chip, so the chip no longer
     covers the genus letter (round eighty; the phone review's 9). */
  .ownchip.following { color: var(--mut); font-family: var(--ui); }

  /* The lead (round eighty-seven; plan D1): the figure in a sentence, its trail as a table, the photograph beside it. */
  .lead { display: grid; grid-template-columns: minmax(0, 1fr) 300px; gap: 40px; align-items: start; padding: 40px 0 28px; border-bottom: 1px solid var(--rule); }
  .lead .leadh { margin: 10px 0 0; font-weight: 400; font-size: 2.75rem; line-height: 1.2; text-wrap: pretty; }
  /* Round ninety-one: the figure marked in the icon's sunflower, a stroke behind it on white and a line under it on the dark
     ground (theme.css's --lead-mark and --lead-line); on this page alone. */
  .leadfig { font-variant-numeric: var(--figs); font-weight: 500; white-space: nowrap; background-image: var(--lead-mark); text-decoration: underline var(--lead-line) 5px; text-underline-offset: 8px; -webkit-box-decoration-break: clone; box-decoration-break: clone; }
  .leadkick { margin: 0; }
  .leadwhat { display: none; }
  .trail { margin-top: 18px; border-collapse: collapse; width: 100%; font-size: 0.875rem; }
  .trail tr { border-top: 1px solid var(--rule); }
  .trail tr:last-child { border-bottom: 1px solid var(--rule); }
  .trail th { text-align: left; font-weight: 400; color: var(--mut); width: 150px; padding: 7px 12px 7px 0; vertical-align: top; }
  .trail td { padding: 7px 0; }
  .leadmore { margin: 12px 0 0; font-size: 0.875rem; }
  .muted2 { color: var(--mut); }
  .leadph { margin: 0; }
  .leadph img, .leadph .phfail { width: 300px; height: 300px; object-fit: cover; border-radius: var(--r-card); background: var(--sunk); }
  .leadph figcaption, .leadph .leadcap { margin-top: 6px; font-size: 0.75rem; color: var(--mut); overflow-wrap: anywhere; }
  .factsline { padding: 24px 0; border-bottom: 1px solid var(--rule); }
  /* The front page (round 102): the pitch, the large box, "Try", then the proof and the rest, each under a rule. */
  .frontpitch { padding: 40px 0 20px; max-width: 54rem; }
  .frontkick { margin: 0; letter-spacing: 0.12em; }
  /* Under 420 px the eyebrow keeps room for two lines: in a wider fallback face (Linux's) it wraps where the web face does
     not, and the headline under it moved by a line as the web face arrived (GitHub's gate in WebKit, 17 December:
     r67h engines 4 and r69p P4, 18.6 px, this line's height). */
  @media (max-width: 420px) { .frontkick { min-height: 3.1em; } }
  .frontpitch h1 { margin: 18px 0 0; font-weight: 400; font-size: 2.75rem; line-height: 1.15; text-wrap: balance; }
  .frontwhat { margin: 18px 0 0; font-size: 1.25rem; line-height: 1.6; color: var(--ink2); max-width: 46rem; text-wrap: pretty; } /* pretty: no line of one word ("it." at 1280 px), where the browser has it */
  /* The large box sits in the page, not pinned under the bar, until a search is typed (then it is pinned as ever). */
  .stickyhead.frontidle .toolrow { position: static; border-bottom: 0; margin-top: 4px; }
  /* One search box in view (round 102; the launch review): the bar's stand-in box, which only takes the cursor to the
     page's own, steps aside while the front page's large box is on the page; its place in the bar is kept. */
  :global(html:has(.frontpitch) #topbar .tobox), :global(html:has(main .toolrow.searching) #topbar .tobox) { visibility: hidden; }
  .toolrow.frontbox { max-width: 54rem; }
  .toolrow.frontbox .frontsearch { flex: 1; min-width: 0; }
  .frontsearch :global(.sitesearch) { max-width: none; }
  .frontsearch :global(.site-search-box) { height: 56px; font-size: 1.25rem; padding-left: 18px; border-width: 1.5px; }
  .toolrow.frontbox .searchbar { font-size: 1.25rem; min-height: 56px; padding-left: 18px; border-width: 1.5px; }
  .tries { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 14px; margin: 12px 0 28px; font-size: 0.9375rem; }
  .tries .trylabel { color: var(--mut); }
  .tries a { min-height: var(--tap); display: inline-flex; align-items: center; }
  /* Round 194 (72.5; mock 5a): the doors, as the filter pills are drawn; under Try, the gap closed between the two. */
  .doors { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 0 0 28px; font-size: 0.9375rem; }
  .door { display: inline-flex; align-items: baseline; gap: 6px; min-height: var(--tap); box-sizing: border-box; padding: 6px 14px; border: 1px solid var(--edge); border-radius: 999px; color: var(--ink); text-decoration: none; }
  .door:hover { border-color: var(--ink3); background: var(--sunk); }
  .door .dn { font-size: 0.8125rem; color: var(--mut); font-variant-numeric: var(--figs); }
  .vh { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
  .lead.proof { border-top: 1px solid var(--rule); padding-top: 28px; }
  .lead.proof .leadh { font-size: 2rem; }
  /* Round 271 (UX-5 part 3; board 26): the front page. The headline's three parts, each a line, the second in green. */
  #front-h span { display: block; }
  /* The first phrase always takes the board's two lines ("Where each / plant grows wild."): at 28 px it is 394 px long,
     and in a box of 394 to 400 px (a 428 or 430 px phone) one face kept it on a line and another did not, so the page moved
     as the web face came. 13em is 7.6% under its length in the web face, so it wraps in every face and width. */
  #front-h span:first-child { max-width: 13em; }
  #front-h .hg { color: var(--accent); }
  .frontindex { display: none; }
  /* The hero card: the photograph with the name and the native regions over it, the year, the six, the sources. */
  .fronthero { margin: 4px 0 0; border: 1px solid var(--rule); border-radius: var(--r-card); background: var(--card-bg); overflow: hidden; }
  .heroph { position: relative; margin: 0; }
  .heroph a { display: block; }
  .heroph img, .heroph .phfail { display: block; width: 100%; height: 240px; object-fit: cover; background: var(--sunk); }
  .heroname { position: absolute; left: 0; right: 0; bottom: 0; padding: 32px 14px 10px; color: var(--on-photo); background: linear-gradient(rgba(0, 0, 0, 0), rgba(0, 0, 0, 0.62)); }
  .heroname h2, h2.heroname { margin: 0; font-family: var(--serif); font-weight: 400; font-size: 1.375rem; line-height: 1.2; }
  h2.heroname.plain { position: static; padding: 14px 14px 0; color: var(--ink); background: none; }
  .heroname p { margin: 2px 0 0; font-size: var(--fs-sm); }
  /* White over the photograph's foot: the lead's own `.leadph figcaption` (muted, 0.75rem, a margin) set the caption's
     colour over the line above, and the page's h2 and p their own. */
  .leadph figcaption.heroname { margin-top: 0; font-size: inherit; color: var(--on-photo); }
  figcaption.heroname :is(h2, p) { color: inherit; }
  .heroyear { padding: 12px 14px 6px; }
  .heroyear .sechead { margin: 0 0 6px; }
  .heroyear :global(.ystrip) { display: block; }
  /* Round 345 (round 328's C): the desktop's first paint no longer waits on the photographs. WebKit paints a loading page
     once it counts 200 characters of text or 32 x 32 px of picture; it counts no text in a web font still loading and no
     SVG whose width is a percentage, so at 701 px and wider (no tab bar, whose 18 px icons count on a phone) it counted
     nothing on this page until the load event, which waits on the photographs. The strip's width as a fixed length capped
     at its box draws it as before (100% of its box) and is counted. r345p holds it. */
  .heroyear :global(.ystrip svg) { width: 100vw; max-width: 100%; }
  .fronthero .frontsix { margin: 0; }
  .herosrc { display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; gap: 4px 12px; margin: 0; padding: 10px 14px; border-top: 1px solid var(--rule); font-size: var(--fs-sm); color: var(--mut); }
  /* A photograph that did not load: the placeholder takes the photograph's own box (the rules above and below name both). */
  .phfail { display: block; overflow: hidden; }
  /* Hidden, never removed: a credit taken out of the flow when the photograph's failure came after the first paint moved
     the trail under it 43 px at 390 (r67v V10 on this PC, 17 December; r309e), and the front page's hero and pair credits the
     sections under them. No credit is seen under a photograph that did
     not load, and its room is kept, as the tiles' credits keep theirs. A failed lead's credit is a div, not a figcaption: a
     figure is named by its figcaption even when hidden, so a screen reader heard the credit in the figure's name (r309e). */
  .leadph .leadcap.gone, .herocredit.gone, .herocredit .pcred.gone { visibility: hidden; }
  .herocredit { margin: 6px 0 0; font-size: 0.75rem; color: var(--mut); overflow-wrap: anywhere; }
  /* The parts: one column on a phone, three from 1,100 px; then how it is made beside Browse from 900 px. */
  .frontparts, .frontmade { display: grid; grid-template-columns: minmax(0, 1fr); gap: 36px; padding: 32px 0 8px; }
  .frontmade { border-top: 1px solid var(--rule); margin-top: 28px; }
  .part h2 { margin: 4px 0 8px; font-family: var(--serif); font-weight: 400; font-size: 1.5rem; line-height: 1.25; }
  .part .partn { margin: 0; color: var(--accent); }
  .partwhat { margin: 0 0 14px; color: var(--ink2); line-height: 1.55; }
  .part .acts { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin: 14px 0 0; }
  .pair, .pv, .chain, .frontcard { border: 1px solid var(--rule); border-radius: var(--r-card); background: var(--card-bg); overflow: hidden; }
  .pairhead { display: grid; grid-template-columns: 1fr 1fr; }
  .pairsp { display: grid; align-content: start; gap: 2px; padding: 0 0 10px; color: var(--ink); text-decoration: none; }
  .pairsp + .pairsp { border-left: 1px solid var(--rule); }
  .pairsp img, .pairnoph { display: block; width: 100%; height: 110px; object-fit: cover; background: var(--sunk); }
  .pairsp .pn { padding: 6px 10px 0; font-family: var(--serif); font-size: 1.0625rem; line-height: 1.25; }
  .pairsp:hover .pn { text-decoration: underline; }
  .pairsp .pp { padding: 0 10px; font-size: var(--fs-xs); color: var(--mut); }
  .pairt { width: 100%; border-collapse: collapse; font-variant-numeric: var(--figs); }
  .pairt tr { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); column-gap: 12px; padding: 8px 10px; border-top: 1px solid var(--rule2); } /* each cell its half and a gap, so a cell's words wrap in it, never into the other's */
  .pairt th[scope='row'] { grid-column: 1 / -1; text-align: left; font-weight: 400; font-size: var(--fs-xs); color: var(--mut); }
  .pairt th[scope='row']::before { content: ''; display: inline-block; width: 7px; height: 7px; margin-right: 6px; border-radius: 50%; background: var(--mk); }
  .pairt td { padding: 2px 0 0; font-weight: 600; }
  .pairt td small { font-weight: 400; color: var(--mut); }
  .pairt .m-cold { --mk: var(--m-cold); }
  .pairt .m-heat { --mk: var(--m-heat); }
  .pairt .m-rain { --mk: var(--m-rain); }
  .pairt .m-light { --mk: var(--m-light); }
  /* Round 309: the pair's sources and days, as the hero card's line, above its foot. */
  .pairsrc { margin: 0; padding: 8px 10px 0; border-top: 1px solid var(--rule2); font-size: var(--fs-sm); color: var(--mut); }
  .pairsrc + .pairsrc { border-top: 0; padding-top: 2px; }
  .pairsrc ~ .pairfoot { border-top: 0; }
  .pairfoot { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 4px 12px; margin: 0; padding: 10px; border-top: 1px solid var(--rule2); font-size: var(--fs-sm); color: var(--mut); }
  .frontcard { padding: 12px 14px; }
  .frontcard.loss { border-left: 4px solid var(--m-heat); }
  .frontcard p { margin: 0; }
  .fcwho { display: flex; justify-content: space-between; gap: 8px; font-size: var(--fs-sm); }
  .fcwho span, .fckind { color: var(--mut); font-size: var(--fs-xs); }
  /* The grower's name a whole tap target (r247b): 44 px tall, its extra height taken back by the margins, so the line keeps its height. */
  .fcwho a { display: inline-flex; align-items: center; min-height: var(--tap); margin: -12px 0; }
  .frontcard .fckind { margin-top: 8px; letter-spacing: 0.08em; text-transform: uppercase; }
  .fctitle { margin: 2px 0 6px; font-family: var(--serif); font-weight: 400; font-size: 1.1875rem; line-height: 1.3; }
  .frontcard .fcchips { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px; }
  .fcline { font-size: var(--fs-sm); color: var(--ink2); padding: 5px 0; border-top: 1px solid var(--rule2); }
  .frontcard .fcwords { margin-top: 8px; padding: 10px 12px; border-radius: var(--r-sm); background: var(--accent-soft); font-size: var(--fs-sm); line-height: 1.5; overflow-wrap: anywhere; }
  .frontcard .fcmore { margin-top: 8px; font-size: var(--fs-sm); }
  .pvn { display: flex; gap: 28px; margin: 0; padding: 12px 14px; border-bottom: 1px solid var(--rule2); }
  .pvn div { display: flex; flex-direction: column-reverse; }
  .pvn dd { margin: 0; font-size: 1.375rem; font-variant-numeric: var(--figs); }
  .pvn dt { font-size: var(--fs-xs); color: var(--mut); }
  .pvrows { list-style: none; margin: 0; padding: 0; }
  .pvrows li { display: grid; gap: 1px; padding: 10px 14px; border-top: 1px solid var(--rule2); }
  .pvrows li:first-child { border-top: 0; }
  .pvno { font-family: var(--mono); font-size: var(--fs-xs); color: var(--mut); }
  .pvname { font-size: 1.0625rem; }
  .pvwhat { font-size: var(--fs-xs); color: var(--mut); }
  .chain { padding: 14px 16px; }
  .chainh { margin: 0; font-family: var(--serif); font-size: 1.1875rem; line-height: 1.35; }
  .chain .trail { margin-top: 10px; }
  .browselate.front { display: block; padding: 0; border-bottom: 0; }
  .browselate.front .doors { margin: 14px 0 0; }
  .latefoot { padding: 24px 0; border-top: 1px solid var(--rule); max-width: 46rem; }
  .latefoot h2 { margin: 0 0 8px; }
  @media (min-width: 900px) {
    /* The hero card at the right of the pitch, the search, the "Try" line and the index (the blocks are siblings: their
       {#if}s draw no element), each placed by row; every other block of the page takes the whole width under them. */
    :global(*:has(> section.frontpitch)) { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 400px); grid-template-rows: auto auto auto 1fr; column-gap: 56px; }
    :global(*:has(> section.frontpitch) > *) { grid-column: 1 / -1; }
    section.frontpitch { grid-column: 1; grid-row: 1; }
    .stickyhead.frontidle > .toolrow.frontbox { grid-column: 1; grid-row: 2; } /* the sticky head is display: contents: its row is the grid's item */
    /* The six in the card's 400 px take the species page's tile from 900 px (its left column is 400 px too): three by two,
       the label, the figure on one line, one short line and the source by its name (src/routes/species/[slug]). */
    .fronthero :global(dl.six) { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
    .fronthero :global(.hline) { padding: 12px 14px 10px; }
    .fronthero :global(dl.six .card) { padding: 10px 8px 8px; }
    .fronthero :global(dl.six .fig) { white-space: nowrap; margin: 4px 0 2px; }
    .fronthero :global(dl.six .fig small), .fronthero :global(dl.six .what) { font-size: var(--fs-xs); }
    .fronthero :global(dl.six .long), .fronthero :global(dl.six .nm), .fronthero :global(.hline .htap > span) { display: none; }
    .fronthero :global(dl.six .short), .fronthero :global(.hline .nmline) { display: inline; }
    .fronthero :global(dl.six .src) { padding-top: 4px; }
    p.tries { grid-column: 1; grid-row: 3; }
    nav.frontindex { grid-column: 1; grid-row: 4; align-self: start; display: grid; border-top: 1px solid var(--rule); }
    section.fronthero { grid-column: 2; grid-row: 1 / span 4; align-self: start; margin-top: 40px; }
    section.fronthero + p.herocredit { grid-column: 2; grid-row: 5; }
    .frontpitch h1 { font-size: 3.25rem; line-height: 1.1; }
    .frontindex a { display: grid; grid-template-columns: 22px 150px minmax(0, 1fr); gap: 12px; align-items: baseline; padding: 14px 0; border-bottom: 1px solid var(--rule); color: var(--ink); text-decoration: none; }
    .frontindex .ixn { font-size: var(--fs-xs); color: var(--mut); }
    .frontindex .ixh { font-family: var(--serif); font-size: 1.125rem; }
    .frontindex a:hover .ixh { text-decoration: underline; }
    .frontindex .ixd { font-size: var(--fs-sm); color: var(--mut); line-height: 1.45; }
    .frontmade { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 48px; }
  }
  @media (min-width: 1100px) { .frontparts { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 32px; } }
  @media (max-width: 640px) {
    .frontpitch { padding: 22px 0 14px; }
    /* Sized to wrap alike in the web face and in Segoe UI unadjusted, which Firefox sets until its tuned fallback face has
       loaded: at 2rem and 1rem the title took three lines there and two here, the sentence five and four, and the page
       moved 60 px as the fonts came (r67h engines 4, Firefox).
       Round 194's title ("The climate each plant comes from, month by month.") at 1.8125rem took three lines in the web face
       and two in WebKit's and Firefox's fallback faces, and what followed moved 33 px as the fonts came (r69p P4, r67h
       engines 4, merge4's gate); at 1.625rem, round 190's 26 px display step, it is two lines in every engine and face, and
       still two at 1.6875rem, a step of margin (r69p P4's pitch test). */
    .frontpitch h1 { font-size: 1.75rem; margin-top: 10px; } /* round 268: in the serif, three lines in every face and engine at 360 to 390 px from 1.6875 to 1.875rem (1.625 was on the edge; r69p P4) */
    /* Round 271: under 360 px the headline's size follows the screen, so "A record of your own." (10.32em) keeps about 9%
       of its box free in either engine (box: the screen less the 32 px of padding and Chromium's 15 px scrollbar). At 28 px
       it was 289 px in the web face and 287 px in the fallback, in WebKit's 288 px box at 320 px: one line in one face,
       two in the other, and the page moved 32 px as the web face came. */
    @media (max-width: 359px) { .frontpitch h1 { font-size: min(1.75rem, calc((100vw - 47px) * 0.088)); } }
    /* Round 263: the three paragraphs at 1.0625rem wrap alike in every face (r69p P4's narrow, wide and fallback faces) at
       360, 375 and 390 px in Chromium, WebKit and Firefox, the middle of the band 1.04 to 1.08rem that does; at 0.9375rem
       the third sat on a line's edge, two lines in one face and three in another, so the page moved as the fonts came. */
    .frontwhat { font-size: 1.0625rem; margin-top: 12px; line-height: 1.5; }
    /* Round 271 (the gate on 88d5f2d8, chromium at 320 px): the line under the headline is two lines and a word there, and
       Linux's fallback face, a few px narrower, set it in two, so the page rose 26 px when the web face came. Under 370 px
       it keeps three lines' room; from 370 px the real count's two lines leave 8% of their width or more. */
    @media (max-width: 369px) { .frontwhat { min-height: 4.5em; } }
    
    /* The lead's own phone size (round eighty-seven): at 1.5rem its sentence then took three lines in the fallback face and two
       in the web one, and the page moved 30 px as the fonts came (r62ba N10, 0.115). Round 257's longer sentence ("at a
       typical spot") took four lines in a wider face at 1.6875rem and three in the others; at 1.5625rem it is three in every
       face and engine, measured from 1.375 to 1.625rem (r69p P4). Round 268 sets it in the serif: four lines in every face
       and engine at 360 to 390 px from 1.625 to 1.75rem, three or four at 1.5625 (r69p P4), so 1.6875rem. */
    .lead.proof .leadh { font-size: 1.6875rem; }
  }
  .factsline p { margin: 0; font-size: 1.0625rem; max-width: 70ch; }
  .browselate { display: grid; grid-template-columns: 1fr 1fr; gap: 48px; padding: 24px 0; border-bottom: 1px solid var(--rule); }
  .browselate h2 { margin: 0 0 8px; }
  .browse { border-collapse: collapse; width: 100%; font-size: var(--fs-base); }
  .browse td { padding: 8px 0; border-top: 1px solid var(--rule2); overflow-wrap: anywhere; } /* round 154: at 200% text on 320 px the larger type made the table 334 px wide */
  .browse td.n { overflow-wrap: normal; white-space: nowrap; } /* a count is never broken */
  .browse .note { color: var(--mut); padding-left: 12px; }
  .browse .n { text-align: right; font-variant-numeric: var(--figs); }
  .lateline { display: grid; grid-template-columns: 112px minmax(0, 1fr); gap: 10px; padding: 8px 0; border-top: 1px solid var(--rule2); font-size: 0.875rem; }
  .lateline .d { color: var(--mut); font-variant-numeric: var(--figs); }
  .latemore { margin: 8px 0 0; font-size: 0.8125rem; }
  @media (max-width: 860px) {
    /* One column, the photograph under the sentence and over its trail (LookFrontPhone). */
    .lead { display: flex; flex-direction: column; align-items: stretch; gap: 0; padding-top: 22px; }
    .leadtext { display: contents; }
    .leadkick { order: 1; font-size: 0.75rem; }
    .lead .leadh { order: 2; font-size: 1.6875rem; line-height: 1.25; margin-top: 8px; } /* round 268: in the serif, four lines in every face and engine at 360 to 390 px from 1.625 to 1.75rem (round 257's 1.5625 was on the edge; r69p P4) */
    .leadph { order: 3; margin-top: 16px; }
    .trail { order: 4; margin-top: 14px; }
    .leadmore { order: 5; }
    .leadph img, .leadph .phfail { width: 100%; height: 200px; }
    .browselate { grid-template-columns: minmax(0, 1fr); gap: 20px; }
  }
  /* A phone: the trail's rows stacked, its label over its value (LookFrontPhone). */
  @media (max-width: 640px) {
    .trail, .trail tbody, .trail tr, .trail th, .trail td { display: block; width: auto; }
    .trail tr { padding: 8px 0; }
    .trail th { font-size: 0.75rem; padding: 0; }
    .trail td { padding: 0; }
    .lateline { grid-template-columns: minmax(0, 1fr); gap: 0; }
    .lateline .d { font-size: 0.75rem; }
    .factsline p { font-size: 1rem; }
    /* What this is, on the first screen (S7): under the figure, over a shorter photograph. */
    .leadwhat { display: block; order: 3; margin: 10px 0 0; font-size: 0.9375rem; line-height: 1.4; color: var(--ink2); }
    .leadph { order: 4; margin-top: 14px; }
    .trail { order: 5; }
    .leadmore { order: 6; }
    .leadph img, .leadph .phfail { height: 160px; }
  }
  .frontmine { margin: 8px 0 0; }
  /* Today's room while its panel is on its way past the skeleton's ceiling: the panel as a new grower first sees it (the
     backup line and the frost watch's note), measured with 2 and with 8 plants on 6 December 2026, its margins with it:
     99 px at 1280 px, 115 px at 390 px (Today.svelte's margins, 12/4 and under 641 px 8/2). Another line makes it taller
     when it comes; a grower with none of them sees the room close. */
  .today-wait { height: 99px; margin: 12px 0 4px; }
  @media (max-width: 640px) { .today-wait { height: 115px; margin: 8px 0 2px; } }
</style>
