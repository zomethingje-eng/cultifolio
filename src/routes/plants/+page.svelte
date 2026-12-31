<script lang="ts">
  import CollectionSwitch from '$lib/ui/grow/CollectionSwitch.svelte';
  import { readSetting, writeSetting } from '$lib/ui/stored';
  import { iosInBrowser } from '$lib/ui/grow/ios';
  import { keepSheet, storageWords } from '$lib/ui/grow/keep-sheet.svelte';
  import { imgUrl } from '$core/img';
  import { photoAt } from '$dossier/photo-size'; // round 206 (78.5): a row's 40 px from the square size, a tile from the small
  import { sync } from '$lib/db/open';
  import { collection } from '$lib/db/open';
  import Opening from '$lib/db/Opening.svelte';
  import StateNote from '$lib/ui/StateNote.svelte';
  import { localDate, daysBetween } from '$core/dates';
  import { accNo, sowNo, type Accession } from '$lib/db/types';
  import { focusNext } from '$lib/ui/focus';
  import RoundedSizes from '$lib/ui/grow/RoundedSizes.svelte';
  import { findRoundedSizes, type RoundedSize } from '$lib/db/rounded-sizes';
  import { toast } from '$lib/ui/toast.svelte';
  import { kindOf } from '$lib/db/types';
  import SpeciesName from '$lib/ui/SpeciesName.svelte';
  import { slugify, speciesSlug } from '$core/names';
  import { isSporePlant } from '$core/spore-plant';
  import { isConePlant } from '$core/cone-plant';
  import { onMount, tick, untrack } from 'svelte';
  import { replaceState, afterNavigate, beforeNavigate } from '$app/navigation';
  import { holdScroll, releaseScroll } from '$lib/ui/ref/hold-scroll';
  import { page } from '$app/state';
  import { prefs } from '$lib/ui/prefs.svelte';
  import ReportNews from '$lib/growers/ReportNews.svelte';
  import PageHead from '$lib/ui/PageHead.svelte';
  import ToggleGroup from '$lib/ui/ToggleGroup.svelte';
  import { entriesFor, entriesOr, isUnreached } from '$lib/ui/index.svelte';
  import type { IndexEntry } from '$lib/server/dossiers';
  import PhotoImg from '$lib/ui/PhotoImg.svelte';
  import RefPhotoOffer from '$lib/ui/RefPhotoOffer.svelte';
  import { site } from '$lib/ui/site.svelte';
  import { plantHref } from '$lib/db/links';
  import { numberFirst } from '$lib/db/number-order'; // the sort and search (agent L, round sixty-three)
  import PlantName from '$lib/ui/PlantName.svelte';
  import HeldNote from '$lib/ui/HeldNote.svelte';
  import { placeTail, plantName, leadName } from '$lib/ui/plant-label';
  import { everyday } from '$lib/ui/grow/everyday.svelte'; // round 378: the index's everyday names
  import { elsewhere, lookedWords, type Held } from '$lib/ui/grow/none-match'; // round 394
  // Each by its own path, not the barrel: a barrel import carries every grower component into this page's chunk (round sixty-one; the accessibility review, 3).
  import PlantsMenu from '$lib/ui/grow/PlantsMenu.svelte'; // round sixty, agent F: import, the sample, selection, Wanted and spending
  import WayRows from '$lib/ui/grow/WayRows.svelte';
  import { OTHER_WAYS } from '$lib/ui/grow/ways';
  import { FIRST_LEAD, EXAMPLE_CARD, countWords, lookLine, lookWhere } from '$lib/ui/grow/my-plants-head'; // round 274 (UX-5 6.1)
  import TrySample from '$lib/ui/grow/TrySample.svelte'; // round sixty-three, V2: the example at the head of the empty page
  import { addLeavesExample, example, enterExample, notEnteredWords } from '$lib/ui/grow/example.svelte';
  import { CLOSED_WORDS, PAGE_IN_DEMO } from '$lib/db/demo';
  import { KEEP_SHORT } from '$lib/ui/keep-words';
  import SelectMode from '$lib/ui/grow/SelectMode.svelte';
  import PlantsFoot from '$lib/ui/grow/PlantsFoot.svelte';
  import { backupReminder, hideNudge } from '$lib/ui/backup-reminder.svelte';
  import { readOpen, openParts, openDone, undoAskWords, takenBackWords, type TakenBack, missingAfter, markOpen, owes, keptWords, undoLabel, type OpenImport, readImport, importedWords, forgetImport, touchedWords, touchedIn, readUpdate, endUpdate, updatedWords, undoneWords, LAST_UPDATE, type ImportMark, type UpdateMark } from '$lib/import/undo';
  import { backupLine, firstLineDue } from '$lib/ui/backup-since';
  import InstallButton from '$lib/ui/InstallButton.svelte';
  import { isIos } from '$lib/ui/grow/ios';
  /** An iPhone or iPad, in Safari or the Home Screen app (round 177; 70.3): the empty list says the two keep separate collections. */
  let appleDevice = $state(false);
  $effect(() => { appleDevice = isIos(); });
  import { frame } from '$lib/ui/frame.svelte';
  import { onDestroy } from 'svelte';
  import { photoDue, photoDueDays } from '$lib/ui/photo-due';
  import { today as day } from '$lib/ui/day.svelte';
  import { OWN_KEYS, ownValue, type OwnKey } from '$core/own-fields';
  import { COL_IDS, COL_LABEL, colValue, colSorter, isCol, filterOk, filterChoices, anyFilter, NO_FILTERS, FILTER_KEYS, type ColId, type AnyCol, type Filters, type TableCtx } from '$lib/ui/grow/plant-table';
  import { PROV_LABEL, type Provenance } from '$lib/db/types';
  onMount(() => { site.load(); collection.load(); }); // the site, for the empty list's third step (round fifty-eight; the grower review)
  // Round 214 (the owner's rule of 6 December 2026, b): two controls on reader pages are links until their page has started,
  // and land here. `?want=<slug>` is a species page's "Add to wanted": the species goes on the Wanted list, said, with an Undo, so a
  // link opened by mistake costs nothing. `?example=1` is the front page's "See the example collection". Each is taken out
  // of the address first (replaceState), so a reload does it once only. Read after the router has started (afterNavigate):
  // replaceState from a page's onMount, during the first hydration, threw (the root not yet set) after changing history.
  let wantMsg = $state<{ text: string; undo?: () => void } | null>(null);
  let exampleMsg = $state<string | null>(null);
  afterNavigate(() => {
    const u = new URL(page.url);
    const want = u.searchParams.get('want');
    const ex = u.searchParams.get('example');
    if (want == null && ex == null) return;
    u.searchParams.delete('want');
    u.searchParams.delete('example');
    replaceState(u, page.state);
    if (ex != null) { const r = enterExample('/plants'); exampleMsg = r === true ? null : notEnteredWords(r); return; }
    if (want) void addWanted(want);
  });
  async function addWanted(slug: string) {
    const got = await entriesOr([slug]);
    if (isUnreached(got)) { wantMsg = { text: 'Not added to your wanted list: the reference did not answer. Try again from the species page.' }; return; }
    const e = got.get(slug);
    if (!e) { wantMsg = { text: 'Not added to your wanted list: the reference has no species at that address.' }; return; }
    if (!collection.ready) await collection.load();
    if (collection.taxon(slug)?.followed) { wantMsg = { text: `${e.name} is already on your wanted list.` }; return; }
    await collection.follow(slug, e.name, e.gbif ?? null, true);
    wantMsg = { text: `Added ${e.name} to your wanted list.`, undo: async () => { await collection.follow(slug, e.name, e.gbif ?? null, false); wantMsg = { text: `Took ${e.name} off your wanted list.` }; } };
  }
  /** The storage warning can be put away for this tab's life only: the space is still short, so it comes back on the next visit. */
  let storageNoticeHidden = $state(false);
  // The amber notice is for storage that is actually running out: under 50 MB left, or nine tenths used. A
  // collection that is merely in this browser alone gets one quiet line under the count instead.
  let storageLow = $state(false);
  /** The browser's storage estimate has answered, or cannot (round 280: the storage notice is one of the keeping lines). */
  let estimateRead = $state(false);
  onMount(async () => {
    try {
      storageNoticeHidden = sessionStorage.getItem('storage-notice-hidden') === '1';
    } catch {
      /* private window or storage blocked: show it */
    }
    try {
      const est = await navigator.storage?.estimate?.();
      if (est?.quota && est.usage != null) storageLow = est.quota - est.usage < 50 * 1024 * 1024 || est.usage / est.quota > 0.9;
    } catch {
      /* no estimate: no warning */
    } finally {
      estimateRead = true;
    }
  });
  function hideStorageNotice() {
    storageNoticeHidden = true;
    try {
      sessionStorage.setItem('storage-notice-hidden', '1');
    } catch {
      /* ignore */
    }
  }
  let q = $state('');
  let show = $state<'growing' | 'all' | 'due' | 'nophoto' | 'noflower'>('growing');
  type Sort = 'number' | 'name' | 'watered' | 'place' | 'repotted' | OwnKey | ColId; // and by a field of the grower's own (round 207), and by a table's column (round 209)
  /** Round 209 (85.1): the filters, each in the address (?genus=, ?family=, ?source=, ?prov=, ?year=, ?fn=1). */
  let filters = $state<Filters>({ ...NO_FILTERS });
  /** Round 203 (the review hand-off's 85.6): "No flowering recorded in N years", N the reader's (1 to 10), in the address as ?years=. */
  let years = $state(2);
  let sort = $state<Sort>('number');
  /**
   * One place and what is inside it (?place=<id>), so a bench is selected by its place and not by a word search that also
   * finds "2" in "0042" (round sixty-one; the grower review, 7). `?select=1` opens select mode on it: a place page's
   * "Select these" links to `/plants?place=<id>&select=1`.
   */
  let place = $state('');
  let selectStart = $state(false);
  /** Select mode is on: kept drawn while the list is empty, so a Move that empties a filtered list keeps it and its focus (round sixty-two; the grower review, 10). */
  let selecting = $state(false);
  // "Select several" is at the list's foot; the selection's head ("Done selecting") is above the list. WebKit does not
  // scroll to an element given focus from below it, which left the page at the foot, past the list the select bar
  // sticks within (r62a P3, 425 px above the window's foot): the head is brought into view, then focused.
  let selectFrom = $state('select-toggle');
  async function selectSeveral(e: MouseEvent) {
    selectFrom = (e.currentTarget as HTMLElement).id; // Done selecting gives the focus back to the button pressed (round 394: there are two)
    selecting = true;
    await tick();
    const head = document.getElementById('select-toggle');
    head?.scrollIntoView({ block: 'center' });
    head?.focus({ preventScroll: true });
  }
  // The chip, the query and the sort live in the URL (?show=, ?q=, ?sort=), so Back from a plant returns to the same list
  // and a filtered list can be bookmarked; /plants?show=due is where Today points (round twenty-five, 11).
  onMount(() => {
    const sp = new URL(location.href).searchParams;
    const want = sp.get('show');
    if (want === 'due' || want === 'all' || want === 'nophoto' || want === 'noflower') show = want; // a link to ?show=nophoto (Today's line) is followed even before the chip shows
    q = sp.get('q') ?? '';
    const s = sp.get('sort');
    if (s === 'name' || s === 'watered' || s === 'place' || s === 'repotted' || (OWN_KEYS as readonly string[]).includes(s ?? '') || (COL_IDS as readonly string[]).includes(s ?? '')) sort = s as Sort;
    filters = { genus: sp.get('genus') ?? '', family: sp.get('family') ?? '', source: sp.get('source') ?? '', prov: sp.get('prov') ?? '', year: sp.get('year') ?? '', fn: sp.get('fn') === '1' };
    const y = Number(sp.get('years'));
    if (Number.isInteger(y) && y >= 1 && y <= 10) years = y;
    place = sp.get('place') ?? '';
    selectStart = sp.get('select') === '1';
  });
  $effect(() => {
    if (!collection.ready) return;
    const sp = new URLSearchParams();
    if (show !== 'growing') sp.set('show', show);
    if (q.trim()) sp.set('q', q.trim());
    if (sort !== 'number') sp.set('sort', sort);
    if (show === 'noflower' && years !== 2) sp.set('years', String(years));
    if (place && collection.location(place)) sp.set('place', place);
    for (const k of FILTER_KEYS) if (filters[k]) sp.set(k, filters[k]);
    if (filters.fn) sp.set('fn', '1');
    const want = sp.toString() ? `?${sp}` : '';
    if (new URL(location.href).search !== want) replaceState(`/plants${want}`, page.state);
  });
  /** Every word typed must be found somewhere in the plant's names, number, field number, place or notes: "humilis bench" finds a humilis on a bench (round twenty-five, 11). */
  // Each plant's searchable text, folded once per change to the collection rather than once per plant per keystroke (round fifty-one, 5).
  const hays = $derived(new Map(collection.accessions.map((a) => [a.id, hayOf(a)])));
  const matches = (a: (typeof collection.accessions)[number], words: string[]) => {
    if (!words.length) return true;
    const hay = hays.get(a.id) ?? hayOf(a);
    return words.every((w) => hay.includes(w));
  };
  const hayOf = (a: (typeof collection.accessions)[number]) => {
    return fold(`${a.knownAs ?? ''} ${a.taxonName} ${a.cultivar ?? ''} ${a.parentage ?? ''} ${a.nameAsReceived ?? ''} ${accNo(a)} ${a.fieldNumber ?? ''} ${a.locality ?? ''} ${a.locationId ? collection.locationName(a.locationId) : ''} ${a.notes ?? ''} ${a.sourceFrom ?? ''} ${a.collector ?? ''} ${a.clone ?? ''} ${Array.isArray(a.exChain) ? a.exChain.join(' ') : ''} ${OWN_KEYS.map((k) => ownValue(a as unknown as Record<string, unknown>, k) ?? '').join(' ')} ${refWords(a)}`); // and the reference entry's family and common names (round 209) // and the grower's own fields (round 207) // the collector, a clone and earlier holders too (round eighty-seven, t1)
  };
  /**
   * Round 378: the everyday name a plant shows for want of its grower's own, and the names the list is put in order by. The
   * second is read as the list is drawn, once more when the index's names arrive, and again when the grower sorts,
   * searches or changes the view. A list drawn before the names came kept the order of the names it no longer showed until
   * the first press, which then moved the rows under the finger (round 394). A list led by the number keeps the record's name.
   */
  let orderNames = $state.raw(new Map<string, string | null>());
  const everydayOf = (a: Accession) => (prefs.numberFirst ? null : everyday.of(a));
  const whoIn = (a: Accession) => (prefs.numberFirst ? accNo(a) : leadName(a, everydayOf(a)));
  const orderName = (a: Accession) => leadName(a, orderNames.get(a.id) ?? null);
  const byName = (a: (typeof collection.accessions)[number], b: (typeof collection.accessions)[number]) => orderName(a).localeCompare(orderName(b)) || a.taxonName.localeCompare(b.taxonName) || (a.cultivar ?? '').localeCompare(b.cultivar ?? '') || accNo(a).localeCompare(accNo(b));
  /** Round 207 (85.2): by a field of the grower's own, as text with its numbers read as numbers; a plant with none stated last. */
  const byOwn = (k: OwnKey) => (a: (typeof collection.accessions)[number], b: (typeof collection.accessions)[number]) => { const va = ownValue(a as unknown as Record<string, unknown>, k), vb = ownValue(b as unknown as Record<string, unknown>, k); return (va == null ? 1 : 0) - (vb == null ? 1 : 0) || (va ?? '').localeCompare(vb ?? '', undefined, { numeric: true, sensitivity: 'base' }) || byName(a, b); };
  const sorterOf = (s: Sort) => (s in sorters ? sorters[s as keyof typeof sorters] : (OWN_KEYS as readonly string[]).includes(s) ? byOwn(s as OwnKey) : colSorter(s as ColId, tableCtx, byName));
  const sorters: Record<Exclude<Sort, OwnKey | ColId> | 'repotted', (a: (typeof collection.accessions)[number], b: (typeof collection.accessions)[number]) => number> = {
    number: () => 0, // the collection's order: newest number first
    name: byName,
    watered: (a, b) => care(b) - care(a) || byName(a, b), // longest since watered first
    // Round 203: the oldest repotting in the grower's own log first; a plant with none recorded last, said as such above the list.
    repotted: (a, b) => { const ra = lastRepot(a.id), rb = lastRepot(b.id); return (ra == null ? 1 : 0) - (rb == null ? 1 : 0) || (ra ?? '').localeCompare(rb ?? '') || byName(a, b); },
    place: (a, b) => { const pa = a.locationId ? collection.locationName(a.locationId) : '', pb = b.locationId ? collection.locationName(b.locationId) : ''; return (pa === '' ? 1 : 0) - (pb === '' ? 1 : 0) || pa.localeCompare(pb) || byName(a, b); } // unplaced plants last, not first (round twenty-six, 8)
  };
  // Today's rule for the line that links here, so the line and the chip say the same number: growing, here six months or
  // more, and no photograph in twelve (round sixty-one; the grower review, 11). The chip is offered once it counts one.
  // Cut on the shared day store's corrected day, as Today's line is, so the two agree and both move at midnight and at a
  // clock correction (round sixty-two; outside review B4).
  // Round 203 (85.6): read from the grower's own log only; "none recorded" is not "never", and nothing here says when a species flowers or wants a pot.
  let repotMap = new Map<string, string | null>();
  const lastRepot = (id: string) => { if (!repotMap.has(id)) repotMap.set(id, collection.lastLine(id, 'repot')); return repotMap.get(id) ?? null; };
  const flowerCut = $derived.by(() => { const t = day.current; return `${Number(t.slice(0, 4)) - years}${t.slice(4)}`; });
  // Round 432: a fern is not among those that have not flowered.
  const noFlower = (a: Accession) => a.status === 'growing' && (collection.lastLine(a.id, 'flower') ?? '') < flowerCut && !isSporePlant(refOf(a)?.family) && !isConePlant(refOf(a)?.family);
  const anyFlowerLine = $derived(collection.accessions.some((a) => collection.lastLine(a.id, 'flower') != null));
  const noFlowerN = $derived(collection.accessions.filter(noFlower).length);
  const photoDays = $derived(photoDueDays(day.current));
  const noPhoto = (a: Accession) => photoDue(a, collection, photoDays);
  const noPhotoN = $derived(collection.accessions.filter(noPhoto).length);
  // The keep line below, drawn a moment after the list, moved it 26 px down (CLS 0.011 to 0.020; round sixty-two, the
  // self-review's N10). It read the browser's answer to being asked to keep the site's data until round 380, and is said
  // whatever that answer is since. The list waits for what its notices read (round eighty-four; P2, A12, B4): whether the
  // backup line is due (the last backup read) and whether sync is set up (sync's key read, `example.settled`). Drawn with the list, not after it, so
  // nothing arrives over a list already on screen; at most 400 ms, then the list is drawn whatever is still unread.
  let persistWaited = $state(false);
  /** What the backup line says is on this device (round 365). */
  const holds = $derived({ plants: collection.accessions.length, batches: collection.sowings.length });
  /** Sizes this site's rounding changed (round 413), read once from the log of the few lines that could hold one; the list waits for it as for the other notices. */
  let rounded = $state.raw<RoundedSize[]>([]), roundedRead = $state(PAGE_IN_DEMO), roundedAsked = false;
  $effect(() => {
    if (!collection.ready || PAGE_IN_DEMO || roundedAsked) return;
    roundedAsked = true;
    void untrack(findRoundedSizes).then((x) => { rounded = x; }, () => {}).finally(() => { roundedRead = true; });
  });
  const settled = $derived(backupReminder.known && example.settled && estimateRead && roundedRead);
  $effect(() => {
    if (!collection.ready || (settled && namesIn)) return;
    const t = setTimeout(() => (persistWaited = true), 400);
    return () => clearTimeout(t);
  });
  /** The index's entries for the species here have answered, or are not asked (round 378): the names are waited for as the notices are, 400 ms at most. */
  let namesIn = $state(PAGE_IN_DEMO);
  const opened = $derived(collection.ready && ((settled && namesIn) || persistWaited));
  /** Whether the keeping lines were known when the list was drawn (round 280): true above it, false under it. */
  let drawnWith = $state<boolean | null>(null);
  $effect(() => { if (opened && drawnWith === null) drawnWith = settled; });
  // The footer waits for the list too (round eighty-four; P2, A12, B4: drawn in view under "Opening your collection…",
  // it was pushed off by 200 rows, a shift of 0.29 to 0.39 on a cold load of 400 plants).
  const releaseFooter = frame.hold();
  onDestroy(releaseFooter);
  $effect(() => { if (opened) releaseFooter(); });
  /** The storage notice, which asks for a backup itself: the layer's backup line gives way to it (round eighty-two; the independent review's 15). */
  const storageNotice = $derived(opened && storageLow && !storageNoticeHidden && !PAGE_IN_DEMO);
  $effect(() => { backupReminder.page = storageNotice; return () => { backupReminder.page = false; }; });
  /**
   * Round 209 (85.1): the reference entries of the species grown here, the small request the front page makes for its
   * own tiles, for the family and the common names the search and the table read. Unreached, they are left out: a plant
   * is then not found by its family, and its Family column says nothing rather than a guess.
   */
  let refs = $state<Map<string, IndexEntry>>(new Map());
  $effect(() => {
    if (!collection.ready || PAGE_IN_DEMO) return;
    const slugs = [...new Set(collection.accessions.map((a) => speciesSlug(a.taxonName)))];
    if (!slugs.length) { namesIn = true; return; }
    entriesFor(slugs).then((m) => { if (m) { refs = m; everyday.keep(m); } }).finally(() => { namesIn = true; });
  });
  $effect(() => {
    void sort; void q; void place; void view; void prefs.numberFirst; void prefs.botanicalFirst; void opened; void namesIn;
    untrack(() => { orderNames = new Map(collection.accessions.map((a) => [a.id, everydayOf(a)])); });
  });
  // Thumbnails for the species grown here, from the same entries (round eight, 9): only when the grower has switched the
  // reference's photographs on for their own pages, since they come from iNaturalist, Commons or GBIF, which then see
  // which species (round twelve, A1).
  const thumbs = $derived(prefs.referencePhotos ? new Map([...refs.values()].filter((e) => e.thumb).map((e) => [e.slug, e.thumb!])) : new Map<string, string>());
  const refOf = (a: Accession) => refs.get(speciesSlug(a.taxonName));
  const refWords = (a: Accession) => { const e = refOf(a); return e ? `${e.family ?? ''} ${e.common ?? ''} ${(e.commons ?? []).join(' ')}` : ''; };
  const tableCtx: TableCtx = { family: (a) => refOf(a)?.family ?? null, last: (id, t) => collection.lastLine(id, t), photos: (id) => collection.photos(id).length };
  /** The table's columns beyond the four, chosen on this device (`cultifolio.plantsCols`). */
  let cols = $state<AnyCol[]>([]);
  onMount(() => { try { const v = JSON.parse(readSetting('cultifolio.plantsCols', 'device') ?? '[]'); if (Array.isArray(v)) cols = v.filter((x): x is AnyCol => typeof x === 'string' && ((COL_IDS as readonly string[]).includes(x) || (OWN_KEYS as readonly string[]).includes(x))); } catch { /* a setting this version cannot read is no columns */ } });
  const shownCols = $derived(cols.filter((c) => isCol(c, collection.ownFields)));
  const colLabel = (c: AnyCol) => (COL_IDS as readonly string[]).includes(c) ? COL_LABEL[c as ColId] : collection.ownFields.find((o) => o.key === c)?.name ?? c;
  const toggleCol = (c: AnyCol) => { cols = cols.includes(c) ? cols.filter((x) => x !== c) : [...cols, c]; writeSetting('cultifolio.plantsCols', 'device', JSON.stringify(cols)); };
  const choices = $derived(filterChoices(collection.accessions.filter((a) => show === 'all' || a.status === 'growing'), tableCtx));
  const filtersOn = $derived(anyFilter(filters));
  /**
   * Whether the filters' disclosure is open: the reader's, bound both ways (round 213). It opens by itself when filters come
   * on (an address that carries them, a choice made), and is otherwise what the reader pressed. A one-way `open={filtersOn}`
   * was set again after the press and shut a disclosure the reader had just opened (track B's r69p P5, one press seen as
   * two in Chromium).
   */
  let filtersOpen = $state(untrack(() => filtersOn));
  $effect(() => { if (filtersOn) filtersOpen = true; });
  const FILTER_LABEL = { genus: 'Genus', family: 'Family', source: 'Source', prov: 'Provenance', year: 'Year acquired' } as const;
  const choiceWords = (k: (typeof FILTER_KEYS)[number], v: string) => (k === 'prov' ? PROV_LABEL[v as Provenance] ?? v : v);
  // One figure for the row, the chip, the filter and Today: the collection's (round twenty-five, R1-1 and 2).
  const sinceWater = (id: string) => { const d = collection.lastWatered(id); return d ? daysBetween(d) : null; };
  const dueN = $derived(collection.due.length);
  /** Round 274 (UX-5 6.1): the first visit, nothing added: its own lead and main button. */
  const firstVisit = $derived(opened && !collection.accessions.length);
  /** Round 274 (UX-5 6.1, board 29): the head's counts, and the line to Today when Today has something to look at. */
  const growingN = $derived(collection.accessions.filter((a) => a.status === 'growing').length);
  const headCount = $derived(countWords(growingN, collection.locations.length, collection.sowings.filter((s) => s.status === 'active').length));
  const look = $derived(opened ? lookLine(collection.accessions, (a) => collection.isDue(a), (a) => !!collection.unseenWhy(a.id), (a) => (a.locationId && collection.location(a.locationId) ? collection.placeOf(a.locationId) : null)) : null);
  /** The states the list can show: the phone's chips and the desktop's "Show" list, one list (round 274). */
  const showOpts = $derived([
    { value: 'growing' as const, label: 'Growing', n: growingN },
    { value: 'due' as const, label: 'To look at', n: dueN, title: 'Past a watering rhythm you set on the plant or its space. A plant with none set is never listed here' },
    ...(noPhotoN || show === 'nophoto' ? [{ value: 'nophoto' as const, label: 'No photo in 12 months', n: noPhotoN, title: 'Growing plants kept six months or more and not photographed in the last year' }] : []),
    ...(anyFlowerLine || show === 'noflower' ? [{ value: 'noflower' as const, label: `No flowering in ${years} ${years === 1 ? 'year' : 'years'}`, n: noFlowerN, title: `Growing plants with no flowering line in your own log in the last ${years === 1 ? 'year' : `${years} years`}` }] : []),
    { value: 'all' as const, label: 'All', n: collection.accessions.length }
  ]);
  /** The desktop's left column (round 274; board 29): from 1,100 px, once there are two plants to sort. */
  const side = $derived(opened && collection.accessions.length >= 2); // `few`'s rule, which is declared further down
  const wantedN = $derived(collection.ready ? [...collection.mySpecies.values()].filter((t) => t.followed && !t.grown).length : 0);
  const goneN = $derived(collection.accessions.filter((a) => a.status !== 'growing').length);
  /** The spaces as a list: the tree in walking order, inner spaces indented, each with the growing plants in it and inside it. */
  const sideSpaces = $derived.by(() => {
    if (!side) return [] as Array<{ id: string; name: string; depth: number; n: number }>;
    const out: Array<{ id: string; name: string; depth: number; n: number }> = [];
    const growing = collection.accessions.filter((a) => a.status === 'growing' && !!a.locationId);
    const walk = (parent: string | null, depth: number) => {
      for (const l of collection.children(parent)) {
        const sub = new Set(collection.subtree(l.id));
        const n = growing.filter((a) => sub.has(collection.placeOf(a.locationId!) ?? '')).length;
        if (n || l.id === place) out.push({ id: l.id, name: l.name, depth, n });
        walk(l.id, depth + 1);
      }
    };
    walk(null, 0);
    return out;
  });
  /** The space a row names: its own name on a phone, its path in the desktop's column (the title holds the path). */
  const spaceOf = (a: Accession) => (a.locationId && collection.location(a.locationId) ? collection.locationName(a.locationId) : null);
  /** Lower-cased with accents folded, as the species search does: "Echeveria agavoïdes" is found by "agavoides" (round twenty-six, 8). */
  const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const words = $derived(fold(q).split(/\s+/).filter(Boolean));
  /** The places a search names whole, by their own name or their full path ("bench 2", "greenhouse › bench 2"). */
  const placeKey = (s: string) => fold(s).replace(/\s*(›|>|\/)\s*/g, ' › ').replace(/\s+/g, ' ').trim();
  const named = $derived.by(() => {
    const k = placeKey(q);
    if (!k) return [] as string[];
    return collection.locations.filter((l) => placeKey(l.name) === k || placeKey(collection.locationName(l.id)) === k).map((l) => l.id);
  });
  /** The places for the place filter: the tree depth-first, each by its full path, as the plant form's picker lists them. */
  const placeList = $derived.by(() => {
    const out: Array<{ id: string; label: string }> = [];
    const seen = new Set<string>();
    const walk = (parent: string | null) => { for (const l of collection.children(parent)) { if (seen.has(l.id)) continue; seen.add(l.id); out.push({ id: l.id, label: collection.locationName(l.id) || l.name }); walk(l.id); } };
    walk(null);
    return out;
  });
  /**
   * The space chips (round 121; MYPLANTS 29): every space with growing plants of its own, in walking order, with their
   * count; a parent holding none of its own is not a chip, unless the list is held to it now.
   */
  const spaceChips = $derived.by(() => {
    const own = new Map<string, number>();
    for (const a of collection.accessions) if (a.status === 'growing' && a.locationId) { const k = collection.placeOf(a.locationId); if (k) own.set(k, (own.get(k) ?? 0) + 1); }
    const inside = (id: string) => { const sub = new Set(collection.subtree(id)); return collection.accessions.filter((a) => a.status === 'growing' && !!a.locationId && sub.has(collection.placeOf(a.locationId) ?? '')).length; };
    return placeList.filter((p) => own.has(p.id) || p.id === place).map((p) => ({ id: p.id, name: collection.location(p.id)?.name ?? p.label, n: own.get(p.id) ?? inside(p.id) }));
  });
  /**
   * Three views of the same list (round 121; MYPLANTS 29): photographs as a grid, today's rows, and a table. The choice is
   * remembered on this device (`cultifolio.plantsView`). Rows until the grower chooses: the grid and the table are offered,
   * and the hand-off's defaults (a phone on the grid, a desktop on the table) wait for a round that moves the list's tests.
   */
  type View = 'grid' | 'rows' | 'table';
  let view = $state<View>('rows');
  onMount(() => { const v = readSetting('cultifolio.plantsView', 'device'); if (v === 'grid' || v === 'table' || v === 'rows') view = v; });
  const setView = (v: View) => { view = v; writeSetting('cultifolio.plantsView', 'device', v); };
  /** The last import, while it is under a day old and something it added is still here (round 181; 75.6). */
  let lastImport = $state<ImportMark | null>(null);
  const importHere = () => readImport(Date.now(), (x) => !!collection.accession(x));
  let lastUpdate = $state<UpdateMark | null>(null);
  /** An import its page was closed on, with plants still to add (round 403). */
  let cutShort = $state.raw<OpenImport | null>(null);
  const updateCode = () => import('$lib/import/update');
  /** An import cut short put away or undone: its mark, and the choices made in its review (round 423). */
  const endOpen = () => { markOpen(null); cutShort = null; void import('$lib/import/choices').then((m) => m.forgetChoices()).catch(() => {}); };
  let undoAsk = $state(false);
  let undoBusy = $state(false);
  let undoMsg = $state('');
  /** The message is of an import undone, so its plants have a page to be found on (round 410). */
  let undoGone = $state(false);
  /** The import's plants worked on since, once Undo has found them: the question then names them and offers to keep them (round 393). */
  let undoTouched = $state<string[] | null>(null);
  // Before the list is drawn, not after it, so neither line pushes it down (round 401).
  $effect.pre(() => {
    if (!collection.ready || PAGE_IN_DEMO) return;
    void collection.accessions;
    const had = importHere(); // not read back from the state it sets: that would run this again without end
    lastImport = had;
    // Asked whether or not an import is offered: the one cut short was said only beside an earlier one (round 410). It may set Undo's mark.
    void readOpen((k) => collection.madeByKeys(k), (k) => collection.heldByKey(k)).then((m) => {
      // A finished one is told once and reads as over from then on; the list read again (another tab, a sync) took the line away unread (round 443).
      if (m || !cutShort || !openDone(cutShort)) cutShort = m;
      if (m) lastImport = importHere();
    });
    const u = readUpdate(Date.now()); // not read back from the state: an effect that reads what it sets never ends
    lastUpdate = u;
    if (!u && localStorage.getItem(LAST_UPDATE)) void updateCode().then((m) => m.forgetUpdate()); // the day has passed: the old values go with it
  });
  /** A corrected sheet's update, undone from here for a day as an import is (round 401; the reviewer's reply 104). Its code comes when Undo is pressed. */
  let updateAsk = $state(false);
  async function undoLastUpdate() {
    if (!lastUpdate || undoBusy) return;
    undoBusy = true;
    try {
      const r = await (await updateCode()).undoKept($state.snapshot(lastUpdate));
      undoGone = false;
      undoMsg = r ? `The update was undone: ${undoneWords(r)}` : 'The update was not undone: what it changed is not kept on this device any more.';
      lastUpdate = null;
    } catch (e) { undoMsg = `The update was not undone: ${collection.lastWriteError ?? (e instanceof Error ? e.message : String(e))}.`; }
    finally { undoBusy = false; updateAsk = false; }
  }
  async function keepLastUpdate() { endUpdate(); lastUpdate = null; await (await updateCode()).forgetUpdate(); }
  async function askUndoImport() {
    if (!lastImport || undoBusy) return;
    undoBusy = true;
    try { const since = await touchedIn(lastImport, (ids, m) => collection.touchedSince(ids, m)); undoTouched = since.length ? since : null; undoAsk = true; await focusNext(since.length ? '#imported-undo-keep, #imported-undo-none' : '#imported-undo-yes'); }
    catch (e) { undoMsg = `The import was not undone: ${e instanceof Error ? e.message : String(e)}.`; }
    finally { undoBusy = false; }
  }
  async function undoLastImport(keep: 'all' | 'touched' = 'all') {
    if (!lastImport || undoBusy) return;
    undoBusy = true;
    try {
      const mark = $state.snapshot(lastImport) as ImportMark, stay = keep === 'touched' ? (undoTouched ?? []) : [];
      // What it wrote on plants it did not make is taken back first (round 430; its code comes with the press, as the update's does).
      const r: Awaited<ReturnType<typeof collection.undoImport>> & Partial<TakenBack> = mark.fills || mark.lines ? await (await updateCode()).undoImported(mark, stay) : await collection.undoImport(mark.plants.filter((x) => !stay.includes(x)), mark.places);
      forgetImport();
      endOpen();
      lastImport = importHere(); // the import before a run that only filled is offered again (round 430)
      undoGone = r.plants > 0;
      const spaces = r.places ? (r.places === 1 ? '1 space' : `${r.places} spaces`) : '', back = takenBackWords(r);
      undoMsg = `The import was undone${r.plants || !mark.fills && !mark.lines ? `: ${r.plants === 1 ? '1 plant' : `${r.plants} plants`} removed${spaces ? ` and ${spaces}` : ''}; each plant is under No longer held, Removed.` : spaces ? `, and ${spaces} removed.` : '.'}${back ? ` ${back}` : ''}${keptWords(r.kept, r.changed)}`;
    } catch (e) {
      undoMsg = `The import was not undone: ${collection.lastWriteError ?? (e instanceof Error ? e.message : String(e))}.`;
    } finally { undoBusy = false; undoAsk = false; undoTouched = null; }
  }
  /** The table under "All", grouped by space in walking order, plants with no space last. */
  // Each group's count and what its "Watered" acts on are every plant of the list in that space; its rows are those drawn so
  // far. Built from the drawn rows alone, a space past the first 200 counted only those and watered only those (round 181;
  // the review hand-off's 75.8).
  const groups = $derived.by(() => {
    const drawn = new Set(shown.map((a) => a.id));
    const by = new Map<string, Accession[]>();
    for (const a of list) { const k = a.locationId ? (collection.placeOf(a.locationId) ?? '') : ''; (by.get(k) ?? by.set(k, []).get(k)!).push(a); }
    const order = [...placeList.map((p) => p.id), ''];
    return order.filter((k) => by.has(k)).map((k) => ({ id: k, name: k ? collection.locationName(k) : 'No space', all: by.get(k)!, plants: by.get(k)!.filter((a) => drawn.has(a.id)) })).filter((g) => g.plants.length);
  });
  /** "Watered" on a group: one line on each growing plant of that space in the list, drawn or not, dated today, with Undo. */
  let wateringGroup = $state('');
  async function waterGroup(g: { id: string; name: string; plants: Accession[]; all?: Accession[] }) {
    if (wateringGroup) return;
    const ps = (g.all ?? g.plants).filter((a) => a.status === 'growing' && collection.lastWatered(a.id) !== localDate());
    if (!ps.length) { toast.show(`Every growing plant on ${g.name} is already recorded as watered today.`); return; }
    wateringGroup = g.id || 'none';
    try {
      const ids = await collection.addEventsIds(ps.map((a) => ({ acc: a.id, d: localDate(), t: 'water' as const, note: `from My plants: ${g.name}` })));
      toast.show(`${g.name}: ${ids.length} watered.`, 8000, { label: 'Undo', run: () => { void collection.removeEvents(ids).then(() => toast.show('Undone: the watering lines removed.')); } });
    } finally { wateringGroup = ''; }
  }
  /** The table's headings sort it, by the list's own orders. */
  const sortBy = (k: Sort) => { sort = k; };
  /** CSV of the rows shown, in plants.csv's columns, made in the browser (round 121). */
  async function csvShown() {
    const { plantsSheet } = await import('$lib/export/sheet');
    const { saveFile } = await import('$lib/export/save');
    saveFile(new Blob([await plantsSheet(new Set(list.map((a) => a.id)))], { type: 'text/csv;charset=utf-8' }), `cultifolio-plants-${localDate()}.csv`);
  }
  /** "Search the words instead": the grower asked for every plant that mentions it, not the place. Per search. */
  let wordsOnly = $state(false);
  $effect(() => { void q; wordsOnly = false; });
  /**
   * The places the list is held to: the ?place= filter, else the places a search names whole. A search for a place's name
   * lists that place and what is inside it, so "Tick all" ticks the bench and nothing else; "bench 2" ticked 168 plants on
   * five places (round sixty-one; the grower review, 7).
   */
  const byPlace = $derived(place && collection.location(place) ? [place] : !wordsOnly && named.length ? named : []);
  const within = $derived(new Set(byPlace.flatMap((id) => collection.subtree(id))));
  const placeOk = (a: Accession) => !byPlace.length || (!!a.locationId && within.has(collection.placeOf(a.locationId) ?? ''));
  /** The search's words, unless the search named a place and the list is held to it instead. */
  const searchWords = $derived(!place && !wordsOnly && named.length ? [] : words);
  /** One tap writes one line, dated today; the toast takes exactly that line back (round forty-nine, 3). */
  let watering = $state('');
  async function water(a: Accession) {
    if (watering) return; // a second tap while the first saves does nothing; the button stays focused (aria-disabled, round sixty)
    if (collection.lastWatered(a.id) === localDate()) { toast.show(`${whoIn(a)} is already recorded as watered today.`); return; } // one watering a day: two taps are one (round fifty-two, 3)
    watering = a.id;
    try {
      const ev = await collection.addEvent({ acc: a.id, d: localDate(), t: 'water' });
      toast.show(`${whoIn(a)} watered.`, 8000, { label: 'Undo', run: () => { void collection.removeEvents([ev.id]).then(() => toast.show(`Undone: the watering line removed.`)); } });
    } finally {
      watering = '';
    }
  }
  /** Two letters for a row with no picture: the genus's and the epithet's (or the cultivar's) first letters. */
  const initials = (a: Accession) => { const n = plantName(a); const w = n.sci.replace(/^×\s*/, '').split(/\s+/); return ((w[0]?.[0] ?? '') + ((w[1] && w[1] !== '×' ? w[1][0] : n.cultivar?.[0]) ?? '')).toUpperCase(); };
  /** Days since watered per plant, read once per list rather than once per comparison in the sort (round fifty-one, 5). */
  let careMap = new Map<string, number>();
  const care = (a: Accession) => { let d = careMap.get(a.id); if (d === undefined) careMap.set(a.id, (d = collection.careDays(a))); return d; };
  // The sort and the chips wait for a second plant: with none or one there is nothing to sort, and a chip left in the URL
  // must not hide the one plant behind controls that are not shown; the search stays (round fifty-eight; the grower review).
  const few = $derived(collection.accessions.length < 2);
  const list = $derived.by(() => {
    careMap = new Map();
    repotMap = new Map();
    if (few) return collection.accessions.filter((a) => placeOk(a) && matches(a, searchWords));
    // A search that is a plant's whole number lists that plant first: "0001" listed 2026-0001 and 2014-0001 above it (round sixty-three; the round-sixty grower review, 10).
    const found = collection.accessions.filter((a) => (show === 'all' || a.status === 'growing') && (show !== 'due' || collection.isDue(a)) && (show !== 'nophoto' || noPhoto(a)) && (show !== 'noflower' || noFlower(a)) && placeOk(a) && filterOk(a, filters, tableCtx) && matches(a, searchWords)).sort(sorterOf(sort));
    return searchWords.length ? numberFirst(found, q, accNo) : found;
  });
  /** Round 394: an empty list says where it looked, and what matches the same words elsewhere. */
  const none = $derived.by(() => {
    if (list.length || !collection.accessions.length) return null;
    const ws = searchWords, gone = collection.noLongerHeld(), goneIds = new Set([...gone.deaccessioned, ...gone.dead].map((a) => a.id));
    const held = (a: Accession, state?: Held['state']): Held => ({ id: a.id, space: a.locationId && collection.location(a.locationId) ? (collection.placeOf(a.locationId) ?? null) : null, state: state ?? (goneIds.has(a.id) ? 'gone' : a.status === 'growing' ? 'growing' : 'archived') });
    const match = ws.length ? [...collection.accessions.filter((a) => matches(a, ws)).map((a) => held(a)), ...gone.removed.filter((a) => matches(a, ws)).map((a) => held(a, 'gone'))] : collection.accessions.filter(placeOk).map((a) => held(a));
    const narrowed = [show === 'due' ? 'among those due a look' : show === 'nophoto' ? 'among those with no photograph' : show === 'noflower' ? 'among those with no flowering recorded' : '', filtersOn ? 'with the filters set' : ''].filter(Boolean).join(', ');
    return { text: lookedWords({ words: ws.length ? q.trim() : '', spaces: byPlace.map((id) => collection.locationName(id)), states: show === 'all' ? 'all' : 'growing', narrowed }), at: elsewhere(match, byPlace.length ? (s) => !!s && within.has(s) : null) };
  });
  /** One press to what the empty list named: the words are kept, the view and the filters are let go. */
  async function lookIn(to: string, all = false) {
    place = to; show = all ? 'all' : 'growing'; filters = { ...NO_FILTERS };
    await tick();
    document.querySelector<HTMLElement>('.rows a, .pgrid a, .ptable tbody a')?.focus();
  }
  // Back to the list is the place it was left at (round 457; an outside review: the router put it back before the collection had
  // opened, over a page with no list). Held once the list is drawn, unless the reader has moved meanwhile.
  let backTo = $state(0);
  export const snapshot = {
    capture: () => backTo || Math.round(scrollY),
    restore: (y: number) => {
      backTo = y;
      const kinds = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;
      const theirs = () => { backTo = 0; for (const k of kinds) removeEventListener(k, theirs); };
      for (const k of kinds) addEventListener(k, theirs, { passive: true });
    }
  };
  $effect(() => {
    if (!opened || !backTo) return;
    const y = backTo;
    backTo = 0;
    void tick().then(() => holdScroll(y, true));
  });
  beforeNavigate(() => releaseScroll());
  // The list is drawn in pages of two hundred as the reader scrolls: fifteen hundred rows at once was five seconds to paint (round fifty-one, 5).
  const PAGE = 200;
  let limit = $state(PAGE);
  const shown = $derived(list.slice(0, limit));
  /** Room for the longest number shown, in rem: a mono figure at --fs-xs is under half a rem wide (round 378). */
  const longestNo = $derived(shown.reduce((n, a) => Math.max(n, accNo(a).length), 4) * 0.48);
  /** The plants listed with no repotting in the grower's log, for the line over the list (round 203). */
  const noRepotN = $derived(sort === 'repotted' ? list.filter((a) => collection.lastLine(a.id, 'repot') == null).length : 0);
  /** The plants listed with no watering in the grower's log, for the line over the list (round 426). */
  const noWaterN = $derived(sort === 'watered' ? list.filter((a) => !collection.lastWatered(a.id)).length : 0);
  let moreEl = $state<HTMLElement | null>(null);
  $effect(() => { void list; limit = PAGE; });
  $effect(() => {
    if (!moreEl) return;
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) limit += PAGE; }, { rootMargin: '600px 0px' });
    io.observe(moreEl);
    return () => io.disconnect();
  });
