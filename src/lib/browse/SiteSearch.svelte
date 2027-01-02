<script lang="ts">
  import { SEARCH_PLACEHOLDER } from '$lib/ui/site-words';
  /**
   * The search box at the top of every page (round eighty-seven, C3), for the layout's header. As you type it suggests,
   * in two groups: Browse, the views a query names (a genus with a place, a genus, a family, a country, a TDWG region;
   * /api/suggest), and Species, the catalogue's own search unchanged (/api/search: older names, GBIF's names, common
   * names, typing errors, each row saying why it matched). A full species name typed wins Enter; otherwise Enter opens
   * the row picked, the first by default. The empty box shows the views pinned in the collection (round eighty-seven,
   * C6; each opens its view with what changed since it was last seen) and the plants looked at (round 452) and the searches chosen here before, kept in
   * this browser only ($lib/browse/recent).
   *
   * The combobox pattern of ARIA 1.2: the input owns a listbox; arrows move through its options, Enter opens one,
   * Escape closes the list and then empties the box, Tab leaves. "/" anywhere outside a field puts the cursor here: the
   * layout's one handler of the key does it (`slashKey`), for this box and the front page's own alike, so the key is
   * handled once. The key's hint is hidden where there is no keyboard to press it (hover: none). Without scripts it is a
   * form that opens the results page, /search, for the words (round 184; it opened the front page, which drew none). The box is the look's `.site-search-box` (theme.css),
   * styled there once; only what is this component's own (the list, Cancel, the hint hidden while typing) is here. A text field with the combobox's role, not a search field: a page's
   * own search box is the first `input[type=search]` the browser suites find on it (the front page's, the 404's).
   */
  import { onMount, untrack } from 'svelte';
  import { goto } from '$app/navigation';
  import { searchCatalogue, suggestRows, plantNumberShaped, type SearchFound } from '$lib/ui/index.svelte';
  import { collection } from '$lib/db/open';
  import { olderNameOf, homonymOf, mergedOf, foundBy, olderGenusNote, olderGenusOf, olderGenusRow, searchedSentence, narrowSentence, limitSentence } from '$lib/ui/ref/searched';
  import { recentSearches, rememberSearch, forgetSearches, pinnedViews, lookedAt, forgetLooked, type Looked, type Recent } from './recent';
  import { openPin } from './pinned.svelte';
  import type { Suggestion } from './suggest';
  import { rowFigures, nativeTo } from './row-words';
  import { holdsFigure, FIGURE_SOURCES } from './rain-words';
  import { placeSentence, noPlaceWords, unreadWords } from './place-sentence';
  import { knownName, botanicalUnder } from '$lib/ui/plant-label';
  import { NEAREST, NONE_NEAR } from './nearest-words';
  import { PAGE_IN_DEMO } from '$lib/db/demo';
  import { everydayName, namesTheHit } from '$core/search';
  import { everydayHeading, everydayLeads, everydayWords, levelNote, everydayCount, everydayCountOf, onlyThatGenus, placeTyped, genusFirst, picturedFirst, speciesFirst, searchedWords, GENUS_OF_NAME } from './everyday';
  import { units } from '$lib/ui/units.svelte';
  import { accNo, type Accession } from '$lib/db/types';
  import { plantHref } from '$lib/db/links';

  /**
   * `size`: "bar" in the header; "large" for the home page's own box (round 104; the second hand-off's round 9: one search,
   * the header's, everywhere), the same engine and rows, its panel in the page's flow under the box.
   */
  let { placeholder = SEARCH_PLACEHOLDER, id = 'site-search', size = 'bar', label = 'Search the reference', value = '', settle }: { placeholder?: string; id?: string; size?: 'bar' | 'large'; label?: string; /** The words already searched (the results page's box). */ value?: string; /** Awaited before the box moves the app on: the phone's search panel closes, and its step in the history is taken back (round 457). */ settle?: () => Promise<void> } = $props();
  /** The results page for the words (round 184, 68.4 and 68.31): its own address, never the front page's `/?q=`. */
  const resultsHref = (t: string) => `/search?q=${encodeURIComponent(t)}`;

  type Group = 'mine' | 'pinned' | 'looked' | 'recent' | 'everyday' | 'browse' | 'species' | 'all' | 'clear' | 'unlook';
  type Option = { id: string; group: Group; label: string; /** The whole label is a scientific name, or this part of it is. */ sci?: boolean | string; /** The everyday name typed, as the page shows it: set heavier, before `sub`. */ name?: string; sub?: string; href: string; exact?: boolean; /** A species whose names do not say why it answers. */ unsaid?: boolean; /** A pin's browse query. */ view?: string };

  // svelte-ignore state_referenced_locally
  let q = $state(value);
  /**
   * The words the rows shown were answered for, and whether Enter is waiting for the answer (round 184, the review
   * hand-off's 68.10): Enter pressed before the answer came opened a row of the earlier words' answer, or the results page
   * one press from the plant; it now waits for the answer to the words in the box, and the box says "Searching".
   */
  let answeredFor = $state<string | null>(null);
  let enterPending = false;
  let open = $state(false);
  let focused = $state(false);
  let active = $state(-1);
  let browse = $state<Suggestion[]>([]);
  let species = $state<SearchFound | null>(null);
  /** What the panel says when no name of the reference matches at all (the third hand-off's 15a): one line, not silence. */
  const NONE = (t: string) => `No name in the reference matches “${t}”. Botanical names and English names are searched. ${NONE_NEAR}`;
  let note = $state<string | null>(null);
  let busy = $state(false);
  let recent = $state<Recent[]>([]);
  /** The plants looked at lately, but the one on this page (round 452). */
  let looked = $state<Looked[]>([]);
  let pinned = $state<Recent[]>([]);
  let input: HTMLInputElement | undefined = $state();
  let asked = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** The words typed while the collection was still opening, asked once it has (or once it cannot open). */
  let waiting = $state<string | null>(null);
  /**
   * What stays on this device (round eighty-seven, the integration; /about/privacy): text shaped like one of the
   * collection's plant numbers is never sent, as the front page's search never sends it (`plantNumberShaped`, by the
   * collection's own scheme), and nothing is sent before the collection has opened, while that scheme is not known. The
   * box says so, and its last row still opens the front page's search for the words, on purpose.
   */
  const KEPT_HERE = 'Not searched: it is shaped like one of your plant numbers, which stay on this device.';
  $effect(() => { if (waiting !== null && (collection.ready || collection.failed)) { const t = waiting; waiting = null; ask(t); } });
  // The pinned views, read again when the collection opens with the box already open (round eighty-seven, the owner's
  // third predeploy: in Safari's engine a press on the box as the page came read them before the collection had opened,
  // found none, and the list stayed without them; r87b 2). Read once more, at that moment only, so the list does not
  // change under the reader after.
  let pinsRead = false;
  $effect(() => { if (focused && collection.ready && !pinsRead) { pinsRead = true; pinned = pinnedViews(); } });

  const listId = $derived(`${id}-list`);
  const fold = (s: string) => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/×/g, ' ').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

  /**
   * The words typed are an older name of two of the species listed or more, and no species' own (round 396; the outside
   * review's B 14: Enter on "Dendrobium aggregatum" opened Maxillaria aggregata, the first of its two). The panel says
   * so, and Enter opens the list, where the reader picks: the reference does not guess which was meant (rule 3).
   */
  const shared = $derived.by(() => {
    const t = answeredFor === null || !Array.isArray(species) ? '' : fold(answeredFor);
    if (!t || !Array.isArray(species) || species.some((h) => fold(h.name) === t)) return false;
    return species.filter((h) => !mergedOf(answeredFor!, h) && fold(olderNameOf(answeredFor!, h) ?? '') === t).length > 1;
  });

  /** A species row's words: why it matched (an older name, GBIF's name, a merged page, another author's name), its English name, its family. */
  function speciesOption(h: SearchFound[number], i: number, typed: string): Option {
    const merged = mergedOf(typed, h);
    const older = merged ? null : olderNameOf(typed, h);
    const homonym = older || merged ? null : homonymOf(typed, h);
    const was = older ?? homonym?.name;
    const why = foundBy(typed, h);
    const t = fold(typed);
    const exact = !!t && !shared && (fold(h.name) === t || (!!older && fold(older) === t) || (!!merged && fold(merged) === t));
    // Figures, never "climate known" (round 104): the record low, the rain a year and the season in words, or, with no
    // habitat climate, the first native region and the photographs (`rowFigures`); the family where an older index gives
    // neither, so no row stands bare.
    // The English name shown is the one the words matched, else the page's own (round 355): "golden pothos" listed
    // Epipremnum aureum as "Devil's ivy", with nothing to say why.
    const matched = why ? null : everydayName(everydayAs ?? answeredFor ?? typed, h);
    const figures = (shared && older && nativeTo(h)) || rowFigures(h, units.current) || h.family;
    const unsaid = !exact && !why && !namesTheHit(answeredFor ?? typed, h);
    if (leads.has(h.slug)) {
      const name = matched ?? h.common;
      return { id: `${id}-s${i}`, group: 'everyday', label: h.name, sci: true, ...(name ? { name } : {}), sub: (leads.size > 1 && nativeTo(h)) || everydayCount(h.grown) || figures, href: `/species/${h.slug}`, exact, unsaid };
    }
    return { id: `${id}-s${i}`, group: 'species', label: h.name, sci: true, sub: [why, !why && !matched && searchedWords(typed, h), matched ?? h.common, everydayCountOf(everyday, everydayAs ?? answeredFor ?? typed, h) || figures].filter(Boolean).join(' · '), href: `/species/${h.slug}${was ? `?was=${encodeURIComponent(was)}` : ''}`, exact, unsaid };
  }

  /** The heading over the first species where an everyday name typed whole put it there (round 355), else null. */
  const everyday = $derived(species && answeredFor !== null ? everydayHeading(answeredFor, species, species) : null);
  /** Round 412: the name it was read as, and the species under the heading: one, or all that hold the name equally. */
  const everydayAs = $derived(species && answeredFor !== null ? everydayWords(answeredFor, species, species) : null);
  const leads = $derived(new Set(species && answeredFor !== null ? everydayLeads(answeredFor, species, species.slice(0, 6)).map((h) => h.slug) : []));

  /**
   * Your plants (round 104; the second hand-off's round 9): matched here, in the browser, from the open collection, as the
   * lens is; nothing of it is sent. By the plant's number, field number, name as received, cultivar or species, grouped by
   * species: how many plants, their numbers, their spaces. Only plants growing; none before the collection has opened.
   */
  const mine = $derived.by((): Option[] => {
    const needle = q.trim().toLowerCase();
    if (needle.length < 2 || !collection.ready) return [];
    const by = new Map<string, Accession[]>();
    for (const a of collection.accessions) {
      if (a.status !== 'growing') continue;
      const hit = [accNo(a), a.fieldNumber, a.nameAsReceived, a.knownAs, a.cultivar, a.taxonName].some((x) => (x ?? '').toLowerCase().includes(needle));
      if (!hit) continue;
      const k = a.taxonName.trim() || accNo(a);
      (by.get(k) ?? by.set(k, []).get(k)!).push(a);
    }
    return [...by.entries()].slice(0, 4).map(([name, as], i) => {
      const nos = as.slice(0, 3).map(accNo).join(', ') + (as.length > 3 ? ` and ${as.length - 3} more` : '');
      const places = [...new Set(as.map((a) => (a.locationId ? collection.locationName(a.locationId) : '')).filter(Boolean))];
      const sub = [`${as.length} plant${as.length === 1 ? '' : 's'}`, nos, places.slice(0, 2).join(', ') + (places.length > 2 ? ` and ${places.length - 2} more` : '')].filter(Boolean).join(' · ');
      return { id: `${id}-m${i}`, group: 'mine' as const, label: name, sci: true, ...(as.every((a) => a.knownAs && a.knownAs === as[0].knownAs) && botanicalUnder(as[0]) ? { name: knownName(as[0])! } : {}), sub, href: as.length === 1 ? plantHref(as[0]) : `/plants?q=${encodeURIComponent(name)}` };
    });
  });

  /** The rows are a sentence's places (round 366), or the sentence's place is none the reference knows. */
  const placed = $derived(browse.some((x) => x.place));
  const noPlace = $derived.by(() => { const s = answeredFor === null || browse.length ? null : placeSentence(answeredFor); return !!s?.strong && Array.isArray(species) && !species.length; });
  const options = $derived.by((): Option[] => {
    const typed = q.trim();
    if (!typed) {
      const out: Option[] = [
        ...pinned.map((r, i) => ({ id: `${id}-p${i}`, group: 'pinned' as const, label: r.label, sub: r.sub, href: r.href, view: r.view })),
        ...looked.map((l, i) => ({ id: `${id}-l${i}`, group: 'looked' as const, label: l.name, sci: true, sub: l.common, href: `/species/${l.slug}` })),
        ...(looked.length ? [{ id: `${id}-unlook`, group: 'unlook' as const, label: 'Clear plants looked at', href: '' }] : []),
        ...recent.map((r, i) => ({ id: `${id}-r${i}`, group: 'recent' as const, label: r.label, sub: r.q !== r.label ? `searched “${r.q}”` : undefined, href: r.href }))
      ];
      if (recent.length) out.push({ id: `${id}-clear`, group: 'clear', label: 'Clear recent searches', href: '' });
      return out;
    }
    const b: Option[] = browse.map((s, i) => ({ id: `${id}-b${i}`, group: 'browse' as const, label: s.label, ...(s.sci ? { sci: s.sci } : {}), sub: s.sub, href: s.href }));
    // The genus that is held (the third hand-off's 15a): a query nothing answered whose first word is a genus here gets
    // the genus's row first, where the panel had none ("monstera albo").
    const held = Array.isArray(species) && !species.length ? species.held : undefined;
    if (held && !browse.some((x) => x.href === `/genus/${held.slug}`)) b.unshift({ id: `${id}-bh`, group: 'browse', label: held.genus, sci: true, sub: `genus${held.family ? ` · ${held.family}` : ''} · ${held.n.toLocaleString('en-GB')} species`, href: `/genus/${held.slug}` });
    const sp: Option[] = Array.isArray(species) ? species.slice(0, 6).map((h, i) => speciesOption(h, i, typed)) : [];
    // Text kept on this device (a plant number) opens your plants; anything else the results page (round 184).
    const kept = note === KEPT_HERE;
    // Round 428 (Design's reply 32): the page behind the last row shows each plant's photograph with its credit, and the row says so where one here has any.
    const pics = Array.isArray(species) && species.some((h) => (h.photos ?? 0) > 0);
    // An everyday name's species before the browse rows (round 355: Enter on "pothos" opened the genus Pothos), but never
    // before a place spelt as typed.
    const lead = sp.filter((o) => o.group === 'everyday');
    sp.splice(0, sp.length, ...(placeTyped(answeredFor ?? typed, browse) || (lead.length === 1 && Array.isArray(species) && genusFirst(browse, species)) ? lead.splice(0) : []), ...sp.filter((o) => o.group !== 'everyday'));
    // Nothing at all (round 366, Design's stage 6): two ways on, after the results page's row, which Enter still opens. The
    // example collection is not the visitor's own, so nothing is added to it from here.
    const gone = answeredFor !== null && Array.isArray(species) && !browse.length ? olderGenusRow(answeredFor, species.slice(0, 6)) : null;
    const none: Option[] = note !== null && note === NONE(typed) ? [
      ...(PAGE_IN_DEMO ? [] : [{ id: `${id}-add`, group: 'all' as const, label: `Add “${typed}” to my plants anyway`, sub: 'its record works without a species page', href: `/plants/new?species=${encodeURIComponent(typed)}` }]),
      { id: `${id}-regions`, group: 'all' as const, label: 'Browse plants by place', href: '/region' }
    ] : [];
    if (placed || noPlace) return [...mine, ...b, { id: `${id}-all`, group: 'all', label: placed ? 'Every place this names, on a page' : `Search for “${typed}”`, href: resultsHref(typed) }, ...(noPlace ? [{ id: `${id}-regions`, group: 'all' as const, label: 'Browse plants by place', href: '/region' }] : [])];
    const ahead = !lead.length && Array.isArray(species) && speciesFirst(answeredFor ?? typed, browse, species) ? sp.splice(0) : [];
    if (gone) none.unshift({ id: `${id}-now`, group: 'all' as const, ...gone });
    return [...mine, ...lead, ...ahead, ...b, ...sp, { id: `${id}-all`, group: 'all', label: kept ? `Your plants matching “${typed}”` : (none.length && !gone) || (!sp.length && browse[0]?.href.startsWith('/region?where=')) ? `Search for “${typed}”` : `Every species matching “${typed}”${pics ? ', with photographs' : ''}`, href: kept ? `/plants?q=${encodeURIComponent(typed)}` : resultsHref(typed) }, ...none];
  });
  /** A genus every plant found has only an older name in (round 442): Enter opens the list, as no one of them was asked for. */
  const oldGenus = $derived(answeredFor !== null && !browse.length && Array.isArray(species) && !!olderGenusOf(answeredFor, species.slice(0, 6)));
  /** The first row the arrows reach: a full species name typed, else the first row. */
  const firstPick = $derived.by(() => { const e = options.findIndex((o) => o.exact); return e >= 0 ? e : options.length ? 0 : -1; });
  /**
   * The row Enter opens with nothing picked: that row, or the whole list where that row is a species whose names do not say
   * why it answers (`namesTheHit`; round 355, Design's amendment of 22 December 2026).
   */
  const enterPick = $derived(options[firstPick]?.unsaid || ((shared || oldGenus || (leads.size > 1 && options[firstPick]?.group === 'everyday')) && options[firstPick]?.group !== 'mine') ? options.findIndex((o) => o.group === 'all') : firstPick);
  const shown = $derived(open && options.length > 0);
  /**
   * The rows are the last words' while the next answer comes, and Enter waits for that answer, so no row is marked for it
   * meanwhile (round 426). The mark keeps its room, and nothing moves. A row picked with the arrows is opened as it stands.
   */
  const waits = $derived(!!q.trim() && active < 0 && answeredFor !== q);
  const activeId = $derived(shown && active >= 0 && options[active] ? options[active].id : undefined);

  function ask(text: string) {
    const n = ++asked;
    clearTimeout(timer);
    if (!text.trim()) { browse = []; species = null; note = null; busy = false; waiting = null; answeredFor = text; enterPending = false; return; }
    if (!collection.ready && !collection.failed) { waiting = text; busy = true; return; }
    waiting = null;
    // A line that said the last words matched nothing goes with them, not when the next answer comes (round 396; B 17).
    if (note && answeredFor !== text && !(Array.isArray(species) && species.length)) note = null;
    if (plantNumberShaped(text, collection.ready ? collection.scheme : null)) { browse = []; species = null; note = KEPT_HERE; busy = false; answeredFor = text; if (enterPending) { enterPending = false; enterNow(); } return; }
    busy = true;
    timer = setTimeout(async () => {
      const [b, s] = await Promise.all([
        suggestRows<Suggestion>(text),
        searchCatalogue(text, 6)
      ]);
      if (press) await press; // no row moves under a press
      if (n !== asked) return; // a later query is on its way
      browse = b;
      species = Array.isArray(s) ? picturedFirst(b, s) : null;
      const said = placeSentence(text);
      note = said && b.some((x) => x.place) ? unreadWords(said) || null : said?.strong && Array.isArray(s) && !s.length && !b.length ? noPlaceWords(said) : s === null ? 'The reference could not be reached, so no species are listed.' : Array.isArray(s) && !s.length && !b.length && !s.held && !s.narrow ? NONE(text) : !Array.isArray(s) ? limitSentence(s.limited) : s.narrow ? narrowSentence(text) : searchedSentence(text, s, s);
      busy = false;
      active = -1;
      answeredFor = text;
      if (shared) note = `“${text.trim()}” is an older name of more than one species here. Choose the one you mean.`;
      else if (leads.size > 1 && everydayAs) note = levelNote(everydayAs);
      else if (!note && Array.isArray(s)) note = olderGenusNote(text, s.slice(0, 6)); // round 439
      if (enterPending && text === q) { enterPending = false; enterNow(); }
    }, 120);
  }

  /**
   * While a row is pressed the answer waits for the release (round 428): an answer that came between the two moved the rows, the
   * press ended on another one, and a browser sends no click then, so the press opened nothing (r184b 1 in Firefox, 27 December 2026).
   */
  let press: Promise<void> | null = null;
  function onpress() {
    press = new Promise((done) => {
      const end = () => { removeEventListener('pointerup', end); removeEventListener('pointercancel', end); setTimeout(() => { press = null; done(); }); };
      addEventListener('pointerup', end); addEventListener('pointercancel', end);
    });
  }

  async function choose(o: Option | undefined) {
    if (!o) return;
    if (o.group === 'clear' || o.group === 'unlook') { if (o.group === 'clear') { forgetSearches(); recent = []; } else { forgetLooked(); looked = []; } active = -1; input?.focus(); return; }
    const typed = q.trim();
    if (typed || o.group === 'recent') rememberSearch({ q: typed || o.label, label: o.label, href: o.href });
    open = false;
    // A page's own box keeps its words for the way back (`words`); the bar's, which every page has, is emptied.
    if (size === 'large') sent = typed; else { q = ''; browse = []; species = null; note = null; }
    input?.blur();
    await settle?.();
    if (o.group === 'pinned' && o.view !== undefined) openPin(o.href, o.view); // the view opens with its changes (C9)
    else goto(o.href);
  }
  function onkeydown(e: KeyboardEvent) {
    const n = options.length;
    if (e.key === 'ArrowDown') { e.preventDefault(); if (!open) { open = true; active = firstPick; return; } if (n) active = active < 0 ? firstPick : (active + 1) % n; }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (!open) { open = true; } if (n) active = active <= 0 ? n - 1 : active - 1; }
    else if (e.key === 'Home' && shown && active >= 0) { e.preventDefault(); active = 0; }
    else if (e.key === 'End' && shown && active >= 0) { e.preventDefault(); active = n - 1; }
    else if (e.key === 'Enter') {
      e.preventDefault();
      // A row picked with the arrows is opened at once; otherwise the answer to the words in the box is waited for.
      if (q.trim() && active < 0 && (busy || waiting !== null || answeredFor !== q)) { enterPending = true; if (answeredFor !== q && !busy && waiting === null) ask(q); return; }
      enterNow();
    } else if (e.key === 'Escape') {
      if (shown) { e.preventDefault(); open = false; active = -1; }
      else if (q) { e.preventDefault(); q = ''; ask(''); }
    } else if (e.key === 'Tab') { open = false; }
  }
  function enterNow() {
    if (open && options.length) choose(options[active >= 0 ? active : enterPick]);
    else if (q.trim()) choose({ id: '', group: 'all', label: q.trim(), href: resultsHref(q.trim()) });
  }
  /** The results page for the words in the box, as its own button opens it; true where there were words (round 457: the phone's Search button went there by itself, kept no recent search, and sent a plant's number). */
  export function go(): boolean {
    const t = q.trim();
    if (!t) return false;
    void choose({ id: '', group: 'all', label: t, href: plantNumberShaped(t, collection.ready ? collection.scheme : null) ? `/plants?q=${encodeURIComponent(t)}` : resultsHref(t) });
    return true;
  }
  /** The words put in the box from outside (the front page's "Try" line; round 104), and its panel opened for them. */
  export function fill(text: string) { q = text; input?.focus(); open = true; active = -1; ask(text); }
  /** The words in the box, kept with the page's history entry, and put back on the way back to it without opening the panel (round 396; the outside review's A 15 and B 17). */
  export function words(): string { return q; }
  export function restore(text: string) { if (text && !q) { q = text; kept = true; } }
  let kept = false;
  /**
   * The address's words, when they change under a box that stays (round 457; an outside review: Back from a second search
   * left the second's words over the first's results). Only words typed on while the search sent is on its way are kept.
   */
  // svelte-ignore state_referenced_locally
  let given = value, sent: string | null = null;
  $effect(() => {
    const now = value;
    untrack(() => {
      if (now === given) return;
      const typedOn = now === sent && q !== now;
      given = now; sent = null;
      if (typedOn || q === now) return;
      asked++; clearTimeout(timer);
      q = now; browse = []; species = null; note = null; busy = false; waiting = null; answeredFor = null; enterPending = false; active = -1;
      if (document.activeElement === input) ask(now); else { open = false; kept = true; } // asked when the reader comes back to the box
    });
  });
  /**
   * Words typed before the scripts were ready (round 437; the reviewer's reply 138): Svelte takes them into `q` as the box comes alive,
   * but no `input` was heard for them, so nothing was asked until the next key. They are searched now; where the reader has left the
   * box, when they come back to it.
   */
  onMount(() => { if (!q.trim() || q === value) return; if (document.activeElement === input) { onfocus(); oninput(); } else kept = true; });
  function oninput() { open = true; active = -1; enterPending = false; ask(q); }
  function onfocus() { focused = true; if (kept) { kept = false; ask(q); } readKept(); pinned = pinnedViews(); pinsRead = collection.ready; open = true; }
  /** What this device keeps, for the empty box: a plant looked at is not listed again as a search. */
  function readKept() { const all = lookedAt(); looked = all.filter((l) => `/species/${l.slug}` !== location.pathname); recent = recentSearches().filter((r) => !all.some((l) => `/species/${l.slug}` === r.href)); }
  function onblur() { focused = false; setTimeout(() => { if (!focused) open = false; }, 120); }

  const groupLabel = $derived<Record<Group, string>>({ mine: 'Your plants', pinned: 'Pinned', looked: 'Plants looked at', recent: 'Recent searches', everyday: everyday ?? '', browse: everyday && onlyThatGenus(everydayAs ?? '', browse) ? GENUS_OF_NAME : placed ? 'Places' : browse[0]?.near ? NEAREST : 'Browse', species: 'Species', all: '', clear: '', unlook: '' });
  const groups = $derived.by(() => {
    const out: Array<{ g: Group; items: Array<{ o: Option; i: number }> }> = [];
    options.forEach((o, i) => { const last = out[out.length - 1]; const g = o.group === 'clear' ? 'recent' : o.group === 'unlook' ? 'looked' : o.group; if (last && last.g === g) last.items.push({ o, i }); else out.push({ g, items: [{ o, i }] }); });
    return out;
  });
  /**
   * What the live region says: how many rows, and the note's reason (round eighty-seven, M4): "0 suggestions" was all a
   * screen reader heard for a plant number kept on this device, or a reference not reached.
   */
  const status = $derived.by(() => {
    if (!q.trim()) return '';
    if (busy) return 'Searching';
    const n = mine.length + browse.length + (Array.isArray(species) ? Math.min(6, species.length) : 0);
    return n ? `${n} suggestion${n === 1 ? '' : 's'}${note ? `. ${note}` : ''}` : (note ?? 'No suggestions');
  });
