<script lang="ts">
  import { keepFieldsClearOf } from '$lib/ui/clear-of-bar';
  import { goto, beforeNavigate, afterNavigate, replaceState, preloadCode } from '$app/navigation';
  import { toast } from '$lib/ui/toast.svelte';
  import PageHead from '$lib/ui/PageHead.svelte';
  import { localDate } from '$core/dates';
  import { accNo } from '$lib/db/types';
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import { collection, sync } from '$lib/db/open';
  import { keepWords } from '$lib/ui/keep-words';
  import { OWN_KEYS, OWN_VALUE_MAX } from '$core/own-fields';
  import { today as day } from '$lib/ui/day.svelte';
  import SpeciesPicker from '$lib/ui/SpeciesPicker.svelte';
  import { settlePlaces } from '$lib/ui/places-pending';
  import LocationPicker from '$lib/ui/LocationPicker.svelte';
  import { parseName, slugify, type NameKind, speciesSlug, speciesOf, speciesName } from '$core/names';
  import { numberOrNull } from '$core/units';
  import { plantNumberProblem, PLANT_NUMBER_MAX } from '$core/accession';
  import { sheetForName } from '$lib/ui/index.svelte';
  import type { OlderKind } from '$lib/ui/ref/older-kind';
  import { olderKindLooker } from '$lib/ui/ref/older-kind-look';
  import type { Accession, Provenance } from '$lib/db/types';
  import { MOTHER_HOW, MOTHER_HOW_LABEL, kindOf, type MotherHow } from '$lib/db/types';
  import PlantChoice from '$lib/ui/grow/PlantChoice.svelte';
  import { KNOWN_MAX, knownName } from '$lib/ui/plant-label';
  import { plantLabel } from '$lib/ui/plant-label';
  import { addedWords } from '$lib/ui/added-words';
  import { plantHref } from '$lib/db/links';
  import { readSetting, writeSetting } from '$lib/ui/stored';
  import ExampleAddLine from '$lib/ui/grow/ExampleAddLine.svelte';
  import MediumFields from '$lib/ui/grow/MediumFields.svelte';
  import { emptyMedium, isSet as mediumSet, toFlat, fromFlat, problem as mediumProblem, mediumLine, type Medium, type MediumFlat } from '$core/medium';
  import { lastMedium, rememberMedium } from '$lib/ui/grow/last-medium';
  import { CLOSED_WORDS } from '$lib/db/demo';
  // Round eighty-seven (t1): the collector, the collection date, earlier holders and a clone ($core/identity).
  import { readPartialDate, readExChain } from '$core/identity';
  import { readCoord, readAlt, LOCALITY_MAX, ALT_RANGE } from '$core/collected-at';
  import { takeDraft, withoutKept, ownPlaceNamed, carriedPlace, startPlace as startFrom, str, num, bool, oneOf, type Draft, type StartPlace } from '$lib/ui/grow/keep-draft';
  /** The reference's key for a species-rank name when the reference answers; otherwise the key as given (the plant page repairs it later). */
  async function checkedKey(sp: string | null, k: number): Promise<number | null> {
    if (!sp || speciesOf(sp) !== sp) return k;
    const s = await sheetForName(sp, k);
    // The reference's GBIF key, never its page id (round seventy-eight); none for a page without one (round seventy-nine).
    return s && s !== 'none' ? (s.gbif ?? null) : k;
  }
  /** The name and its key came with the link, from a species page: the name check's room is one line until the grower types (round eighty). */
  const linked = !!(page.url.searchParams.get('species') && Number(page.url.searchParams.get('key')));
  /** Round 189 (65.15): from a species page's "Add it to my plants first": one plant added opens its report, not its page. */
  const thenReport = page.url.searchParams.get('then') === 'report';
  // On a desktop the species field takes focus as the page arrives, as the front page's search does: it was 13 Tabs from
  // the top (round eighty-one; the desktop review's 7). After the layout's own move of focus to the page, and before
  // anything is typed; not on a phone, where focus opens the keyboard over the form, nor with the name given by the link.
  afterNavigate(() => {
    if (page.url.searchParams.get('species') || name || !window.matchMedia('(min-width: 701px) and (pointer: fine)').matches) return;
    if (document.activeElement === document.body || document.activeElement?.id === 'main') document.getElementById('species-name')?.focus({ preventScroll: true });
  });
  /**
   * Round 223: the pages an Add goes on to, their code fetched while the form is open. Fetched only after the press, the
   * plant was written and its toast said "Added as", and the form sat on "Adding…" until a busy server or a lost signal
   * gave the next page's code (merge6's gate: five seconds and more, three files); the Undo's "removed" line ran out on
   * the way to My plants the same way. Not awaited: Add waits for nothing here.
   */
  function fetchNextPages() {
    for (const to of thenReport ? ['/plants/0000-0000/report', '/plants'] : ['/plants/0000-0000', '/plants']) void preloadCode(to).catch(() => undefined); // a page not fetched now is fetched by the navigation itself, as before round 223
  }
  onMount(async () => {
    fetchNextPages();
    await collection.load();
    formReady = true; // set with the name below, in one step: Add waits for both
    // Carried from the example by "Keep it as my own": the whole form, read once (round sixty-nine; triage-68 X3).
    const kept = takeDraft('plant', page.url);
    if (kept) { applyDraft(kept); return; }
    // From a plant's page, "Add an offset": the mother by identity, never one of two plants that share a number (round eighty-seven, F4).
    const mo = page.url.searchParams.get('mother');
    const moHit = mo ? collection.withNumber('accession', mo) : [];
    if (moHit.length === 1) {
      const mp = moHit[0] as Accession;
      motherAcc = mp.id; motherOpen = true;
      // The mother's name, key and kind, as Propagate takes the parent's: an offset is the plant it came from.
      name = mp.taxonName; known = knownName(mp); taxonKey = mp.taxonKey ?? null; cultivar = mp.cultivar ?? null; kind = kindOf(mp); parentage = mp.parentage ?? null; nameArmed = taxonKey == null; // a mother matched to the reference is added with "Add"; one with no key as typed (round 430)
      locationId = mp.locationId ?? null;
      came = { name: name.trim(), locationId };
      return;
    }
    // Arriving from a species page: /plants/new?species=Copiapoa%20cinerea&key=7284333
    const sp = page.url.searchParams.get('species');
    const k = Number(page.url.searchParams.get('key'));
    if (sp) { name = sp; came.name = sp.trim(); }
    // Arriving from a bench page: /plants/new?loc=<id>. Otherwise the place you used last time. Set now, before the
    // reference is asked anything: the form is live during that wait, and a default applied after it would overwrite a
    // place the grower had already chosen (round seventeen, A3). Only a place not yet touched by hand takes it.
    const loc = page.url.searchParams.get('loc');
    // A place of this collection: the sample's own in the sample, never the grower's (round sixty-one; `stored.ts`).
    const last = readSetting('cultifolio.lastLocation', 'collection');
    // A ?loc= naming a bench since removed falls back to the last-used one rather than dropping both (round eighteen, 18).
    const want = loc && collection.location(loc) ? loc : last;
    if (want && collection.location(want) && locationId == null) { locationId = want; if (want === last && !(loc && collection.location(loc))) lastUsedLoc = want; came.locationId = want; }
    // The key in the link is not trusted on its own: a copied, edited or stale link can pair a name with another species'
    // key. For a name at species rank the reference's own key for that name is the one kept (round eleven, 2). The answer
    // is taken only if the name is still the one asked about: the form is live during the wait, and a grower who has
    // typed another name must not get the first name's key back (round eighteen, 5).
    if (k) {
      keyCheck = checkedKey(sp, k).then((checked) => { if (name === sp) taxonKey = checked; });
      await keyCheck;
    }
  });
  /** Which kind of name the picker's line named a page for, asked while the line is shown ($lib/ui/ref/older-kind-look). */
  const olderKind = olderKindLooker();
  $effect(() => {
    if (!nameArmed || !picker) return;
    const page = picker.olderAnswer();
    if (page) olderKind.look(parseName(name).scientific, page);
  });
  const olderKindFor = (name: string, page: string): OlderKind | null => olderKind.kindFor(name, page);
  /** The key in the link being checked against the reference; an Add clicked before the answer waits for it rather than filing the plant without its key or asking about a name that came with one (round twenty-three, 4). */
  let keyCheck: Promise<void> | null = null;
  const PROVENANCES = ['unknown', 'wild', 'f1', 'fn', 'veg'] as const;
  const FORMS = ['plant', 'seedling', 'seed', 'cutting'] as const;
  const KINDS = ['species', 'cultivar', 'hybrid'] as const;
  /** The form as it stands, for "Keep it as my own" (round sixty-nine; triage-68 X3): every field, and the place by name. */
  function draftOf(): Omit<Draft, 'form'> {
    // With the place it sits inside, by name and kind (round seventy; triage-69 X2; S-D7a, IND-7).
    const place = carriedPlace(placeTyped ?? (locationId ? collection.location(locationId) : undefined), (id) => collection.location(id));
    return { place, fields: { name, known, taxonKey, cultivar, kind, parentage, nameAsReceived, pickReceived, fieldNumber, collector, collected, locality, collLatT, collLonT, collAltT, exChain, clone, provenance, acquired, sourceFrom, price, sourceForm, notes, lastWatered, count, useOwnNumber, ownNumber, moreOpen, motherHow, motherOpen, medium: toFlat(medium), mediumOpen, own: { ...ownF } } }; // not the plant it was taken from, which is the example's (round eighty-seven, F4)
  }
  /** A draft carried from the example, field by field, each only as the type it holds; its place is the grower's own of that name, or a new one to make. */
  function applyDraft(d: Draft) {
    const f = d.fields;
    name = str(f.name, ''); known = typeof f.known === 'string' ? f.known : null; cultivar = typeof f.cultivar === 'string' ? f.cultivar : null; kind = oneOf(f.kind, KINDS, 'species') as NameKind;
    parentage = typeof f.parentage === 'string' ? f.parentage : null; nameAsReceived = str(f.nameAsReceived, ''); pickReceived = typeof f.pickReceived === 'string' ? f.pickReceived : null;
    fieldNumber = str(f.fieldNumber, ''); collector = str(f.collector, ''); collected = str(f.collected, ''); locality = str(f.locality, ''); collLatT = str(f.collLatT, ''); collLonT = str(f.collLonT, ''); collAltT = str(f.collAltT, ''); exChain = str(f.exChain, ''); clone = str(f.clone, ''); provenance = oneOf(f.provenance, PROVENANCES, 'unknown'); acquired = str(f.acquired, acquired);
    sourceFrom = str(f.sourceFrom, ''); price = str(f.price, ''); sourceForm = oneOf(f.sourceForm, FORMS, 'plant'); notes = str(f.notes, '');
    lastWatered = str(f.lastWatered, ''); count = num(f.count, 1); useOwnNumber = bool(f.useOwnNumber, false); ownNumber = str(f.ownNumber, ''); moreOpen = bool(f.moreOpen, false); motherHow = oneOf(f.motherHow, MOTHER_HOW, 'offset'); motherOpen = bool(f.motherOpen, false);
    medium = fromFlat(f.medium && typeof f.medium === 'object' ? (f.medium as MediumFlat) : null); mediumOpen = bool(f.mediumOpen, false); mediumKey++;
    const typedOwn = f.own && typeof f.own === 'object' ? (f.own as Record<string, unknown>) : {};
    ownF = Object.fromEntries(OWN_KEYS.map((k) => [k, str(typedOwn[k], '')]));
    const own = ownPlaceNamed(d.place, collection.locations);
    if (own) locationId = own; else startPlace = startFrom(d.place, collection.locations);
    setTimeout(() => { try { replaceState(withoutKept(location.href), page.state); } catch { /* the router not up yet: the address keeps it, and the draft is gone */ } }, 0);
    const k = num(f.taxonKey, null);
    if (k && name) keyCheck = checkedKey(name, k).then((checked) => { if (name === str(f.name, '')) taxonKey = checked; });
  }
  /** The new place named in the picker and not yet added: typed, so leaving would lose it (round sixty-nine; triage-68 X2). */
  let placeTyped = $state<{ name: string; kind: string; inside: { name: string; kind: string | null } | null } | null>(null);
  /** A place carried from the example that the grower does not have: the picker opens "New…" with it. */
  let startPlace = $state<StartPlace | null>(null);

  /** Round 138 (GROWERS 32 a): the medium, folded and optional, the last one set offered ("Same as 2026-0011"). */
  let medium = $state<Medium>(emptyMedium());
  let mediumOpen = $state(false);
  const prevMedium = lastMedium();
  /** Round 394: the grower's own fields, which only Edit offered: each named field a box under More. */
  let ownF = $state<Record<string, string>>({});
  let mediumKey = $state(0);
  function useLastMedium() { if (prevMedium) { medium = structuredClone($state.snapshot(prevMedium.m)); mediumKey++; } }
  let name = $state('');
  /** The everyday name it was picked by, or typed under "Just call it": the name kept (round 368). */
  let known = $state<string | null>(null);
  let taxonKey = $state<number | null>(null);
  let cultivar = $state<string | null>(null);
  let kind = $state<NameKind>('species');
  let parentage = $state<string | null>(null);
  let nameAsReceived = $state('');
  /** The text as typed, when a pick in the picker wrote a name that left some of it out (round sixty-two; the grower review, 9). */
  let pickReceived = $state<string | null>(null);
  let fieldNumber = $state('');
  let collector = $state('');
  let collected = $state('');
  let exChain = $state('');
  let clone = $state('');
  let identMsg = $state('');
  // Round 205 (the review hand-off's 85.3): where it, or its seed, was collected; the point and altitude as typed, read on save.
  let locality = $state('');
  let collLatT = $state('');
  let collLonT = $state('');
  let collAltT = $state('');
  let collMsg = $state('');
  let provenance = $state<Provenance>('unknown');
  /** Empty until the grower gives it (round 380; the reviewer's reply 91): it held today's date, so a plant held for years was filed as acquired the day it was entered. "Today" beside it writes the day in one tap. */
  let acquired = $state('');
  let sourceFrom = $state('');
  let price = $state('');
  let sourceForm = $state('plant');
  let locationId = $state<string | null>(null);
  /** The place the form filled from the last one used, said under the field (round fifty-eight; the grower review). */
  let lastUsedLoc = $state<string | null>(null);
  let notes = $state('');
  /** When these plants were last watered, if the grower knows: kept by "Save and add another" with the place and the date, so Today counts from it, not from the day the record was made (round sixty; the grower review, 6). */
  let lastWatered = $state('');
  let waterMsg = $state('');
  let count = $state<number | null>(1); // null once cleared
  /** Whole plants only, one to two hundred: 2.5 is two, a cleared box is one, and a number is never minted for a fraction (round thirteen, 10). */
  const countN = $derived(Math.min(200, Math.max(1, Math.floor(numberOrNull(count) ?? 1))));
  let useOwnNumber = $state(false);
  let ownNumber = $state('');
  const ownTaken = $derived(useOwnNumber && !!ownNumber.trim() && collection.isNumberTaken(ownNumber));
  /** Why the number typed is not one the app keeps (`isPlantNumber`; round eighty-five, outside review A10), or null. */
  const ownBad = $derived(useOwnNumber && !!ownNumber.trim() ? plantNumberProblem(ownNumber) : null);
  let busy = $state(false);
  let checking = $state(false); // the name (or the link's key) is being checked against the reference: the button says so rather than sitting there (round twenty-four, 15)
  const nextNo = $derived.by(() => { void day.current; return collection.ready ? collection.nextAccessionNumber(undefined, acquired || null) : '…'; }); // read again when the day turns, since with no date the year is the day's; the year the number will carry is the acquired date's, so the preview and the number agree across New Year (round twenty-five, 4)

  let nameUnresolved = $state(false);
  let nameArmed = $state(false);
  let picker = $state<{ check: () => Promise<boolean>; olderFirst: () => Promise<boolean>; olderAnswer: () => string | null } | null>(null);
  let dateMsg = $state('');
  /** Add pressed with no name: what is missing and why, in place of a button that did nothing (round 219; the review hand-off's 84.21). */
  let nameMsg = $state('');
  /** Add waits for the collection and the address's name (round 219): enabled before them, a quick press found no name yet. */
  let formReady = $state(false);
  $effect(() => { if (name.trim()) nameMsg = ''; });
  /** "Save and add another" keeps the form open with the place, the date, the source and the provenance; the name and what belongs to the one plant are cleared (round forty-nine, 3). */
  let addAnother = $state(false);
  /**
   * What the address filled in (the species, or an offset's mother) and the space the form chose by itself: no more than
   * that is nothing typed, and leaving asks nothing (round 436).
   */
  let came = $state({ name: '', locationId: null as string | null });
  /** Whether the form has anything typed that leaving would lose; a save clears it before the page moves on. */
  const dirty = $derived(!!((name.trim() && name.trim() !== came.name) || locationId !== came.locationId || sourceForm !== 'plant' || nameAsReceived.trim() || fieldNumber.trim() || collector.trim() || collected.trim() || locality.trim() || collLatT.trim() || collLonT.trim() || collAltT.trim() || exChain.trim() || clone.trim() || notes.trim() || sourceFrom.trim() || price.trim() || (count ?? 1) !== 1 || provenance !== 'unknown' || !!acquired || !!lastWatered || placeTyped || mediumSet(medium) || Object.values(ownF).some((v) => v.trim())));
  let saved = $state(false);
  beforeNavigate((nav) => {
    // An in-app move away from a half-filled form asks first (a tab-bar tap, the back button); a full unload is asked about below (round forty-nine, 3; round fifty-one, 4).
    if (!dirty || saved || nav.type === 'leave' || nav.willUnload) return;
    if (!confirm('Leave this page? What you typed for this plant will be lost.')) nav.cancel();
  });
  /** A reload, a closed tab or Back out of the app: the browser asks, since the form would be lost (round fifty-one, 4). */
  function guardUnload(e: BeforeUnloadEvent) {
    if (dirty && !saved && !busy) e.preventDefault();
  }
  // The toast sits above the pinned action bar on this page, not on it: after "Save and add another" it covered the buttons for eight seconds (round fifty-one, 4).
  // By the bar's measured height, one row of buttons or two: "Add as typed" wrapped the bar to two rows and the toast covered "Save and add another" (round sixty; the grower review, 3).
  let actsEl = $state<HTMLElement | null>(null);
  /**
   * The bar sits in the page's flow, not pinned, when pinned it would take more than a quarter of the screen: at 320 px with
   * 200% text its three buttons wrapped to 226 px and, with the tab bar, held half of a 640 px screen over the form. The
   * theme's `max-height: 30em` rule catches a browser's own text size and zoom, not text enlarged by the page's root size or
   * a narrow screen's wrapping, so the bar's own height decides (round sixty-seven; triage-66 P6, S-F12).
   */
  let actsLoose = $state(false);
  $effect(() => {
    document.body.classList.add('stickyacts');
    const el = actsEl;
    const fit = () => {
      if (!el) return;
      const h = Math.ceil(el.getBoundingClientRect().height);
      document.body.style.setProperty('--acts-h', `${h}px`);
      actsLoose = h > innerHeight * 0.25;
      document.body.classList.toggle('stickyacts', !actsLoose); // the toast stands clear of a pinned bar only
    };
    let frame = 0;
    const ro = el ? new ResizeObserver(() => { frame ||= requestAnimationFrame(() => { frame = 0; fit(); }); }) : null; // in the next frame, outside the observer's loop (the layout's bars say why)
    if (el) { fit(); ro!.observe(el); }
    addEventListener('resize', fit);
    const clear = el ? keepFieldsClearOf(el) : () => {}; // no field under the pinned bar (round eighty-two; the independent review's 25)
    return () => { ro?.disconnect(); cancelAnimationFrame(frame); clear(); removeEventListener('resize', fit); document.body.classList.remove('stickyacts'); document.body.style.removeProperty('--acts-h'); };
  });
  /** What the Add button is doing, said in a status line beside it: the button itself was a live region, so every relabel was announced from a button (round sixty; the accessibility review, 12). */
  const addStatus = $derived(checking ? 'Checking the name against the reference…' : busy ? 'Adding…' : '');
  /** The fields a second plant from the same source shares; the rest are the one plant's. */
  let moreOpen = $state(false);
  /**
   * The plant this one was taken from, and how, when it is an offset, a cutting, a division, a leaf or a bulbil of one of
   * the grower's own plants, added without a batch (round eighty-seven, F4): its page and the mother's link each other.
   * ?mother=<id> from the mother's page fills it.
   */
  let motherAcc = $state<string | null>(null);
  let motherHow = $state<MotherHow>('offset');
  let motherOpen = $state(false);

  async function save(e: SubmitEvent) {
    e.preventDefault();
    // A second tap during a slow name check made a second plant (round fifty-one, 4); one after the plant was written, while
    // the form waited for the plant's page, made a second and a third (round eighty-five; review-c C3): one press, one plant.
    if (!name.trim()) {
      nameMsg = 'Type a name first: a plant is filed under its species, or its genus when the species is not known.';
      document.getElementById('species-name')?.focus();
      return;
    }
    if (busy || checking || saved) return;
    if (ownTaken || ownBad) return;
    // The number is minted for the acquisition year and never reused, so a future date (2099 for 2026) would give the plant a wrong identity for good; refused before anything is checked or written (round twenty-six, 3).
    // And a year before any living collection (1026 for 2026) would mint 1026-0001 for good, the same way (round fifty-two, 4).
    dateMsg = acquired && acquired > localDate() ? `${acquired} is in the future.` : acquired && acquired < '1900-01-01' ? `${acquired} is before 1900; the number would be minted for that year, for good.` : '';
    if (dateMsg) { moreOpen = true; setTimeout(() => document.getElementById('f-date')?.focus(), 0); return; } // under More since round 368
    // Before the acquisition date only when that date was given: a grower entering plants they have had for years knows when
    // they last watered them better than when they bought them.
    waterMsg = lastWatered && lastWatered > localDate() ? `${lastWatered} is in the future.` : lastWatered && acquired && lastWatered < acquired ? `${lastWatered} is before the plant was acquired (${acquired}).` : '';
    if (waterMsg) { moreOpen = true; setTimeout(() => document.getElementById('f-watered')?.focus(), 0); return; }
    // A collection date is a day, a month or a year, not after today (round eighty-seven, t1).
    const collectedOut = collected.trim() ? readPartialDate(collected) : null;
    identMsg = collected.trim() && !collectedOut ? `Collected "${collected.trim()}" is not a day, a month or a year (2019-03-07, 2019-03 or 2019).` : collectedOut && collectedOut > localDate().slice(0, collectedOut.length) ? `Collected ${collectedOut} is in the future.` : '';
    if (identMsg) { moreOpen = true; setTimeout(() => document.getElementById('f-collected')?.focus(), 0); return; }
    // The collection point is read, never guessed: both halves or neither, each in degrees; the altitude in metres or feet (round 205).
    const latOut = collLatT.trim() ? readCoord(collLatT, 'lat') : null, lonOut = collLonT.trim() ? readCoord(collLonT, 'lon') : null;
    const altOut = collAltT.trim() ? readAlt(collAltT) : null;
    collMsg = (collLatT.trim() && latOut == null) ? `Latitude "${collLatT.trim()}" is not read as degrees (-25.41, 25.41 S or 25°24'S).`
      : (collLonT.trim() && lonOut == null) ? `Longitude "${collLonT.trim()}" is not read as degrees (-70.48, 70.48 W or 70°29'W).`
      : (!!collLatT.trim() !== !!collLonT.trim()) ? 'A point needs both its latitude and its longitude.'
      : (collAltT.trim() && altOut == null) ? `Altitude "${collAltT.trim()}" is not read as metres or feet between ${ALT_RANGE.min} and ${ALT_RANGE.max}\u00a0m.` : '';
    if (collMsg) { moreOpen = true; setTimeout(() => document.getElementById(collMsg.startsWith('Altitude') ? 'f-coll-alt' : collMsg.startsWith('Longitude') ? 'f-coll-lon' : 'f-coll-lat')?.focus(), 0); return; }
    // The medium's question (a step to choose, or a step and a part that disagree) is asked, never fixed (round 138).
    if (mediumProblem(medium)) { mediumOpen = true; setTimeout(() => document.getElementById('f-medium-ask')?.scrollIntoView({ block: 'center' }), 0); return; }
    checking = true;
    try {
      if (keyCheck) await keyCheck.catch(() => undefined /* the key check's own failure leaves the key unconfirmed, which the save below says */);
      // A name nothing resolved is filed on the second Add, not the first: the first arms and the picker says so (round twenty-three, 4).
      // A name with "cf.", "aff." or "sp." is filed as written, with no key: it names no species of the reference, and the
      // species part it compares with is what its page and its care line read (round sixty-one; the grower review, 5).
      // Asked with a key in hand too: a key the name service gave while the reference's search was out gives way to the
      // reference's own for a name the reference heads (round eighty-five; review-c C2). A key the link or a pick gave stands.
      if (kind !== 'hybrid' && !nameArmed && !parseName(name).qualifier && (picker ? !(await picker.check()) : !taxonKey)) { nameArmed = true; return; }
      // A name the field resolved that is an older name of a reference page is asked about once, with the page named
      // (round eighty-four; review-w W6).
      if (!nameArmed && !parseName(name).qualifier && (await picker?.olderFirst())) { nameArmed = true; return; }
    } finally {
      checking = false;
    }
    void nameUnresolved;
    // The page the field's line named, when the name is filed as typed after it (round eighty-five; outside review A16a).
    const olderOf = picker?.olderAnswer() ?? null;
    busy = true;
    const wanted = countN;
    try {
      await settlePlaces('f-loc'); // this form's own picker (round sixty-seven; triage-66 R12): a new place named in the picker and not yet added is made, and the plant goes there
      const p = parseName(name);
      const taxonName = p.scientific;
      if (p.qualifier) taxonKey = null; // a key would say the plant is that species, which "cf." says it may not be
      // Keep a taxon record so the species has a home for your notes even before a dossier exists.
      const slug = speciesSlug(taxonName);
      if (!collection.taxon(slug)) await collection.put('taxon', slug, { name: speciesName(taxonName), gbifKey: taxonKey });
      // One commit for the whole batch: all the plants land with consecutive numbers, or none does (round sixteen, 14).
      const recs = await collection.addAccessions(wanted, {
        acc: useOwnNumber && ownNumber.trim() ? ownNumber.trim() : undefined,
        taxonName,
        taxonKey,
        ...(known?.trim() ? { knownAs: known.trim().slice(0, KNOWN_MAX) } : {}),
        cultivar: cultivar ?? p.cultivar ?? null,
        // The picker parses the name on a debounce; the form parses it again here so a quick Add cannot file a hybrid as a species.
        nameKind: p.kind !== 'species' ? p.kind : kind,
        parentage: p.kind === 'hybrid' || kind === 'hybrid' ? (parentage?.trim() || p.parentage || null) : null,
        // "Mammillaria theresae (white flower)": the part in brackets is not filed in the name, and kept whole as the name as received rather than dropped (round sixty-one; the grower review, 3).
        // What a pick left out of the name typed ("Copiapoa cinerea Pan de Azucar" picked as the species) is kept the same way.
        nameAsReceived: nameAsReceived.trim() || (p.aside ? name.trim() : null) || pickReceived,
        fieldNumber: fieldNumber.trim() || null,
        ...(collector.trim() ? { collector: collector.trim().slice(0, 200) } : {}),
        ...(locality.trim() ? { locality: locality.trim().slice(0, LOCALITY_MAX) } : {}),
        ...(latOut != null && lonOut != null ? { collLat: latOut, collLon: lonOut } : {}),
        ...(altOut != null ? { collAltM: altOut } : {}),
        ...(collected.trim() ? { collected: readPartialDate(collected) } : {}),
        ...(readExChain(exChain).length ? { exChain: readExChain(exChain) } : {}),
        ...(clone.trim() ? { clone: clone.trim().slice(0, 80) } : {}),
        provenance,
        acquired: acquired || null,
        sourceFrom: sourceFrom.trim() || null,
        price: price.trim() || null,
        sourceForm,
        locationId,
        notes: notes.trim() || null,
        ...(olderOf ? { olderOf } : {}),
        // Taken from one of the grower's plants: the link, and a provenance left unstated read as what it is, vegetative (round eighty-seven, F4).
        ...(motherAcc ? { motherAcc, motherHow, ...(provenance === 'unknown' ? { provenance: 'veg' as Provenance } : {}) } : {}),
        ...(olderOf && olderKindFor(taxonName, olderOf) ? { olderKind: olderKindFor(taxonName, olderOf) } : {}),
        ...(mediumSet(medium) ? toFlat(medium) : {}),
        ...Object.fromEntries(collection.ownFields.filter((o) => ownF[o.key]?.trim()).map((o) => [o.key, ownF[o.key].trim().slice(0, OWN_VALUE_MAX)]))
      });
      if (mediumSet(medium)) rememberMedium(accNo(recs[0]), medium);
      // The last watering, one line per plant, as Water writes it; a second commit, after the plants exist.
      // The plants stand if it fails; the toast says the line did not, and why (round eighty-four; outside review A16: it was
      // caught silently and the toast said only "added").
      let waterFailed: string | null = null;
      if (lastWatered) { try { await collection.addEventsIds(recs.map((r) => ({ acc: r.id, d: lastWatered, t: 'water' as const, note: 'as given when the plant was added' }))); } catch (e) { waterFailed = collection.lastWriteError ?? (e instanceof Error ? e.message : ''); } }
      const firstId = accNo(recs[0]);
      // Several new pots want labels next: the toast opens the labels page with these plants picked, by identity as the plant page's Label does (round fifty-eight; the grower review).
      const labelsFor = { label: 'Labels', run: () => { void goto('/labels?acc=' + recs.map((r) => r.id).join(',')); } };
      if (locationId) writeSetting('cultifolio.lastLocation', 'collection', locationId);
      if (addAnother) {
        addAnother = false;
        // Mid-batch the toast offers Undo, not Open: a tap on "Open" left the form and its typed plant behind (round sixty; the grower review, 3).
        const undo = { label: 'Undo', run: () => { void Promise.all(recs.map((r) => collection.remove('accession', r.id))).then(() => toast.show(wanted > 1 ? `Undone: the ${wanted} plants removed; their numbers stay reserved.` : `Undone: ${firstId} removed; its number stays reserved.`)); } };
        toast.show(addedWords({ count: wanted, firstId, waterFailed }), waterFailed ? 12000 : 8000, undo);
        name = ''; known = null; taxonKey = null; cultivar = null; kind = 'species'; parentage = null; nameAsReceived = ''; fieldNumber = ''; collector = ''; collected = ''; locality = ''; collLatT = ''; collLonT = ''; collAltT = ''; clone = ''; notes = ''; price = ''; ownF = {}; count = 1; useOwnNumber = false; ownNumber = ''; nameArmed = false;
        came = { name: '', locationId }; // the space kept for the next plant is nothing typed
        setTimeout(() => document.querySelector<HTMLElement>('.picker input')?.focus(), 0);
        return;
      }
      saved = true;
      if (wanted > 1) toast.show(addedWords({ count: wanted, firstId, waterFailed }), waterFailed ? 12000 : 8000, labelsFor);
      // One plant: Undo, as the watering's toast offers it; undone, the plant is removed and the list opens (round 119; MYPLANTS 27 b).
      else toast.show(addedWords({ count: 1, firstId, waterFailed }), waterFailed ? 12000 : 8000, { label: 'Undo', run: () => { void collection.remove('accession', recs[0].id).then(() => { toast.show(`Undone: ${firstId} removed; its number stays reserved.`); return goto('/plants'); }); } });
      // Awaited, so the form stays busy until it has left (round eighty-five; review-c C3).
      // One plant opens its page with the payoff card (round 107): in the router's state, so a reload or its address alone does not.
      if (thenReport && wanted === 1) { await goto(`/plants/${encodeURIComponent(recs[0].id)}/report`); return; }
      await goto(wanted > 1 ? '/plants' : plantHref(recs[0]), wanted > 1 ? {} : { state: { added: true } }); // by identity while another plant shares the number (round sixty)
    } catch {
      /* the store has recorded why in lastWriteError, which the notice above the form shows; the form stays open with what
         was typed, and nothing was written: the batch is one commit (round fifteen, 9; round sixteen, 14) */
    } finally {
      busy = false;
    }
  }