</script>

<svelte:head><title>My plants · Cultifolio</title></svelte:head>

<!-- No count over an empty list: "0 growing · 0 plant numbers" said nothing the steps below do not (round fifty-eight; the grower review). -->
<!-- "plant numbers", not "numbers given": the glossary's plain words (round fifty-eight; the accessibility review). -->
<!-- "N growing" alone: "31 growing · 41 plant numbers" left the grower wondering why the two differ (round sixty; the grower review, 16). -->
<!-- And no count while the collection is still opening: "0 growing" stood over "Opening your collection…" for as long as the
     open took (round sixty-six; the all-engines run, smoke 2527, a minute in Safari's engine on the PC; rule 2). -->
<!-- The sentence only while there is nothing yet (round 183; the review hand-off's 76.12): once there are plants, the list says it. -->
<!-- Round 274 (UX-5 6.1, board 29): the count under the title on a phone, growing, spaces and batches; the first visit's
     lead kept on a phone too, and its own "Add your first plant" in place of the head's button. -->
<div class="mp" class:side class:held={!opened}>
<div class="mpside">
<PageHead compact countRow keepSub={firstVisit} title="My plants" sub={opened && collection.accessions.length ? undefined : FIRST_LEAD} count={!opened || !collection.accessions.length ? undefined : headCount}>
  <!-- Round 256 (the UX hand-off's 93.10): shown at every width, as New space and New batch are; the top bar's bare "+"
       was a phone's only way to add a plant (it was hidden there since round fifty, 4, to keep the head to one line). -->
  {#if !firstVisit}<a class="btn pri" href="/plants/new" onclick={(e) => addLeavesExample(e, '/plants/new')}>Add a plant</a>{/if}
  <PlantsMenu />
</PageHead>
<ReportNews waiting />
<!-- Round 274 (UX-5 6.1): one line to Today, only when Today has something to look at, counted as Today counts it. -->
{#if look}<a class="tline" id="look-today" href="/today"><span><b>{look.n} to look at today</b> · {lookWhere(look, (id) => collection.location(id)?.name ?? collection.locationName(id))}</span><span class="arr" aria-hidden="true">→</span></a>{/if}
{#if side}
  <!-- Round 274 (UX-5 6.1, board 29): on a desktop the spaces and the states move to a left column, as the species index's
       filters do; the phone keeps the select and the chips. The same choices, in the address as before. -->
  <nav class="sidenav" id="plants-side" aria-label="Your plants by space and by state">
    <h2 class="k">Spaces</h2>
    <ul>
      <li><button type="button" aria-pressed={!place} onclick={() => (place = '')}>All spaces<span class="n">{growingN}</span></button></li>
      {#each sideSpaces as c (c.id)}<li style:padding-left="{c.depth * 14}px"><button type="button" aria-pressed={place === c.id} onclick={() => (place = c.id)}>{c.name}<span class="n">{c.n}</span></button></li>{/each}
    </ul>
    <h2 class="k">Show</h2>
    <ul>
      {#each showOpts as o (o.value)}<li><button type="button" aria-pressed={show === o.value} title={o.title} onclick={() => (show = o.value)}>{o.label}<span class="n">{o.n}</span></button></li>{/each}
      {#if wantedN}<li><a href="#wanted">Wanted<span class="n">{wantedN}</span></a></li>{/if}
      <li><a href="/plants/gone">No longer held<span class="n">{goneN}</span></a></li>
    </ul>
  </nav>
{/if}
</div>
<!-- Round 322: the page says when the answers its notices read are in (`settled`: the keep line's, the backup line's, sync's and the
     storage estimate's), and which way the list was drawn: with them above it, or before them, with them at its foot (round 280).
     A test that reads a notice waits on this, not on a timeout (r85u A16f read the backup line 5 s after the first row). -->
<div class="mpmain" data-notices-read={settled ? (drawnWith === false ? 'foot' : 'above') : undefined}>
<CollectionSwitch /><!-- round 121 (MYPLANTS 29): one home, Plants, Spaces, Batches -->


<!-- With the list, not before it: drawn as the collection opened, the search and the chips pushed "Opening your
     collection…" down under the reader for the moment the page waits for its notices (round eighty-four; P2). -->
<!-- Outside the list's block: an undo that empties the list still says what it did (round 181). -->
{#if undoMsg}<p class="small" id="imported-undone" role="status">{undoMsg}{#if undoGone}{' '}<a href="/plants/gone#gone-removed">See what was removed</a>.{/if}</p>{/if}
{#if wantMsg}<p class="small" id="want-added" role="status">{wantMsg.text}{#if wantMsg.undo}{' '}<button class="linkish" type="button" id="want-undo" onclick={wantMsg.undo}>Undo</button>{/if}</p>{/if}
{#if exampleMsg}<p class="small" role="status" id="example-refused">{exampleMsg}</p>{/if}
{#if cutShort}{@const missing = missingAfter(cutShort, (k) => collection.heldByKey(k))}<p class="small notice" id="import-cut-short">{#each openParts(cutShort, missing) as s, i}{#if i % 2}<span class:whole={s.length < 25}>{s}</span>{:else}{s}{/if}{/each} {#if !openDone(cutShort) || owes(missing)}<a href="/plants/import">Finish it</a>.{' '}{/if}<button class="linkish" type="button" id="import-cut-ok" onclick={endOpen}>Put this away</button></p>{/if}
{#if opened && collection.accessions.length}
{#if rounded.length}<RoundedSizes sizes={rounded} />{/if}
{#if lastImport}
  <!-- An import undone from here for a day (round 181; the review hand-off's 75.6), asked once more before it removes anything. -->
  <p class="small notice" id="imported-undo">{importedWords(lastImport, (x) => !!collection.accession(x), localDate())}
    {#if undoAsk && undoTouched}{@const rest = lastImport.plants.filter((x) => !!collection.accession(x)).length - undoTouched.length}<span id="imported-undo-since">{touchedWords(undoTouched.map((x) => accNo(collection.accession(x)!)))} Undo would remove {undoTouched.length === 1 ? 'it' : 'them'} too.</span> {#if rest > 0}<button class="btn small" type="button" id="imported-undo-keep" onclick={() => undoLastImport('touched')} aria-disabled={undoBusy}>Keep {undoTouched.length === 1 ? 'it' : 'those'}, remove the other {rest}</button> {/if}<button class="btn small" type="button" id="imported-undo-yes" onclick={() => undoLastImport()} aria-disabled={undoBusy}>Remove all of them</button> <button class="btn small" type="button" id="imported-undo-none" onclick={() => { undoAsk = false; undoTouched = null; }}>Leave the import as it is</button>
    {:else if undoAsk}<span>{undoAskWords(lastImport)}</span> <button class="btn small" type="button" id="imported-undo-yes" onclick={() => undoLastImport()} aria-disabled={undoBusy}>Yes, undo it</button> <button class="btn small" type="button" onclick={() => (undoAsk = false)}>{lastImport.plants.length ? 'Keep them' : 'Keep it'}</button>
    {:else}<button class="linkish" type="button" id="imported-undo-btn" onclick={askUndoImport} aria-disabled={undoBusy}>{undoLabel(lastImport, (x) => !!collection.accession(x))}</button> <button class="linkish" type="button" onclick={() => { forgetImport(); lastImport = importHere(); }}>Keep, and stop offering</button>{/if}
  </p>
{/if}
{#if lastUpdate}
  <p class="small notice" id="updated-undo">{updatedWords(lastUpdate, localDate())}
    {#if updateAsk}<span>Put back what {lastUpdate.plants === 1 ? 'it' : 'they'} held before? A plant edited since is left as it is, and named.</span> <button class="btn small" type="button" id="updated-undo-yes" onclick={undoLastUpdate} aria-disabled={undoBusy}>Yes, undo it</button> <button class="btn small" type="button" onclick={() => (updateAsk = false)}>Keep the update</button>
    {:else}<button class="linkish" type="button" id="updated-undo-btn" aria-label="Undo the update" onclick={async () => { updateAsk = true; await focusNext('#updated-undo-yes'); }}>Undo</button> <button class="linkish" type="button" aria-label="Keep the update, and stop offering" onclick={keepLastUpdate}>Keep, and stop offering</button>{/if}
  </p>
{/if}
<div class="toolrow plantstools">
  <input id="plants-q" class="searchbar" type="search" placeholder="Search my plants" aria-label="Search your plants" bind:value={q} />
{#if !few}
  <!-- Round 209 (the review hand-off's 85.1): filters for a collection of hundreds, folded until one is on; each is in the address.
       Round 274 (UX-5 6.1: "the stray Filter label goes"): its summary sits at the end of the search box's row, a funnel with
       its name for a screen reader (and in words on a wide screen); open, the filters take a row of their own under the
       chips, the summary at their head, its name in words. -->
  <details class="plantfilters" id="plant-filters" bind:open={filtersOpen}>
  <summary class="small" title="Filter"><svg class="funnel" viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 4h14l-5.5 6.5V16l-3-1.5v-4z" /></svg><span class="ftxt">Filter{filtersOn ? `: ${FILTER_KEYS.filter((k) => filters[k]).length + (filters.fn ? 1 : 0)} on` : ''}</span></summary>
  <div class="fltrow">
    {#each FILTER_KEYS as k (k)}
      {@const opts = filters[k] && !choices[k].some(([v]) => v === filters[k]) ? [...choices[k], [filters[k], 0] as [string, number]] : choices[k]}
      {#if opts.length}<label class="small">{FILTER_LABEL[k]} <select id="flt-{k}" bind:value={filters[k]}><option value="">Any</option>{#each opts as [v, n] (v)}<option value={v}>{choiceWords(k, v)} ({n})</option>{/each}</select></label>{/if}
    {/each}
    <label class="check small"><input type="checkbox" id="flt-fn" bind:checked={filters.fn} /> Has a field number</label>
    {#if filtersOn}<button class="linkish small" type="button" id="flt-clear" onclick={() => (filters = { ...NO_FILTERS })}>Clear filters</button>{/if}
  </div>
  <p class="small muted">The family is the reference entry's for the species each plant is filed under{refs.size ? '' : ', not read yet: no plant is listed by family until it is'}.</p>
</details>
  <!-- Round 394: at the foot alone it was found only past the last row. Beside the filters, and like them a mark on a phone, where the row of controls has no room. -->
  {#if !selecting && list.length}<button class="linkish selectop" type="button" id="select-several" title="Select several" onclick={selectSeveral}><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2.5 5.5l1.5 1.5 3-3M2.5 13.5l1.5 1.5 3-3M10 6h7.5M10 14h7.5" /></svg><span class="seltxt">Select several</span></button>{/if}
{/if}
  <!-- One place and what is inside it; the address carries it, so a place page can link here (round sixty-one; the grower
       review, 7). Offered with the "By space" order, or while a space is chosen, so the phone's first screen keeps its one row. -->
  {#if (q.trim() || show !== 'growing') && list.length}<a class="btn small" href="/labels?acc={list.map((a) => a.id).join(',')}" title="Labels for exactly the plants listed here">Labels for these {list.length}</a>{/if}
  <!-- "Due" by each plant's rhythm, which a place or the plant may set; none by default since round 175 (66.2). -->
  <!-- The one toggle group, as chips, with a name for the group (round fifty-eight; the accessibility review). -->
  {#if !few}<ToggleGroup chips class="showrow" style="margin: 0" label="Which plants" bind:value={show} options={showOpts} />{/if}
</div>
{#if !few && (show === 'noflower' || sort === 'repotted')}
  <!-- Round 203 (the review hand-off's 85.6): what the view reads, and what it does not say. -->
  <p class="small muted" id="own-record">{#if show === 'noflower'}<label>No flowering line in the last <select id="flower-years" aria-label="Years" bind:value={years}>{#each [1, 2, 3, 4, 5, 10] as y (y)}<option value={y}>{y}</option>{/each}</select> {years === 1 ? 'year' : 'years'}</label>, from your own log only: a plant listed has none recorded, which is not the same as not flowering.{/if}{#if show === 'noflower' && sort === 'repotted'}{' '}{/if}{#if sort === 'repotted'}Oldest repotting in your own log first; {noRepotN === 0 ? 'every plant listed has one recorded.' : `${noRepotN} with none recorded ${noRepotN === 1 ? 'comes' : 'come'} last.`}{/if} Neither says when a species should flower or be repotted.</p>
{/if}
{#if !few && sort === 'watered' && noWaterN}
  <!-- Round 426: they came last with nothing to say why. Counted as Today counts them. -->
  <p class="small muted" id="water-record">{noWaterN === 1 ? '1 plant has no watering recorded and is' : `${noWaterN} plants have no watering recorded and are`} counted from the day {noWaterN === 1 ? 'it was' : 'they were'} added.</p>
{/if}
{#if opened && collection.accessions.length}
<!-- Round 274 (UX-5 6.1): one row of controls, sort, space and the three views; Select is at the list's foot. -->
<div class="listbar">
  {#if !few}<select id="plants-sort" class="sortsel" aria-label="Sort" bind:value={sort}><option value="number">Highest number</option><option value="name">By name</option><option value="watered">Longest unwatered</option><option value="place">By space</option>{#each collection.ownFields as o (o.key)}<option value={o.key}>By {o.name}</option>{/each}<option value="repotted">Longest since repotted</option></select>{/if}
{#if !few && spaceChips.length}
  <!-- Round 121 (MYPLANTS 29): each space holding plants of its own, in walking order, with its count; "All spaces" first.
       Round 183 (the review hand-off's 76.12): a select beside the view switch, where a second row of pills stood under
       the state chips with nothing to say which was which. -->
  <select id="plants-space" class="spacesel" aria-label="Space" bind:value={place}>
    <option value="">All spaces · {growingN}</option>
    {#each spaceChips as c (c.id)}<option value={c.id}>{c.name} · {c.n}</option>{/each}
  </select>
{/if}
  <div class="viewsw" role="group" aria-label="View">
  {#each [{ v: 'grid', t: 'Photographs' }, { v: 'rows', t: 'Rows' }, { v: 'table', t: 'Table' }] as o (o.v)}<button type="button" aria-pressed={view === o.v} aria-label={o.t} title={o.t} onclick={() => setView(o.v as View)}><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6">{#if o.v === 'grid'}<rect x="3" y="3" width="6" height="6" /><rect x="11" y="3" width="6" height="6" /><rect x="3" y="11" width="6" height="6" /><rect x="11" y="11" width="6" height="6" />{:else if o.v === 'rows'}<path d="M3 5h14M3 10h14M3 15h14" />{:else}<rect x="3" y="4" width="14" height="12" /><path d="M3 8h14M8 8v8" />{/if}</svg></button>{/each}
  </div>
</div>
{/if}
{/if}

<HeldNote />
{#if collection.lastWriteError}
  <div class="notice err" role="alert" id="write-error">This change was not saved: {collection.lastWriteError}.{#if collection.lastWriteError !== CLOSED_WORDS}{' '}Free space or <a href="/backup">back up now</a>.{/if}</div><!-- the example closed in another tab is not a full phone (round sixty-nine; triage-68 X9; S-C5) -->
{/if}
<!-- Round 280 (the layout-shift audit, 5): the keeping lines are drawn above the list only when they were known as it was
     drawn; when the list came first (the 400 ms ceiling under load), they come under it, where they move no row. -->
{#snippet keepLines()}
{#if opened && storageLow && !storageNoticeHidden && !PAGE_IN_DEMO}<!-- not in the example, where Backup is shut and nothing is kept (round sixty-nine; triage-68 X9; S-C5) -->
  <div class="notice" id="storage-notice">This browser's storage is nearly full: it may clear photographs to make room. <a href="/backup">Back up now</a>. <button class="linkish" type="button" onclick={hideStorageNotice}>Hide for now</button></div>
{:else if opened && PAGE_IN_DEMO}
  <!-- The example is backed up nowhere and has no backup to offer: it is deleted on Leave (round sixty-seven; triage-66 V7; R45-3).
       Round 183 (the review hand-off's 76.6): the bar above says so on every page; a third line here said it again. -->
{:else if opened && backupReminder.nudge}
  <!-- The layer's line, drawn here with the list, under the search, never above the title (round eighty-four; P2, A12). -->
  <!-- With a backup behind it, what changed since (round 177; 70.1): it comes back after 30 days with changes. -->
  <p class="backupnudge" id="backup-nudge">{#if backupReminder.since?.last}{backupLine(backupReminder.since, day.current, holds)}{:else}{collection.accessions.length} plants and no backup yet: a backup is one file you keep somewhere else.{/if} <a href="/backup">Back up now</a> <button class="linkish nudgehide" type="button" onclick={hideNudge}>Not now</button></p>
{:else if opened && !sync.configured && collection.accessions.length}<!-- whatever the browser answered: it is no backup (round 380) --><!-- one backup reminder at a time, and none over an empty list (round eighty-two; the independent review's 15) -->
  <!-- Round 116 (MYPLANTS 26): true of the device it is read on; on an iPhone or iPad in Safari it opens the sheet. -->
  <!-- Round 177 (70.1, 70.7): the backup's age and what changed since, and Install as a button where the browser offers one. -->
  {#if iosInBrowser()}<p class="small muted keepline" id="storage-notice">{storageWords(true).lead} <button type="button" class="linkish" onclick={() => (keepSheet.open = true)}>{storageWords(true).act}</button>{#if backupReminder.since && firstLineDue(backupReminder.since, holds)}{' '}<span id="backup-age">{backupLine(backupReminder.since, day.current, holds)}</span>{/if}</p>{:else}<p class="small muted keepline" id="storage-notice">{KEEP_SHORT}{#if backupReminder.since && firstLineDue(backupReminder.since, holds)}{' '}<span id="backup-age">{backupLine(backupReminder.since, day.current, holds)}</span>{/if} <a href="/backup">Back up</a> <InstallButton /></p>{/if}
{/if}
{/snippet}
{#if drawnWith === true}{@render keepLines()}{/if}
<!-- What "set aside" meant, and "version of the app", not "build" (round fifty-eight; the accessibility review). -->
{#if collection.incomplete}<StateNote word="{collection.incomplete} waiting" id="incomplete-notice">{collection.incomplete} {collection.incomplete === 1 ? 'record waits' : 'records wait'} for a field this device does not have ({#if sync.quarantined.length}a sync bundle from a newer version of the app, which could not be read here; see <a href="/sync">Sync</a>{:else}a file that never had it, or a sync bundle from a newer version of the app that has not arrived{/if}), and {collection.incomplete === 1 ? 'is' : 'are'} not shown until it comes; a plant's own page, by its number, says which field. <a href="/glossary">Glossary</a>.</StateNote>{/if}

{#if !opened}
  <Opening />
{:else if !collection.accessions.length && example.seeding}
  <!-- The example being set out: said, not "Nothing here yet" under it (round sixty-three, V2). -->
  <p class="muted" role="status" id="example-opening">Setting out the example collection…</p>
{:else if !collection.accessions.length}
  <!-- Round 119 (MYPLANTS 27 a): three ways in, no setup first. The numbered steps (round fifty-eight) are gone: a plant's
       own page asks where it lives, and Today asks for the frost watch's location. -->
  <!-- Round 274 (UX-5 6.1, board 29): one main action, the example directly under it, then the other ways and what you
       get, in the same words. The example's button stood 713 px down, under the list of what you get. -->
  <div class="emptybox firstways" id="first-ways">
    <p class="firstadd"><a class="btn pri big" id="first-add" href="/plants/new" onclick={(e) => addLeavesExample(e, '/plants/new')}>Add your first plant</a><span class="muted">Type its name. Half a minute.</span></p>
    {#if !PAGE_IN_DEMO}<section class="excard" id="example-card" aria-labelledby="example-card-h"><h2 id="example-card-h">{EXAMPLE_CARD.head}</h2><p>{EXAMPLE_CARD.body}</p><TrySample quiet /></section>{/if}
    <h2 class="sec2">Other ways to start</h2>
    <WayRows ways={OTHER_WAYS} lead={false} />
    <h2 class="sec2 gets-h">What you get</h2>
    <dl class="gets">
      <div><dt>A number and a label</dt> <dd>for every plant, with a code that opens its record.</dd></div>
      <div><dt>Today</dt> <dd>what is due a look, and frost at your location.</dd></div>
      <div><dt>Its habitat beside your space</dt> <dd>the species' figures set against yours.</dd></div>
    </dl>
    <p class="muted small" id="first-moving">Moving from another device? <a href="/sync#join">Join your sync</a> or <a href="/backup">restore a backup</a>.{#if appleDevice}{' '}On an iPhone or iPad, Safari and the Home Screen app keep separate collections: plants added in one are not in the other.{/if}</p>
  </div>
{:else}
  {#if byPlace.length && !place}
    <!-- What the list is held to, said, with the way to the words instead (round sixty-one; the grower review, 7). -->
    <p class="small muted" id="q-place">The plants at {byPlace.map((id) => collection.locationName(id)).join(' and ')} and inside, since the search names {byPlace.length === 1 ? 'that space' : 'those spaces'}. <button class="linkish" type="button" id="q-words" onclick={() => (wordsOnly = true)}>Every plant that mentions “{q.trim()}” instead</button></p>
  {/if}
  {#if view === 'grid' && list.length && !prefs.referencePhotos && list.some((a) => !collection.cover(a.id))}<!-- the grid only: the rows show a plant's own photograph or none (round 274) -->
    <!-- One line, the disclosure behind it: the paragraph stood between the chips and the first plant on a phone (round fifty, 4). -->
    <div style="margin: 0 0 8px"><RefPhotoOffer link buckets what="the reference’s photographs for plants without their own" /></div>
  {/if}
  <!-- Drawn while selecting even when the list is empty: a Move that emptied a place's list unmounted it, and focus fell to the page (round sixty-two; the grower review, 10). -->
  {#if list.length || selecting}<SelectMode plants={list} start={selectStart} bind:on={selecting} back={selectFrom} />{/if}
  {#if !list.length}
  <div class="emptybox" id="none-match"><p class="muted">{none?.text ?? 'No plants match.'}</p>
    {#if none}{@const at = none.at}
    {#if at.spaces.length || at.hidden || at.archived || at.gone}
    <ul class="else" id="none-elsewhere" aria-label="Elsewhere">
      {#if at.hidden}<li><button class="linkish" type="button" onclick={() => lookIn(place)}>{at.hidden} left out by the view or the filters</button></li>{/if}
      {#each at.spaces as s (s.id)}<li><button class="linkish" type="button" onclick={() => lookIn(s.id)}>{s.n} {s.id ? `in ${collection.locationName(s.id)}` : 'with no space'}</button></li>{/each}
      {#if at.more}<li><button class="linkish" type="button" onclick={() => lookIn('')}>{at.more} in other spaces</button></li>{/if}
      {#if at.archived}<li><button class="linkish" type="button" onclick={() => lookIn('', true)}>{at.archived} archived</button></li>{/if}
      {#if at.gone}<li><a href="/plants/gone">{at.gone} no longer held</a></li>{/if}
    </ul>
    {/if}
    {#if q.trim()}<p class="small"><a id="none-reference" href="/search?q={encodeURIComponent(q.trim())}">Search the reference for “{q.trim()}”</a></p>{/if}
    {/if}
  </div>
  {:else}
  {#if view === 'grid'}
  <!-- Round 121: the photographs, each tile its plant's own, else the reference's marked "ref", else its initials. -->
  <ul class="pgrid">
    {#each shown as a (a.id)}
      {@const th = thumbs.get(speciesSlug(a.taxonName))}
      {@const own = collection.cover(a.id)}
      {@const w = sinceWater(a.id)}
      <li><a class="ptile" href={plantHref(a)}>
        <span class="pim">{#if own}<PhotoImg id={own.id} alt="" loading="lazy" />{:else if th}<img src={imgUrl(photoAt(th, 'small'))} alt="" loading="lazy" onerror={(e) => ((e.currentTarget as HTMLImageElement).style.display = 'none')} /><span class="refmark" title="The reference's photograph of the species, not of this plant">ref<span class="sr"> photo</span></span>{:else}<span class="ini" aria-hidden="true">{initials(a)}</span>{/if}</span>
        <span class="pnm"><PlantName plant={a} common={orderNames.get(a.id)} /></span>
        <span class="pwh small muted">{a.locationId && collection.location(a.locationId) ? collection.location(a.locationId)?.name : 'No space'}{a.status === 'growing' ? ` · ${w == null ? 'no watering yet' : `${w} d`}` : ''}</span>
        {#if a.status === 'growing' && collection.isDue(a)}<span class="pst">look</span>{:else if a.status === 'growing' && collection.resting(a)}<span class="pst">resting</span>{/if}
      </a></li>
    {/each}
  </ul>
  {:else if view === 'table'}
  <!-- Round 121: the table, grouped by space under All, each group with its "Watered"; a heading sorts it. -->
  <p class="small tablecsv"><button class="linkish" type="button" onclick={csvShown}>CSV of these {list.length}</button></p>
  <!-- Round 209 (85.1): more columns from the plants sheet's fields, chosen on this device; each heading sorts. -->
  <details class="tablecols small" id="table-cols"><summary>Columns{shownCols.length ? ` (${shownCols.length} more)` : ''}</summary>
    <div class="fltrow">{#each [...COL_IDS, ...collection.ownFields.map((o) => o.key)] as c (c)}<label class="check"><input type="checkbox" data-col={c} checked={shownCols.includes(c)} onchange={() => toggleCol(c)} /> {colLabel(c)}</label>{/each}</div>
  </details>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <div class="scroll-x" tabindex="0" role="region" aria-label="Your plants as a table">
  <table class="ptable">
    <thead><tr>
      <th scope="col" aria-sort={sort === 'number' ? 'descending' : 'none'}><button class="linkish" type="button" onclick={() => sortBy('number')}>Number</button></th>
      <th scope="col" aria-sort={sort === 'name' ? 'ascending' : 'none'}><button class="linkish" type="button" onclick={() => sortBy('name')}>Name</button></th>
      <th scope="col">Came</th>
      <th scope="col" aria-sort={sort === 'watered' ? 'descending' : 'none'}><button class="linkish" type="button" onclick={() => sortBy('watered')}>Since water</button></th>
      {#each shownCols as c (c)}<th scope="col" data-col={c} aria-sort={sort === c ? (c === 'photos' ? 'descending' : 'ascending') : 'none'}><button class="linkish" type="button" onclick={() => sortBy(c as Sort)}>{colLabel(c)}</button></th>{/each}
    </tr></thead>
    {#each place ? [{ id: place, name: collection.locationName(place), all: undefined as Accession[] | undefined, plants: shown }] : groups as g (g.id)}
      <tbody>
        {#if !place}<tr class="grp"><th scope="rowgroup" colspan={4 + shownCols.length}><span>{g.name}</span> <span class="muted small">{(g.all ?? g.plants).length}</span> <button class="linkish small" type="button" onclick={() => waterGroup(g)} aria-disabled={!!wateringGroup}>Watered</button></th></tr>{/if}
        {#each g.plants as a (a.id)}
          {@const w = sinceWater(a.id)}
          <tr><td class="mono"><a href={plantHref(a)}>{accNo(a)}</a></td><td><PlantName plant={a} common={orderNames.get(a.id)} /></td><td class="small">{a.acquired ?? 'day not recorded'}{a.sourceFrom ? ` · ${a.sourceFrom}` : ''}</td><td class="num" class:due={collection.isDue(a)}>{a.status !== 'growing' ? '' : w == null ? '–' : `${w} d`}</td>{#each shownCols as c (c)}{@const v = colValue(c, a, tableCtx)}<td class="small" class:num={typeof v === 'number'} data-col={c}>{v ?? ''}</td>{/each}</tr>
        {/each}
      </tbody>
    {/each}
  </table>
  </div>
  {:else}
  <!-- Round 274 (UX-5 6.1, board 29): each row a 52 px thumbnail, the plant's own newest photograph or a quiet camera tile
       (never the species photograph: a list of third-party thumbnails would need a credit on each); the number, the name,
       and one line "{space} · {watered}", the watered words first, in the warm ink, for a plant past its rhythm. On a
       desktop the space (with its parent) and the watered words are columns of their own. -->
  <!-- Round 378 (Design's reply 14, 8): the name leads and the number has its own place at the row's end; or the number
       leads, as it did, for a grower who reads by it (the foot's "Lead with the number"). -->
  <div class="rowhead" class:byno={prefs.numberFirst} aria-hidden="true"><span></span><span>Plant</span><span>Space</span><span>Watered</span>{#if !prefs.numberFirst}<span class="hno">Number</span>{/if}</div>
  <ul class="rows" class:byno={prefs.numberFirst} style:--no="{longestNo}rem">
    {#each shown as a (a.id)}
      {@const w = sinceWater(a.id)}
      {@const own = collection.cover(a.id)}
      {@const wtext = w == null ? collection.wateringWords(a) : w === 0 ? 'watered today' : `watered ${w} d ago`}
      {@const due = collection.isDue(a)}
      {@const sp = spaceOf(a)}
      {@const said = a.status === 'growing' || !!collection.lastWatered(a.id)}
      <li class="accline">
        <!-- By its identity while another plant shares its number (round sixty). -->
        <a class="azrow accrow" href={plantHref(a)}>
          <span class="im" class:own={!!own}>{#if own}<PhotoImg id={own.id} alt="" loading="lazy" />{:else}<svg class="cam" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 8h3l2-2.5h6L17 8h3v11H4z" /><circle cx="12" cy="13" r="3.4" /></svg>{/if}</span>
          <span class="txt">
            {#if prefs.numberFirst}<span class="accno">{accNo(a)}</span>{/if}
            <span class="nm"><span><PlantName plant={a} common={everydayOf(a)} /></span></span>
            <span class="me"><span class="sr">{', '}</span>{#if due && said}<b class="wdue">{wtext}</b>{#if sp}<span class="mesp" title={sp}>{' · '}{placeTail(sp)}</span>{/if}{:else}<span class="mesp" title={sp}>{sp ? placeTail(sp) : 'No space'}</span>{#if said}<span class="mew">{' · '}{wtext}</span>{/if}{/if}{#if kindOf(a) !== 'species'}<span class="pill c">{kindOf(a)}</span>{/if}{#if a.fieldNumber}<span class="fnchip">{a.fieldNumber}</span>{/if}{#if a.status !== 'growing'}<span class="pill">{a.status}</span>{/if}</span>
          </span>
          <span class="col csp"><span class="sr">{', '}</span>{sp ?? 'No space'}</span>
          <span class="col cw fig" class:due>{#if said}<span class="sr">{', '}</span>{wtext}{/if}</span>
          {#if !prefs.numberFirst}<span class="sr">{', '}</span><span class="accno end">{accNo(a)}</span>{/if}
        </a>
        <!-- The one thing done to a plant without opening its page: a watering today, with an Undo (round forty-nine, 3). -->
        <!-- aria-disabled while it saves: a disabled button drops keyboard focus to the page, and the toast's Undo is then 23 Tabs away (round sixty; the accessibility review, 1). -->
        {#if a.status === 'growing'}<button class="btn small wbtn" type="button" onclick={() => water(a)} aria-disabled={watering === a.id} aria-label="Water {accNo(a)}, record watered today" title="Record watered today">Water</button>{/if}
      </li>
    {/each}
  </ul>
  {/if}
  {#if shown.length < list.length}<div class="more" bind:this={moreEl}><button class="btn small" type="button" onclick={() => (limit += PAGE)}>More ({list.length - shown.length} further down)</button></div>{/if}
  <!-- Round 274 (UX-5 6.1): "Select several" at the list's foot, where the head's row held "Select"; the selection's own
       head takes over above the list while it is on, with its "Done selecting" focused. -->
  <p class="seccount listfoot">{list.length} of {collection.accessions.length} shown{#if !selecting}{' · '}<button class="linkish" type="button" id="select-toggle" onclick={selectSeveral}>Select several</button>{#if view === 'rows'}{' · '}<button class="linkish" type="button" id="number-first" aria-pressed={prefs.numberFirst} onclick={() => (prefs.numberFirst = !prefs.numberFirst)}>Lead with the number</button>{/if}{/if}</p>
  {/if}
{/if}
{#if drawnWith === false}<div class="keepbelow">{@render keepLines()}</div>{/if}
<!-- With the list and not before it, as everything here (round 400): drawn as the collection opened, Wanted stood 229 px higher
     for a moment, and a press on "Add a note" as the list came in was lost (r60 9, on its retry alone in Firefox). -->
{#if opened}<PlantsFoot />{/if}
</div>
</div>

<style>
  .keepline { margin: -6px 0 10px; }
  .backupnudge { margin: 0 0 10px; padding: 8px 12px; border-left: 3px solid var(--warn, #b8692a); background: var(--card); border-radius: var(--r); font-size: var(--fs-md); font-family: var(--ui-local); }
  /* Set in the system's own face, never the web font (round eighty-five; outside review A16f): drawn with the list, it
     was set in the stand-in face on a cold phone and reflowed from three lines to two when Public Sans arrived, and the
     whole list under it moved up (0.206 on a throttled phone with 421 plants; 0.22 measured here at 375 px). The
     stand-in is the web font's width, so it reads the same. */
  .backupnudge :global(button) { font-family: inherit; }
  .backupnudge .nudgehide { padding: 0 0 0 6px; color: var(--ink3); }
  /* The link in the sentence keeps the sentence's line but takes a thumb's height (round sixty-one; the accessibility review, 18). */
  .backupnudge a { display: inline-block; padding: 12px 2px; margin: -12px 0; }
  .plantfilters, .tablecols { margin: 0 0 10px; }
  .plantfilters > summary, .tablecols > summary { cursor: pointer; min-height: var(--tap); display: flex; align-items: center; }
  .fltrow { display: flex; flex-wrap: wrap; gap: 8px 16px; align-items: center; }
  .fltrow select { max-width: 16rem; }
  @media print { .backupnudge { display: none !important; } } /* a printed page carries the page, not advice about backups (round sixty-one; the triage, decision 4) */
  .more { display: flex; justify-content: center; padding: 10px 0; }
  /* In running text, each of them: the finger's height is the theme's invisible margin, not a taller line (round eighty-four; P8). */
  .sortsel { border: 1px solid var(--field-edge); background: var(--card); border-radius: var(--r); padding: 8px 10px; min-height: 48px; /* round 268: a field's 48 px, as the search beside it, so the two stand level (smoke-3 round fifty: 4 px apart in Firefox at 44) */ font: inherit; font-size: var(--fs-md); color: var(--ink); } /* an edge at 3:1: --rule was 1.17:1 (round fifty-nine) */
  .muted { color: var(--ink3); }
  .notice .linkish { background: none; border: 0; padding: 0; color: var(--ink3); font: inherit; text-decoration: underline; cursor: pointer; }
  .im.own { box-shadow: none; outline: 2px solid var(--accent); outline-offset: -2px; } /* a ring, not a shadow (DESIGN-87; round eighty-seven's stage-3 integration) */
  /* The rows are a list, so a screen reader says how many and where it is (round 219). */
  ul.rows { list-style: none; padding: 0; }
  .else { list-style: none; display: flex; flex-wrap: wrap; gap: 0 18px; margin: 0; padding: 0; }
  .else li > * { display: inline-flex; align-items: center; min-height: var(--tap); }
  .selectop { order: 1; flex: none; display: inline-flex; align-items: center; justify-content: center; min-width: var(--tap); min-height: var(--tap); white-space: nowrap; }
  .selectop svg { display: none; }
  .accline { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 4px; }
  .wbtn { min-height: var(--tap); min-width: var(--tap); } /* the tap token: 44 px under a finger (round fifty-nine) */
  /* Rows of two lines, about 56px; a name wraps between words, never inside one ("Astrophytu m"): the theme's anywhere is for the catalogue's tiles (round fifty-eight; the grower review). */
  .accrow .nm { overflow-wrap: break-word; word-break: normal; }
  .accrow .nm :global(i) { overflow-wrap: break-word; }
  .firstways { display: grid; gap: 14px; margin: 4px 0 16px; }
  .gets-h { margin: 8px 0 0; font-size: var(--fs-xs); color: var(--ink3); }
  .gets { margin: 0; display: grid; border-top: 1px solid var(--rule2); }
  .gets div { padding: 10px 0; border-bottom: 1px solid var(--rule2); font-size: var(--fs-md); }
  .gets dt { display: inline; font-weight: 600; }
  .gets dd { display: inline; margin: 0; color: var(--ink2); }
  #first-moving { margin: 0; }
  .small { font-size: var(--fs-md); }
  .whole { white-space: nowrap; } /* round 430: a plant's number is never cut at its hyphen */
  /* On a phone the figure goes under the name instead of away: "which of these did I water last" is the question the list is for. */
  /* The first screen is for the list: the search and the sort share a row, the chips are one row scrolled sideways (round fifty, 4). */
  @media (max-width: 640px) {
    .plantstools { margin-top: 0; padding-top: 4px; row-gap: 6px; }
    .plantstools .searchbar { min-width: 0; flex-basis: 160px; }
    .plantstools > a.btn.small { flex: none; order: 3; } /* the labels link does not squeeze the search box (round fifty-two, 6) */
    /* :global, since the row is the toggle group's own markup (round fifty-eight; the accessibility review). */
    .plantstools :global(.showrow) { flex-basis: 100%; flex-wrap: nowrap; overflow-x: auto; -webkit-overflow-scrolling: touch; scrollbar-width: none; margin: 0 -16px !important; padding: 2px 16px; }
    .plantstools :global(.showrow::-webkit-scrollbar) { display: none; }
    /* The cut edge of the chip row fades, so it reads as a row that scrolls (round 183; 76.12). */
    .plantstools :global(.showrow) { mask-image: linear-gradient(to right, #000 calc(100% - 28px), transparent); -webkit-mask-image: linear-gradient(to right, #000 calc(100% - 28px), transparent); }
    .plantstools :global(.showrow .chipbtn) { flex: none; white-space: nowrap; }
  }
  /* Round eighty-seven, stage-3 integration (DESIGN-87: data looks like data, no chips): a number as plain figures. */
  .accno { background: none; padding: 0; border-radius: 0; font-variant-numeric: tabular-nums lining-nums; }
  /* A kind and a field number as words in a row, not a pill or a chip. */
  .pill { border: 0; background: none; padding: 0; border-radius: 0; letter-spacing: 0; }
  .pill.c { color: var(--cool); }
  .fnchip { background: none; border: 0; padding: 0; border-radius: 0; }
  /* A reference photograph in the grid is marked as one (round 119; MYPLANTS 27 c). */
  .refmark { position: absolute; right: 2px; bottom: 2px; padding: 0 4px; border-radius: 4px; background: rgb(0 0 0 / 0.55); color: #fff; font-size: 12px; line-height: 16px; }
  .listbar { display: flex; align-items: center; gap: 8px; margin: 0 0 10px; }
  /* Round 241 (REVIEW-2's 88.4): the site's own field ground and ink, as every .field select has, not the browser's grey. */
  .spacesel { flex: 1 1 10em; min-width: 0; max-width: 18em; min-height: var(--tap); background: var(--field); color: var(--ink); }
  .listbar .viewsw { margin-left: auto; }
  .viewsw { display: inline-flex; flex: none; border: 1px solid var(--field-edge); border-radius: var(--r-sm); overflow: hidden; }
  .viewsw button { display: grid; place-items: center; width: var(--tap); min-height: var(--tap); border: 0; background: none; color: var(--ink3); cursor: pointer; }
  .viewsw button[aria-pressed='true'] { background: var(--ink); color: var(--bg); }
  .pgrid { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 14px 10px; }
  .ptile { display: grid; gap: 2px; color: inherit; text-decoration: none; }
  .ptile:hover .pnm { text-decoration: underline; }
  .pim { position: relative; display: grid; place-items: center; aspect-ratio: 1; border-radius: var(--r-sm); overflow: hidden; background: var(--sunk); }
  .pim :global(img) { width: 100%; height: 100%; object-fit: cover; }
  .pim .ini { font-size: var(--fs-xl, 1.6rem); color: var(--ink3); }
  .pnm { margin-top: 4px; overflow-wrap: anywhere; }
  .pst { justify-self: start; font-size: var(--fs-xs); color: var(--warm-ink); font-weight: 600; }
  .ptable { width: 100%; border-collapse: collapse; font-size: var(--fs-md); }
  .ptable th, .ptable td { text-align: start; padding: 8px 10px 8px 0; border-bottom: 1px solid var(--rule2); vertical-align: baseline; }
  .ptable thead th { font-size: var(--fs-sm); color: var(--ink3); font-weight: 600; }
  .ptable .grp th { padding-top: 16px; font-weight: 600; border-bottom-color: var(--rule); }
  .ptable .grp .linkish { margin-left: 8px; }
  .ptable .num { font-variant-numeric: tabular-nums; white-space: nowrap; }
  .ptable .num.due { color: var(--warm-ink); font-weight: 600; }
  .tablecsv { margin: 0 0 6px; }
  /* Round 274 (UX-5 6.1, board 29): the list's rows. A 52 px thumbnail, the plant's own photograph or a camera tile; the
     number in the mono face over the name (which may wrap to two lines); one line under it. The rows are the theme's
     .azrow grid, set here. */
  .rows .accrow { display: grid; grid-template-columns: 52px minmax(0, 1fr); align-items: center; gap: 12px; min-height: 64px; padding: 8px 0; }
  .rows .im { position: relative; display: grid; place-items: center; width: 52px; height: 52px; border-radius: var(--r-sm); overflow: hidden; background: var(--sunk); color: var(--ink3); }
  .rows .im :global(img) { width: 100%; height: 100%; object-fit: cover; }
  .rows .txt { display: grid; gap: 1px; min-width: 0; }
  .rows .accno { font-family: var(--mono); font-size: var(--fs-xs); color: var(--ink3); }
  .rows .me { display: flex; gap: 0 8px; min-width: 0; overflow: hidden; white-space: nowrap; font-family: var(--ui); font-variant-numeric: var(--figs); font-size: var(--fs-sm); color: var(--ink2); }
  .rows .me > :global(*) { flex: none; }
  .rows .me .mesp { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
  .rows .wdue { color: var(--warm-ink); font-weight: 600; }
  .rows .col, .rowhead { display: none; }
  /* Round 378: the name first, in a room of two lines so an everyday name that comes late moves nothing; the number in a
     place of its own at the row's end, over Water on a phone, as wide as the list's longest, wrapping past a third. */
  .rows:not(.byno) .accline { position: relative; grid-template-columns: minmax(0, 1fr) minmax(min(var(--no), 34%), auto); }
  .rows:not(.byno) .nm { display: grid; grid-template-columns: minmax(0, 1fr); align-content: center; min-height: 2.6em; }
  .rows:not(.byno) .nm :global(.known) { font-weight: 600; }
  .rows:not(.byno) .nm :global(.under) { display: block; }
  .rows:not(.byno) .accno.end { position: absolute; top: 9px; right: 0; max-width: max(34%, var(--tap)); text-align: right; white-space: normal; overflow-wrap: anywhere; }
  .rows:not(.byno) .wbtn { justify-self: end; margin-top: 22px; }
  /* The line to Today (round 274): on the warning ground, the count first. */
  .tline { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin: 0 0 12px; padding: 10px 14px; min-height: var(--tap); border: 1px solid var(--warnline); border-radius: var(--r); background: var(--warm-soft); color: var(--warm-ink); text-decoration: none; font-size: var(--fs-md); }
  .tline:hover b { text-decoration: underline; }
  /* Drawn with the list, so set in the system's own face, as the backup line is (round eighty-five, A16f): in the web
     font's stand-in it was another height once the font arrived, and moved the whole list (r85u, 0.025). One line. */
  .tline { font-family: var(--ui-local); }
  .tline > span:first-child { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .listfoot .linkish { font-weight: 600; white-space: normal; text-align: start; } /* at 200% text on a 320 px phone the longer one wraps (r61a 7) */
  /* The first visit (round 274): the main action across the column, its time under it; the example in its own card. */
  .firstadd { display: grid; gap: 6px; justify-items: center; margin: 4px 0 0; }
  .firstadd .btn { width: 100%; min-height: 48px; justify-content: center; } /* a way row's height (r119b 1) */
  .excard { padding: 14px 16px; border: 1px solid var(--accent); border-radius: var(--r); background: var(--accent-soft); }
  .excard h2 { margin: 0; font-size: var(--fs-lg); }
  .excard p { margin: 4px 0 12px; font-size: var(--fs-md); }
  .excard :global(.trysample .btn) { width: 100%; justify-content: center; }
  .sec2 { margin: 10px 0 0; font-size: var(--fs-lg); }
  /* As wide as its longest option, up to the row, and onto a line of its own before it is cut: at 200% text a 44% cap showed "Newe" (round sixty-one; the accessibility review, 7). */
  .listbar .sortsel { flex: 0 1 9.5em; min-width: min(9.5em, 100%); max-width: 100%; min-height: var(--tap); }
  /* The row of controls (round 274): sort and space share what the views leave. */
  .listbar { flex-wrap: wrap; }
  /* The filters (round 274): a funnel at the end of the search's row; open, a row of their own under the chips. */
  .plantstools .plantfilters { order: 1; flex: none; margin: 0; }
  .plantstools :global(.showrow) { order: 2; }
  .plantstools .plantfilters[open] { order: 3; flex-basis: 100%; }
  /* Open, the row stops being sticky: the filters would otherwise ride over the list as it scrolls. */
  .plantstools:has(.plantfilters[open]) { position: static; }
  .plantfilters > summary { gap: 6px; min-width: var(--tap); justify-content: center; }
  .plantfilters:not([open]) .ftxt { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  .plantfilters[open] > summary { justify-content: start; }
  @media (max-width: 640px) {
    .listbar .sortsel, .listbar .spacesel { flex: 1 1 0; min-width: min(7.5em, 100%); max-width: none; font-size: var(--fs-sm); }
    .listbar .spacesel { min-width: 0; }
    .listbar .viewsw button { width: 40px; }
    .selectop svg { display: block; }
    .seltxt { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  }
  @media (min-width: 641px) { .plantfilters:not([open]) .ftxt { position: static; width: auto; height: auto; clip-path: none; } }
  @media (min-width: 900px) {
    /* A desktop's rows in columns: thumbnail, plant, space (with its parent), watered, Water. */
    .rows .accrow, .rowhead { grid-template-columns: 52px minmax(0, 1.5fr) minmax(0, 1fr) minmax(0, 0.8fr); }
    .rows .col { display: block; min-width: 0; text-align: left; font-family: var(--ui); font-size: var(--fs-sm); color: var(--ink2); overflow-wrap: anywhere; }
    .rows:not(.byno) .accrow, .rowhead:not(.byno) { grid-template-columns: 52px minmax(0, 1.5fr) minmax(0, 1fr) minmax(0, 0.8fr) minmax(0, 7rem); }
    .rows:not(.byno) .accline { grid-template-columns: minmax(0, 1fr) auto; gap: 12px; }
    .rows:not(.byno) .wbtn { min-width: 3.75rem; }
    .rows:not(.byno) .accno.end { position: static; max-width: none; }
    .rows:not(.byno) .wbtn { margin-top: 0; }
    .hno { text-align: right; }
    .rows .cw.due { color: var(--warm-ink); font-weight: 600; }
    .rows .me .mesp, .rows .me .mew, .rows .me .wdue { display: none; }
    .rowhead { display: grid; gap: 12px; margin-right: calc(var(--tap) + 4px); padding: 0 0 6px; font-size: var(--fs-xs); /* the first row's rule under it */ letter-spacing: 0.08em; text-transform: uppercase; color: var(--ink3); }
    .rowhead:not(.byno) { margin-right: calc(3.75rem + 12px); } /* Water's own width, so Number stands over the numbers */
  }
  .sidenav { display: none; }
  /* Below the left column's width the two columns are no boxes at all, so the page lays out as before them: as a box the
     list's column moved whole when the head's count line arrived with the list (r85u 0.025, where the tabs' 44 px
     moving alone are 0.003). */
  .mpside, .mpmain { display: contents; }
  @media (min-width: 1100px) {
    .mp.side > .mpside, .mp.side > .mpmain { display: block; min-width: 0; }
    /* Round 274: the left column, 240 px, beside the list; the chips and the space select give way to its lists. */
    .mp.side { display: grid; grid-template-columns: 240px minmax(0, 1fr); gap: 0 40px; align-items: start; }
    .mp.side .sidenav { display: block; }
    .mp.side .plantstools :global(.showrow), .mp.side #plants-space { display: none; }
    /* Round 318 (the layout-shift audit's second pass): until the collection opens, the two columns are drawn from the first
       paint where the device's hint says it holds two plants or more (app.html, html[data-plants2], written by the layout
       beside its other hints), so the head's "Add a plant" and menu are drawn in the left column they stay in, not across
       the row and then moved 919 px left and 48 px down. A wrong hint ends in the right layout once the collection opens:
       one way the move is today's, reversed; the other, today's. No hint draws as before. */
    :global(html[data-plants2]) .mp.held { display: grid; grid-template-columns: 240px minmax(0, 1fr); gap: 0 40px; align-items: start; }
    :global(html[data-plants2]) .mp.held > .mpside, :global(html[data-plants2]) .mp.held > .mpmain { display: block; min-width: 0; }
    .sidenav .k { margin: 18px 0 6px; }
    .sidenav ul { list-style: none; margin: 0; padding: 0; }
    .sidenav button, .sidenav a { display: flex; justify-content: space-between; align-items: center; width: 100%; min-height: 36px; padding: 4px 8px; border: 0; border-radius: var(--r-sm); background: none; color: var(--ink2); font: inherit; font-size: var(--fs-md); text-align: start; text-decoration: none; cursor: pointer; }
    .sidenav button:hover, .sidenav a:hover { background: var(--sunk); color: var(--ink); }
    .sidenav button[aria-pressed='true'] { background: var(--accent-soft); color: var(--ink); font-weight: 600; }
    .sidenav .n { font-size: var(--fs-sm); color: var(--ink3); font-variant-numeric: tabular-nums; }
  }
</style>