</script>

<form class="sitesearch" class:focused class:large={size === 'large'} role="search" action="/search" method="get" onsubmit={(e) => e.preventDefault()}>
  <label class="box site-search-box">
    <span class="sr">{label}</span>
    <input
      bind:this={input}
      bind:value={q}
      {id}
      name="q"
      type="text"
      inputmode="search"
      autocomplete="off"
      spellcheck="false"
      enterkeyhint="search"
      {placeholder}
      role="combobox"
      aria-autocomplete="list"
      aria-expanded={shown}
      aria-controls={listId}
      aria-activedescendant={activeId}
      aria-describedby={note ? `${id}-hint ${id}-note` : `${id}-hint`}
      {onkeydown}
      {oninput}
      {onfocus}
      {onblur}
    />
    <kbd class="hint" aria-hidden="true">/</kbd>
  </label>
  <span class="sr" id="{id}-hint">Press slash to come here from anywhere on the page.</span>
  {#if focused}<button class="cancel" type="button" onmousedown={(e) => e.preventDefault()} onclick={() => { q = ''; ask(''); open = false; input?.blur(); }}>Cancel</button>{/if}
  <!-- The panel holds the listbox and, outside it, its foot: a listbox holds options and groups of them alone (round
       eighty-seven, the review of stage 1, M4). The note shown among the rows is the eyes' copy; a screen reader is given
       it by the status and the box's description, which are outside the listbox. -->
  <div class="list" hidden={!shown}>
  <div id={listId} role="listbox" aria-label="Suggestions">
    {#each groups as grp (grp.g + grp.items[0].o.id)}
      <div class="grp" role="group" aria-labelledby={groupLabel[grp.g] ? `${id}-g-${grp.g}` : undefined} aria-label={groupLabel[grp.g] ? undefined : 'More'}>
        {#if groupLabel[grp.g]}<div class="gh" id="{id}-g-{grp.g}" role="presentation">{groupLabel[grp.g]}</div>{/if}
        <!-- The note on the species rows, or, with none (not reached, or kept on this device), above the last row. -->
        {#if note && (grp.g === (leads.size > 1 ? 'everyday' : 'species') || (grp.g === 'all' && !groups.some((x) => x.g === 'species')))}<p class="note" aria-hidden="true">{note}</p>{/if}
        {#each grp.items as { o, i } (o.id)}
          <a class="opt {o.group}" id={o.id} role="option" aria-selected={i === active} href={o.href || undefined} tabindex="-1"
            onpointerdown={onpress} onmousedown={(e) => e.preventDefault()} onmousemove={() => (active = i)}
            onclick={(e) => { e.preventDefault(); choose(o); }}>
            <span class="lab">{#if o.sci === true}<i>{o.label}</i>{:else if typeof o.sci === 'string' && o.label.includes(o.sci)}{o.label.slice(0, o.label.indexOf(o.sci))}<i>{o.sci}</i>{o.label.slice(o.label.indexOf(o.sci) + o.sci.length)}{:else}{o.label}{/if}</span>
            {#if o.name || o.sub}<span class="sub">{#if o.name}<b>{o.name}</b>{o.sub ? ' · ' : ''}{/if}{o.sub ?? ''}</span>{/if}
            {#if i === (active >= 0 ? active : enterPick) && o.group !== 'clear' && o.group !== 'unlook'}<span class="enter" class:waits aria-hidden="true">Enter</span>{/if}
          </a>
        {/each}
      </div>
    {/each}
  </div>
    {#if q.trim()}<p class="foot">{#if options.some((o) => holdsFigure(o.sub))}<span class="srcs">{FIGURE_SOURCES}</span><span class="keys">{' · '}</span>{/if}<span class="keys">↑ ↓ to move · Enter opens the row marked; a full species name typed comes first · botanical names and English names are searched · names from Kew's checklist</span></p>{/if}
  </div>
  <span class="sr" id="{id}-note">{note ?? ''}</span>
  <span class="sr" role="status" aria-live="polite">{status}</span>
</form>

<style>
  .sitesearch { position: relative; flex: 1; max-width: 480px; min-width: 0; display: flex; align-items: center; gap: 8px; }
  /* The box, its field and the "/" hint are the look's (.site-search-box and kbd, theme.css): only the box's share of the row is here. */
  .box { flex: 1; }
  .focused .hint { visibility: hidden; }
  .cancel { display: none; }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
  .list { position: absolute; top: calc(100% + 4px); left: 0; right: 0; z-index: 80; background: var(--bg); border: 1px solid var(--edge, var(--field-edge)); border-radius: 4px; padding: 4px 0; max-height: min(70vh, 560px); overflow-y: auto; min-width: min(480px, 92vw); }
  .list[hidden] { display: none; }
  .grp + .grp { border-top: 1px solid var(--rule); margin-top: 4px; padding-top: 4px; }
  .gh { padding: 4px 12px 2px; font-size: var(--fs-sm); font-weight: 600; color: var(--mut, var(--ink3)); }
  .note { margin: 2px 12px 4px; font-size: var(--fs-head); color: var(--ink2); }
  .opt { display: grid; grid-template-columns: minmax(0, 1fr) auto; column-gap: 10px; padding: 6px 12px; color: var(--ink); text-decoration: none; cursor: pointer; }
  .opt[aria-selected='true'] { background: var(--rule2, var(--rule)); }
  .lab { min-width: 0; overflow-wrap: anywhere; }
  .lab i { font-family: var(--serif); }
  .sub { grid-column: 1; font-size: var(--fs-head); color: var(--mut, var(--ink3)); overflow-wrap: anywhere; }
  .enter { grid-column: 2; grid-row: 1; font-size: var(--fs-xs); color: var(--mut, var(--ink3)); border: 1px solid var(--kbd, var(--rule2)); border-radius: 3px; padding: 0 4px; align-self: center; }
  .enter.waits { visibility: hidden; }
  .opt.all .lab, .opt.clear .lab, .opt.unlook .lab { color: var(--link, var(--accent)); }
  .foot { margin: 6px 12px 2px; font-size: var(--fs-sm); color: var(--mut, var(--ink3)); }
  /* The home page's large box (round 104): the box the page sets; its panel under it in every width, never over the bar. */
  .large { max-width: none; }
  /* Round 260 (the UX hand-off's 94.5): the one placeholder whole at every width. A large box (the front page's, /search's)
     is its column's full width on a phone already, so its placeholder's face follows the screen, never over the box's own,
     whole with 8 px to spare at 320 px; what is typed keeps the box's size, at or over the 16 px under which iOS zooms. */
  .large input::placeholder { font-size: min(1em, max(0.6875rem, 3.5vw)); }
  .large .list { min-width: 0; }
  @media (max-width: 899px) {
    .keys { display: none; }
    .foot:not(:has(.srcs)) { display: none; }
    .sitesearch.focused .cancel { display: inline-flex; align-items: center; min-height: 44px; padding: 0 6px; border: 0; background: none; color: var(--link, var(--accent)); font: inherit; }
    .box { height: 40px; }
    .sitesearch:not(.large) .list { position: fixed; top: var(--bar-h, 56px); left: 0; right: 0; bottom: 0; max-height: none; border: 0; border-top: 1px solid var(--rule); border-radius: 0; min-width: 0; }
    .opt { min-height: 44px; align-content: center; padding: 8px 16px; }
  }
  /* Round 245 (the second review's WebKit and Firefox pass, 2): a key to press is said only where there is one to press; a
     phone's screen keyboard says Go or Search, not Enter, and the badge took a line's width from the name. */
  @media (hover: none) and (pointer: coarse) { .enter { display: none; } }
</style>