</script>

<svelte:head><title>Add plant · Cultifolio</title></svelte:head>
<svelte:window onbeforeunload={guardUnload} />

{#if collection.lastWriteError}
  {@const numberClash = /already used/.test(collection.lastWriteError)}
  <!-- Worded by cause: a number already used is not a full phone (round sixteen, 14) -->
  <div class="notice err" role="alert" id="write-error">{countN > 1 ? 'None of the plants was saved' : 'This change was not saved'}: {collection.lastWriteError}{#if collection.lastWriteError === CLOSED_WORDS}.<!-- the example closed in another tab: not a full phone (round sixty-seven; triage-66 V3) -->{:else if !numberClash}{' '}Free space or <a href="/backup">back up now</a>.{/if}</div>
{/if}
<!-- The number's room is held until the collection has opened (round eighty-seven, the owner's predeploy): "…" was a
     character wide and the number nine, so the line wrapped to two when the number came and moved the form 23 px down;
     in Safari's engine, whose collection opens a second or two after the page, a press on "More: …" met the row above
     (smoke-1). Held as the year scheme's shape, figures being of one width; another scheme's number may still differ. -->
{#snippet no(n: string)}{#if collection.ready}<span class="accno">{n}</span>{:else}<span class="accno pending"><span class="dots">…</span><span class="room" aria-hidden="true">0000-0000</span></span>{/if}{/snippet}
<form class="form" onsubmit={save}>
  <PageHead title="Add a plant" kick="My plants" places={false}>
    {#snippet subline()}{#if countN > 1}{#if useOwnNumber && ownNumber.trim()}The first will be numbered <span class="accno">{ownNumber.trim()}</span>, the rest from {@render no(nextNo)}.{:else}They will be numbered from {@render no(nextNo)}, one each.{/if}{:else}It will be numbered {#if useOwnNumber && ownNumber}<span class="accno">{ownNumber}</span>{:else}{@render no(nextNo)}{/if}.{/if} A number is never reused. Its year is the year acquired, or the year added where that is not known.{/snippet}
  </PageHead>
  <!-- In the example: the plant joins it and goes with it; "Keep it as my own" leaves with everything typed, the place included, and no "Leave site?" (round sixty-seven; triage-66 V1; round sixty-nine, triage-68 X3). -->
  <ExampleAddLine what="plant" draft={draftOf} hold={(on) => (saved = on)} />
  {#if thenReport}<p class="small thenrep" id="then-report">Then you can write its report. Where it is kept and since when are what a report needs most.</p>{/if}
  <div class="cult sheet">

  <!-- One hint line under the field; the ways to write a cultivar or a cross are one tap away, not a fourth paragraph (round sixty; the grower review, 18). -->
  <label class="field"><span id="f-species-lab">Its name <span class="faint">(everyday or botanical)</span></span><SpeciesPicker callIt bind:known reserve required labelledby="f-species-lab" describedby={nameMsg ? 'f-species-need' : undefined} {linked} addLabel={`Add${countN > 1 ? ` ${countN}` : ''} as typed`} bind:value={name} bind:taxonKey bind:cultivar bind:kind bind:parentage bind:unresolved={nameUnresolved} bind:armed={nameArmed} bind:received={pickReceived} pressing={checking} bind:this={picker} /></label>
  {#if nameMsg}<p class="small bad" id="f-species-need" role="alert">{nameMsg}</p>{/if}
  <details class="namehelp"><summary class="faint">How to write cultivars and hybrids</summary><p class="faint small">A cultivar after its species (<i>Monstera deliciosa</i> 'Thai Constellation'), or after its genus when the species is not known (<i>Echeveria</i> 'Blue Curls'). A hybrid as the cross (<i>Paphiopedilum rothschildianum</i> × <i>philippinense</i>), or the genus and × when the parents are not known (<i>Echeveria</i> × 'Blue Curls').</p><!-- a cultivar under a genus is a cultivar, never a hybrid (round eighty-four; review-w W5) --></details>
  {#if kind === 'hybrid'}
    <label class="field"><span>Parentage <span class="faint">(if known)</span></span><input id="f-parentage" type="text" bind:value={parentage} placeholder="Seed parent × pollen parent" /><span class="faint small">The plant is filed under the genus. Its parents' species pages carry the biology. A hybrid has no habitat of its own, so the climate-derived cultivation rows do not apply to it.</span></label>
  {/if}

  <!-- Round 368 (Design's stage 5): the first screen is the name, where it lives and Add; the day it came is under More. -->
    <div class="field"><span>Where it lives</span><LocationPicker bind:value={locationId} id="f-loc" label="Where it lives" lastUsed={lastUsedLoc} bind:typed={placeTyped} start={startPlace} /></div>

  <!-- The short form is the name and the place (the day it came is not recorded until said; round 380). The rest is one tap away, and stays open once opened (round forty-nine, 3; U3). -->
  <details class="moredetails" bind:open={moreOpen}>
  <summary class="faint">More: day acquired, name as received, field number, collector, provenance, source, price, last watered, how many{#if collection.ready && collection.ownFields.length}, {collection.ownFields.map((o) => o.name).join(', ')}{/if}, notes</summary>
  <div class="field"><label class="flab" for="f-date">Acquired</label><span class="acqrow"><input id="f-date" type="date" bind:value={acquired} oninput={() => (dateMsg = '')} aria-invalid={!!dateMsg} aria-describedby={dateMsg ? 'f-date-bad' : 'f-date-hint'} /><button class="btn" type="button" id="f-today" onclick={() => { acquired = day.current; dateMsg = ''; }} aria-label="Acquired today">Today</button></span><span class="faint small" id="f-date-hint">Left empty, it is kept as not recorded.</span>{#if dateMsg}<span class="bad small" id="f-date-bad">{dateMsg}</span>{/if}</div>
  <div class="two">
    <label class="field"><span>Name as received <span class="faint">(if different)</span></span><input id="f-received" type="text" bind:value={nameAsReceived} placeholder="e.g. Copiapoa cinerea v. albispina" /></label>
    <label class="field"><span>Field number</span><input id="f-field" type="text" autocapitalize="characters" autocorrect="off" spellcheck="false" bind:value={fieldNumber} placeholder="e.g. KK 1462" /></label>
  </div>
  <!-- Who collected it and when, the holders before the source, and a clone's name (round eighty-seven, t1). The rest of ITF2's codes are on the plant's Edit. -->
  <div class="two">
    <label class="field"><span>Collector <span class="faint">(if known)</span></span><input id="f-collector" type="text" autocapitalize="words" autocorrect="off" maxlength="200" bind:value={collector} placeholder="e.g. Brack, S." /></label>
    <label class="field"><span>Collected</span><input id="f-collected" type="text" maxlength="10" bind:value={collected} oninput={() => (identMsg = '')} aria-invalid={!!identMsg} aria-describedby={identMsg ? 'f-collected-bad' : undefined} placeholder="2019-03-07, 2019-03 or 2019" />{#if identMsg}<span class="bad small" id="f-collected-bad">{identMsg}</span>{/if}</label>
  </div>
  <!-- Round 205 (the review hand-off's 85.3): where it, or its seed, was collected; the point and altitude optional. -->
  <label class="field"><span>Locality <span class="faint">(where it or its seed was collected)</span></span><input id="f-locality" type="text" maxlength={LOCALITY_MAX} bind:value={locality} placeholder="e.g. N of Taltal, Chile" /></label>
  <div class="three">
    <label class="field"><span>Latitude</span><input id="f-coll-lat" type="text" inputmode="decimal" maxlength="24" bind:value={collLatT} oninput={() => (collMsg = '')} aria-invalid={!!collMsg && !collMsg.startsWith('Altitude')} aria-describedby={collMsg ? 'f-coll-bad' : undefined} placeholder="-25.41 or 25.41 S" /></label>
    <label class="field"><span>Longitude</span><input id="f-coll-lon" type="text" inputmode="decimal" maxlength="24" bind:value={collLonT} oninput={() => (collMsg = '')} aria-invalid={!!collMsg && !collMsg.startsWith('Altitude')} aria-describedby={collMsg ? 'f-coll-bad' : undefined} placeholder="-70.48 or 70.48 W" /></label>
    <label class="field"><span>Altitude</span><input id="f-coll-alt" type="text" inputmode="decimal" maxlength="16" bind:value={collAltT} oninput={() => (collMsg = '')} aria-invalid={collMsg.startsWith('Altitude')} aria-describedby={collMsg ? 'f-coll-bad' : undefined} placeholder="300&nbsp;m or 980&nbsp;ft" /></label>
  </div>
  {#if collMsg}<p class="bad small" id="f-coll-bad" role="alert">{collMsg}</p>{/if}
  <div class="two">
    <label class="field"><span>Ex <span class="faint">(earlier holders)</span></span><input id="f-ex" type="text" maxlength="400" bind:value={exChain} placeholder="ex Devon, ex Mesa Garden" /></label>
    <label class="field"><span>Clone</span><input id="f-clone" type="text" maxlength="80" bind:value={clone} placeholder="e.g. clone A" /></label>
  </div>

  <div class="two">
    <label class="field"><span>Provenance <span class="faint">(wild-collected, raised from wild seed (F1), or from cultivated plants)</span></span>
      <select id="f-prov" bind:value={provenance}>
        <option value="unknown">Not stated</option>
        <option value="wild">Wild-collected</option>
        <option value="f1">F1: raised from wild-collected seed</option>
        <option value="fn">Cultivated seed (Fn)</option>
        <option value="veg">Vegetative</option>
      </select>
      <span class="faint small">Not sure? Leave it as not stated. A field number is kept either way.</span>
    </label>
    <label class="field"><span>Form</span>
      <select id="f-form" bind:value={sourceForm}>
        <option value="plant">Plant</option><option value="seedling">Seedling</option><option value="seed">Seed</option><option value="cutting">Cutting</option>
      </select>
    </label>
  </div>

  <div class="two">
    <label class="field"><span>From</span><input id="f-from" type="text" bind:value={sourceFrom} placeholder="Nursery, seller, friend" /></label>
    <label class="field"><span>Price <span class="faint">(optional)</span></span><input id="f-price" type="text" bind:value={price} placeholder="what it cost, as you like to write it" /></label>
  </div>

  <div class="two">
    <label class="field"><span>Last watered <span class="faint">(if you know)</span></span><input id="f-watered" type="date" bind:value={lastWatered} oninput={() => (waterMsg = '')} aria-invalid={!!waterMsg} aria-describedby={waterMsg ? 'f-watered-bad' : 'f-watered-hint'} /><span class="faint small" id="f-watered-hint">Today counts from this day. With Add another, it stays filled in for the next plant.</span>{#if waterMsg}<span class="bad small" id="f-watered-bad">{waterMsg}</span>{/if}</label>
    <label class="field"><span>How many</span><input id="f-count" type="number" inputmode="numeric" min="1" max="200" step="1" bind:value={count} /><span class="faint small">Each gets its own number.{#if numberOrNull(count) != null && numberOrNull(count) !== countN} {countN === 1 ? 'One plant' : `${countN} plants`} will be added.{/if}</span></label>
  </div>

  {#each collection.ready ? collection.ownFields : [] as o (o.key)}<label class="field"><span>{o.name} <span class="faint">(your own field)</span></span><input id="f-{o.key}" type="text" maxlength={OWN_VALUE_MAX} value={ownF[o.key] ?? ''} oninput={(e) => (ownF[o.key] = e.currentTarget.value)} /></label>{/each}
  <label class="field"><span>Notes</span><textarea id="f-notes" rows="3" bind:value={notes}></textarea></label>
  </details>

  <!-- Round 138 (GROWERS 32 a): what it grows in, folded and optional. -->
  <details class="medfold" id="f-medium-fold" bind:open={mediumOpen}>
    <summary class="faint">Medium and pot{#if mediumSet(medium)}: <span class="medsum">{mediumLine(medium)}</span>{/if}</summary>
    {#if prevMedium && !mediumSet(medium)}<p class="small medlast"><button type="button" class="btn small" id="f-medium-same" onclick={useLastMedium}>Same as {prevMedium.no}</button> <span class="faint">{mediumLine(prevMedium.m)}</span></p>{/if}
    {#key mediumKey}<MediumFields bind:value={medium} id="f-medium" />{/key}
  </details>

  <details class="ownmother" bind:open={motherOpen}>
    <summary class="faint">Taken from one of my plants</summary>
    <!-- An offset, a cutting, a division, a leaf or a bulbil of a plant here: the two pages link each other (round eighty-seven, F4). -->
    <div class="ownrow mother"><PlantChoice bind:value={motherAcc} id="f-mother" label="Taken from" none="Not from one of my plants" describedby="f-mother-hint" /><label class="ownno"><span class="eyebrow">As</span><select id="f-mother-how" bind:value={motherHow} disabled={!motherAcc}>{#each MOTHER_HOW as k}<option value={k}>{MOTHER_HOW_LABEL[k]}</option>{/each}</select></label></div>
    <p class="faint small" id="f-mother-hint">Kept as a link to that plant, which its page lists among its offspring. Several taken at once and grown on together are a batch: start one from that plant's page, Propagate.</p>
  </details>

  <details class="own">
    <summary class="faint">Use my own number</summary>
    <!-- Both with visible names: the box's placeholder was its only one, and "accession" is the trade's word, not the app's (round fifty-eight; the accessibility review). -->
    <div class="ownrow"><label class="ownchk"><input id="f-own" type="checkbox" bind:checked={useOwnNumber} /> Use my own number</label> <label class="ownno"><span class="eyebrow">Your plant number</span><input id="f-own-no" type="text" maxlength={PLANT_NUMBER_MAX} bind:value={ownNumber} placeholder="e.g. 2019-0147" disabled={!useOwnNumber} aria-invalid={ownTaken || !!ownBad} aria-describedby={ownTaken ? 'f-own-taken' : ownBad ? 'f-own-bad' : undefined} /></label></div>
    <!-- Every plant that holds the number, never one picked by load order; a number held only by a removed plant names it and links its own page, never /plants/undefined (round sixty-two; A35). -->
    {#if ownBad && !ownTaken}<p class="bad small" id="f-own-bad" role="alert">This number cannot be used: {ownBad}.</p>{/if}
    {#if ownTaken}{@const sharers = collection.withNumber('accession', ownNumber.trim()) as Accession[]}{@const gone = sharers.length ? undefined : collection.removedAccession(ownNumber.trim())}<p class="bad small" id="f-own-taken" role="alert">{ownNumber.trim()} is already used by {#each sharers as a, i (a.id)}{i ? (i === sharers.length - 1 ? ' and ' : ', ') : ''}<a href="/plants/{a.id}">{plantLabel(a)}</a>{/each}{#if !sharers.length}{#if gone}<a href="/plants/{gone.id}">{plantLabel(gone)}</a>, a plant you removed{:else}a plant no longer here{/if}{/if}. A number is never reused; pick another.</p>{/if}
  </details>
  </div>

  <!-- Pinned on a phone, so Add is under the thumb however long the form; "Add as typed" is the second press for a name the reference does not know (round forty-nine, 3). -->
  <!-- Add is first in the markup, so Enter (the phone's Go) is Add, not "Save and add another"; the order on screen is set by CSS (round fifty-one, 4). -->
  <!-- The second press keeps the count in its words: "Add as typed" read as one plant when ten were asked for, and growers set the count back to one (round fifty-eight; the grower review). -->
  <!-- data-cover: a bar pinned over the page's foot, which the species list stops above (round eighty-five; outside review A16b). -->
  <!-- Round 181 (75.10): where the plant is kept, said above the form's buttons: under the heading it pushed the name
       field down a line, and on a short phone screen with the keyboard up the list of names had no room left (r85k 6). -->
  <p class="small muted" id="add-device">{keepWords(sync.configured)}{#if !sync.configured}{' '}<a href="/backup">Open Backup</a>.{/if} No account is needed (<a href="/about/privacy">what the site knows</a>).</p>
  <div class="actions sticky" class:loose={actsLoose} bind:this={actsEl} data-cover="bottom">
    <span class="sr" role="status">{addStatus}</span>
    <button class="btn pri add" type="submit" onclick={() => (addAnother = false)} disabled={!formReady || busy || checking || saved || ownTaken || !!ownBad}>{checking ? 'Checking the name…' : busy ? 'Adding…' : nameArmed ? `Add${countN > 1 ? ` ${countN}` : ''} as typed` : `Add${countN > 1 ? ` ${countN} plants` : ''}`}</button>
    <a class="btn cancel" href="/plants">Cancel</a>
    <button class="btn another" type="submit" onclick={() => (addAnother = true)} disabled={!formReady || busy || checking || saved || ownTaken || !!ownBad} title="Add this plant and keep the form open for the next, with the space, date, source and provenance kept">Save and add another</button>
  </div>
</form>

<style>
  /* A message of what is missing, in the theme's colour for it (round 219). */
  .bad { color: var(--bad); }
  p.bad { margin: 4px 0 0; }
  .form { max-width: 720px; }
  .sheet { padding: 6px 17px 14px; margin-top: 12px; }
  .field { margin: 12px 0; display: block; }
  .field > span:first-child { display: block; font-size: var(--fs-xs); color: var(--ink3); font-weight: 700; margin-bottom: 5px; }
  .field > span:first-child .faint { text-transform: none; letter-spacing: 0; font-weight: 400; }
  .field input[type='text'], .field input[type='date'], .field input[type='number'], .field select, .field textarea { width: 100%; font: inherit; font-size: 0.875rem; padding: 9px 12px; border: 1px solid var(--rule); border-radius: var(--r); background: var(--card); color: var(--ink); }
  /* The day and "Today" beside it on one line (round 380). */
  .flab { display: block; font-size: var(--fs-xs); color: var(--ink3); font-weight: 700; margin-bottom: 5px; }
  .acqrow { display: flex; gap: 8px; align-items: stretch; }
  .acqrow input { flex: 1; min-width: 0; }
  .acqrow .btn { flex: none; min-height: var(--tap); }
  .field input:focus, .field select:focus, .field textarea:focus { border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-soft); } /* the theme's outline stays: "outline: 0" left only the caret in forced colours (round sixty; the accessibility review, 4) */
  .field .small { display: block; margin-top: 4px; font-size: var(--fs-sm); }
  .two { display: grid; grid-template-columns: 1fr 1fr; gap: 0 16px; align-items: start; }
  .actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 14px; flex-wrap: wrap; }
  .moredetails, .medfold { margin-top: 8px; }
  .namehelp { margin: -6px 0 6px; }
  .namehelp > summary { font-size: var(--fs-md); display: flex; align-items: center; }
  .namehelp p { margin: 2px 0 6px; }
  .moredetails > summary, .medfold > summary { cursor: pointer; font-size: var(--fs-md); padding: 8px 0; }
  .actions.sticky .cancel { order: 1; } .actions.sticky .another { order: 2; } .actions.sticky .add { order: 3; }
  @media (max-width: 640px) { .actions.sticky .btn { min-height: 44px; } } /* the pinned bar is the thumb's target: 44px, as the grower review asks of every tap (round fifty-eight; the grower review) */
  @media (max-width: 700px) { .actions.sticky { position: sticky; bottom: calc(56px + env(safe-area-inset-bottom)); background: color-mix(in srgb, var(--bg) 92%, transparent); backdrop-filter: blur(8px); padding: 10px 0; margin: 8px 0 0; z-index: 5; } }
  .actions.sticky.loose { position: static; }
  .own { margin-top: 8px; }
  .own summary, .ownmother summary { cursor: pointer; font-size: var(--fs-md); }
  .ownmother { margin-top: 8px; }
  .ownrow { display: flex; align-items: flex-end; gap: 8px 14px; margin-top: 8px; flex-wrap: wrap; }
  /* The box and its words, and the number with its small name over it (round fifty-eight; the accessibility review). */
  .ownchk { display: inline-flex; align-items: center; gap: 8px; min-height: var(--tap); font-size: var(--fs-md); }
  .ownno { display: grid; gap: 3px; flex: 1 1 200px; }
  .ownrow.mother > :global(.pc) { flex: 2 1 240px; }
  .ownrow select { width: 100%; font: inherit; font-size: var(--fs-md); padding: 8px 11px; min-height: var(--tap); border: 1px solid var(--rule); border-radius: var(--r); background: var(--card); color: var(--ink); }
  .ownrow input[type='text'] { width: 100%; font: inherit; font-size: var(--fs-md); padding: 8px 11px; border: 1px solid var(--rule); border-radius: var(--r); background: var(--card); color: var(--ink); }
  .three { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 0 16px; align-items: start; }
  @media (max-width: 520px) { .two { grid-template-columns: 1fr; } .three { grid-template-columns: 1fr 1fr; } }
  /* Round eighty-seven, stage-3 integration (DESIGN-87: data looks like data, no chips): a number as plain figures. */
  .accno { background: none; padding: 0; border-radius: 0; font-variant-numeric: tabular-nums lining-nums; }
  /* The "…" at the start of the number's held room. */
  .accno.pending { position: relative; }
  .accno.pending .dots { position: absolute; left: 0; top: 0; }
  .accno.pending .room { visibility: hidden; }
  .medsum { color: var(--ink2); }
  .medlast { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 10px 0 12px; }
  .thenrep { background: var(--accent-soft); border-radius: var(--r-sm); padding: 8px 12px; margin: 0 0 10px; }
</style>
