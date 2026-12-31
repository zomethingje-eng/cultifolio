<script lang="ts">
  import { hemisphereAsk, plantsToLook } from '$lib/ui/grow/my-plants-head';
  import { listReadLine, LIST_SOURCES } from '$lib/ui/ref/source-line';
  import { spanOf, sheetReadRow } from '$dossier/read-day';
  /**
   * The Today tab (round fifty-three, 3): the nights ahead first, then what needs you, place by place in walking order,
   * with a watering can in the other hand. The front page keeps its short lines; this is the long form. A plant with
   * no watering recorded is said apart from one not watered for three weeks: the first is a record without lines, the
   * second a plant; and a place's "Water all here" writes one line per plant, dated today, with Undo.
   */
  import NotChecked from '$lib/ui/NotChecked.svelte';
  import DeskLine from '$lib/growers/DeskLine.svelte';
  import { units } from '$lib/ui/units.svelte';
  import { getForecast, forecastRefusal } from '$lib/weather/client';
  import { site, readerLat } from '$lib/ui/site.svelte';
  import { plantHref } from '$lib/db/links';
  import PlantName from '$lib/ui/PlantName.svelte';
  import PlantWho from '$lib/ui/grow/PlantWho.svelte'; // round 378: the name first, the number after it
  import { everyday } from '$lib/ui/grow/everyday.svelte';
  import { prefs } from '$lib/ui/prefs.svelte';
  import PhotoImg from '$lib/ui/PhotoImg.svelte';
  import HeldNote from '$lib/ui/HeldNote.svelte';
  import { knownName, plantLabel } from '$lib/ui/plant-label';
  import { rhythmWords, restWords, dayWords, addedWords, type Rhythm } from '$lib/ui/today-words';
  import { seasonOf, restReason } from '$core/season';
  import { frost } from '$lib/ui/frost.svelte';
  import { temp, tempUnit, rainUnit, tempN, rainN, ruleRain } from '$core/units';
  import { onMount, tick } from 'svelte';
  import PageHead from '$lib/ui/PageHead.svelte';
  import Today from '$lib/ui/Today.svelte';
  // Each by its own path, not the barrel, which carries every grower component into this page (round sixty-one; the accessibility review, 3).
  import Firsts from '$lib/ui/grow/Firsts.svelte'; // round sixty, agent F: firsts in Also today, the watering calendar
  import FloweredBefore from '$lib/ui/grow/FloweredBefore.svelte'; // round eighty-seven, F8: flowered this week in past years
  import NameChanges from '$lib/ui/grow/NameChanges.svelte'; // round 145: names Kew changed under the grower's plants
  import FrostPlants from '$lib/ui/grow/FrostPlants.svelte'; // round 179: plants beside the forecast, the bar put away (74.2)
  import HabitatMonths from '$lib/ui/grow/HabitatMonths.svelte';
  import HemiChoice from '$lib/ui/HemiChoice.svelte';
  import NoRhythm from '$lib/ui/grow/NoRhythm.svelte'; // round 365: no rhythm set, said as that
  import DayOne from '$lib/ui/grow/DayOne.svelte'; // round 179: day one's list that ends (74.6) // round 179: this month at the plants' habitats (74, mock 7)
  import CalendarExport from '$lib/ui/grow/CalendarExport.svelte';
  import { collection } from '$lib/db/open';
  import { accNo, kindOf, type Accession, type Location } from '$lib/db/types';
  import { daysBetween, localDate } from '$core/dates';
  import { wateredHere, type Watered } from '$lib/ui/watered.svelte';
  import { toast } from '$lib/ui/toast.svelte';
  import { today as day } from '$lib/ui/day.svelte';
  import { entriesFor, sheetsOr, isUnreached, waitLeft, type Sheet, type Unreached } from '$lib/ui/index.svelte';
  import { unreachedClause, againWords } from '$lib/ui/reach-words';
  import { alertsUnchecked, alertsWhy } from '$lib/ui/alert-words';
  import { growingYear } from '$core/sheet';
  import { outsideGrow } from '$core/runs';
  import { speciesSlug } from '$core/names';
  import { PAGE_IN_DEMO } from '$lib/db/demo';
  // An empty collection's Today offers the example collection under its own empty state; nothing opens it by itself (round seventy-four).
  import ExampleOffer from '$lib/ui/grow/ExampleOffer.svelte';
  import { addLeavesExample, example } from '$lib/ui/grow/example.svelte';
  import { frame } from '$lib/ui/frame.svelte';
  import { backupReminder } from '$lib/ui/backup-reminder.svelte';
  import { onDestroy } from 'svelte';
  import TownSearch from '$lib/ui/TownSearch.svelte';
  import { LOCATION_WHY } from '$lib/weather/place';
  import type { Forecast, Alert } from '$lib/weather/forecast';
  import { lowIsOver } from '$lib/weather/low-over';
  type Payload = { lat: number; lon: number; forecast: Forecast; alerts: Alert[]; alertsStatus: string; risk: { level: string; text: string }; attribution: string[] };
  let data = $state<Payload | null>(null);
  /** The forecast's nights still to come. Read when the page is drawn and as its forecast is read again, as the bar's are. */
  /** Round 442: the forecast's highest day, and whether a plant's habitat is listed under it (FrostPlants reads the sheets on the device). */
  const hottest = $derived(data?.forecast.days.filter((d) => d.date >= today && Number.isFinite(d.tmax)).reduce<{ date: string; tmax: number } | null>((b, d) => (b && b.tmax >= d.tmax ? b : d), null) ?? null);
  let hot = $state(false);
  const hotLine = $derived(hot && hottest ? ` Hottest ${temp(hottest.tmax, units.current, 1)} on ${new Date(`${hottest.date}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' })}.` : '');
  const nightsAhead = $derived(data?.forecast.days.filter((d) => !lowIsOver(d, nowMs)) ?? []);
  let err = $state('');
  let busy = $state(false);

  /** The full forecast follows the watch: when the watch reads again (a timer, a return to the tab), this card reads the same answer, so the card and the bar never disagree (round fifty-five, 5; the first reviewer's finding 4). An answer to an earlier read publishes nothing. */
  let loadGen = 0;
  $effect(() => {
    void frost.readAt;
    const s = site.current;
    if (s) void load(s.lat, s.lon);
  });
  async function load(la: number, lo: number) {
    const gen = ++loadGen;
    busy = true; err = '';
    try {
      const r = await getForecast<Payload>(la, lo, units.current);
      if (gen !== loadGen) return;
      if (!r.ok && r.status === 400) {
        // The one refusal with a reason worth repeating: the coordinates themselves.
        err = 'Latitude is −90 to 90 and longitude −180 to 180; check the figures.';
        return;
      }
      if (!r.ok) { err = forecastRefusal(r); data = null; return; }
      data = r.body;
    } catch {
      // Whatever went wrong, the page says the check did not happen: never a status code, never that the nights are clear.
      if (gen === loadGen) { err = forecastRefusal(null); data = null; }
    }
    finally { if (gen === loadGen) busy = false; }
  }
  /** The site from the device's own location, rounded as Settings rounds it (round sixty-two; as the front page's line does since round forty-nine). */
  let locating = $state(false);
  let townOpen = $state(false); // round 274b: "Or find a town" opens the town search in the frost card
  let locateMsg = $state('');
  function locate() {
    if (locating) return;
    if (typeof navigator === 'undefined' || !navigator.geolocation) { locateMsg = 'This browser has no location service. Set your location in Settings.'; return; }
    locating = true; locateMsg = '';
    navigator.geolocation.getCurrentPosition(
      (p) => { site.set({ lat: +p.coords.latitude.toFixed(3), lon: +p.coords.longitude.toFixed(3) }); locating = false; void frost.check(true); },
      (e) => { locating = false; locateMsg = e.message; },
      { timeout: 10000 }
    );
  }
  const watched = $derived(collection.locations.filter((l) => { const c = collection.conditions(l.id); return c.lat != null && c.lon != null && c.indoor !== true && (l.lat != null || !l.parentId); }));
  onMount(() => {
    collection.load();
    site.load();
    void frost.check();
  });

  /* ---- by place, in walking order ---- */
  const growing = $derived(collection.ready ? collection.accessions.filter((a) => a.status === 'growing') : []);
  const due = $derived(new Set(collection.ready ? collection.due.map((a) => a.id) : []));
  // The day from the shared store, which follows the calendar while the page stays open: a reading taken once dated the
  // morning's work yesterday on a page left open overnight (round fifty-four, 4; the first reviewer's finding 2).
  const today = $derived(day.current);
  onMount(() => day.start());
  type Stop = { key: string; place: Location | null; depth: number; overdue: Accession[]; unknown: Accession[]; ahead: Accession[]; resting: Accession[]; restRain: Accession[]; restCool: Accession[]; unseen: Accession[]; noRhythm: Accession[]; keptDry: number; ownRest: Array<{ why: string; plants: Accession[] }>; n: number; watered: Watered | null };
  /** The species in their habitat's dry season now, by the sheets the front page reads too (round fifty-four, 4; the second reviewer's finding 23). Until the sheets have answered (or failed), the Water buttons wait: a button whose count changes as the sheets arrive moves under a reading eye (round fifty-five, 5). */
  let sheets = $state<Map<string, Sheet> | null>(null);
  const sheetsLine = $derived(sheets ? listReadLine(LIST_SOURCES, spanOf([...sheets.values()].map(sheetReadRow))) : null);
  let sheetsSettled = $state(false);
  /** The sheets have answered once: the stops are drawn from then on, and a later re-read (a watering changed what is due) only holds the buttons, so a stop never vanishes under focus (round sixty-one). */
  let sheetsOnce = $state(false);
  /**
   * Round 318 (the layout-shift audit's second pass): day one's list (DayOne) is drawn once the last backup's reading
   * (`backupReminder.since`, read by GrowLayer after the collection opens) is in, and it stands under the stops; drawn after
   * "How Today decides" and the frost watch, it pushed them down 157 px at 390. Those two (and the footer) now wait for that
   * reading as well, to a ceiling (SINCE_CEILING_MS, measured: see docs/REVIEW-ROUND-318.md). A reading that fails ends the
   * wait as an answer does (`sinceFailed`), so the frost watch is never held by it. Where the ceiling comes first, day one's
   * list is drawn at the page's foot for that visit, where its arrival moves nothing above it.
   */
  const SINCE_CEILING_MS = 600; // measured: at most 388 ms in 40 loads, 421 plants at CPU x4 (docs/REVIEW-ROUND-318.md)
  let dayOneAt = $state<'inline' | 'foot' | null>(null);
  $effect(() => {
    if (dayOneAt || !collection.ready || !growing.length) return;
    if (backupReminder.since !== undefined || backupReminder.sinceFailed) { dayOneAt = 'inline'; return; }
    const t = setTimeout(() => { if (!dayOneAt) dayOneAt = 'foot'; }, SINCE_CEILING_MS);
    return () => clearTimeout(t);
  });
  /** The sections under the stops wait for day one's place: decided, or no plant growing (no list to draw). */
  const dayOnePlaced = $derived(!growing.length || dayOneAt !== null);
  // The footer waits until the stops and the sections under them are drawn (round eighty-four; P2): under "Reading the
  // species sheets…" it stood in view, and the stops pushed it off.
  const releaseFooter = frame.hold();
  onDestroy(releaseFooter);
  $effect(() => { if (collection.ready && (!growing.length || stopsReady) && dayOnePlaced && !example.entering && !(example.seeding && !growing.length)) releaseFooter(); });
  /**
   * Round 378 (Design's reply 14, 8): the everyday names the index gives the plants with none of their grower's own, asked
   * beside the sheets and by hash group too. The stops wait for them 0.4 s past the sheets, never longer: a name that came
   * after would add a line to a row in view, so it is left for the next visit.
   */
  let namesIn = $state(false);
  const stopsReady = $derived(sheetsOnce && namesIn);
  let namesAsked = false;
  $effect(() => {
    if (namesAsked || !collection.ready || !growing.length || !prefs.loaded) return;
    namesAsked = true;
    const slugs = PAGE_IN_DEMO || prefs.numberFirst || prefs.botanicalFirst ? [] : [...new Set(growing.filter((a) => !knownName(a)).map((a) => speciesSlug(a.taxonName)))];
    if (!slugs.length) { namesIn = true; return; }
    void entriesFor(slugs).then((m) => { if (m && !namesIn) everyday.keep(m); }, () => undefined).finally(() => { namesIn = true; });
  });
  $effect(() => {
    if (!sheetsOnce || namesIn) return;
    const t = setTimeout(() => (namesIn = true), 400);
    return () => clearTimeout(t);
  });
  /** The species whose sheets were asked for and answered: a watering that only shrinks what is due asks again for nothing, so the stops' buttons do not wait on every tap (round sixty-one). A request that failed leaves its species unasked, so the next look, or "Check again", asks again (round sixty-two; the outside review's A6). */
  let sheetsAsked = new Set<string>();
  /**
   * The sheets did not answer (refused, unreachable, or still running at SHEETS_WAIT_MS): no plant is set apart for its
   * habitat's rest, and each stop says the resting months were not checked, never that none is resting (round sixty-two;
   * rule 2; the grower review, 1, the accessibility review, 2, the outside review's A6).
   */
  let sheetsFailed = $state(false);
  /** Why the sheets gave no answer, so a refusal or a limit is said as one, not as silence (round sixty-seven; triage-66 S8, IND-7). */
  let sheetsWhy = $state<Unreached | null>(null);
  /** The clock for "Check again" while a Retry-After runs: ticks each second only then (round sixty-seven; triage-66 S8). */
  let nowMs = $state(Date.now());
  const sheetsWait = $derived(waitLeft(sheetsWhy, nowMs));
  $effect(() => {
    if (!sheetsWhy?.retryAfter) return;
    const t = setInterval(() => { nowMs = Date.now(); if (!waitLeft(sheetsWhy, nowMs)) clearInterval(t); }, 1000);
    return () => clearInterval(t);
  });
  /** "Check again", only once the server's Retry-After is over: asked sooner, it was refused again at once (R45-11). */
  function checkAgain() {
    if (!sheetsSettled || waitLeft(sheetsWhy)) return;
    sheetsTry++;
  }
  const sheetsClause = $derived(sheetsWhy ? unreachedClause(sheetsWhy, 'the species pages', nowMs) : 'the species pages did not answer');
  /** A first read still running after five seconds says so: "Reading…" for ten or twenty seconds read as a page that had stopped (round sixty-two; the accessibility review, 2). */
  let sheetsSlow = $state(false);
  /** How long a read is waited for before it is taken as not answered: past the reference's own ten-second limit, so this only catches a read that limit did not end (round sixty-two). */
  const SHEETS_WAIT_MS = 15_000;
  /** "Check again": a new read of the sheets that did not answer. */
  let sheetsTry = $state(0);
  let sheetsGen = 0;
  $effect(() => {
    void sheetsTry;
    const slugs = [...new Set(growing.filter((a) => due.has(a.id) && kindOf(a) === 'species').map((a) => speciesSlug(a.taxonName)))];
    const open = collection.ready;
    if (!slugs.length) { sheets = null; sheetsSettled = true; sheetsFailed = false; if (open) sheetsOnce = true; return; }
    if (slugs.every((x) => sheetsAsked.has(x))) { sheetsSettled = true; sheetsOnce = true; return; }
    sheetsSettled = false;
    const gen = ++sheetsGen;
    let done = false;
    const slow = setTimeout(() => { if (!done && gen === sheetsGen) sheetsSlow = true; }, 5_000);
    const settle = (m: Map<string, Sheet> | Unreached | null) => {
      if (done || gen !== sheetsGen) return; // a read overtaken by a newer one, or one already taken as not answered
      done = true;
      holdFocus();
      clearTimeout(slow); clearTimeout(cap);
      if (m && !isUnreached(m)) { slugs.forEach((x) => sheetsAsked.add(x)); sheets = m; sheetsFailed = false; sheetsWhy = null; }
      else { sheetsFailed = true; sheetsWhy = m ?? null; nowMs = Date.now(); } // the slugs stay unasked: the next look asks again (round sixty-two; A6)
      sheetsSlow = false; sheetsSettled = true; sheetsOnce = true;
    };
    const cap = setTimeout(() => settle(null), SHEETS_WAIT_MS);
    void sheetsOr(slugs).then(settle, () => settle(null));
  });
  /**
   * "Check again" sits in the line it takes away: when the sheets answer, focus on it goes to its stop's heading (else the
   * section's), as a pruned done row's does, not to the top of the page (round sixty-two; the verification review's grower 5).
   */
  function holdFocus() {
    const at = document.activeElement as HTMLElement | null;
    const key = at?.closest?.('.restnc') ? at.closest<HTMLElement>('li.stop')?.id : null;
    if (!key) return;
    void tick().then(() => {
      if (at?.isConnected && document.activeElement === at) return;
      (document.getElementById(key)?.querySelector<HTMLElement>('h3') ?? document.getElementById('water-h'))?.focus();
    });
  }
  /** Whether a stop has a plant whose resting months the sheets would have read: a due species, not a cross or a cultivar of none. */
  const restUnread = (s: Stop) => sheetsFailed && [...s.overdue, ...s.unknown].some((a) => kindOf(a) === 'species');
  /**
   * Which rule of the species sheet puts this month outside the plant's growing months, if one does: the rain rule (a
   * rainy season, and this month is not in it), or, under 120 mm of rain a year, the temperature rule (the cooler six
   * months, and this month is not among them). The two are worded apart: a fog-belt cactus has no rainy season to be
   * outside of, and its species page says so (round fifty-nine). Null when the plant is not resting by either.
   */
  const restRule = (a: Accession): 'rain' | 'cool' | 'ask' | null => {
    // A plant whose growing season the grower set or confirmed follows its own months, not the sheet's reading (round
    // eighty-seven, t3; plan F7): outside its rest months it is watered as any plant is.
    if (!sheets || kindOf(a) !== 'species' || seasonOf(a)) return null;
    const sh = sheets.get(speciesSlug(a.taxonName));
    if (!sh || sh.climate.status !== 'ok') return null;
    const year = growingYear(sh.climate.months, sh.habitatLat);
    if (!year || year.none || year.grow === 'even' || year.frozen) return null;
    // The reader's hemisphere as the species page and the labels read it: the site, else the first place with coordinates (round sixty; the self-review's 10).
    const outside = outsideGrow(year, readerLat(collection.locations), Number(today.slice(5, 7)));
    return outside == null ? 'ask' : !outside ? null : year.fog ? 'cool' : 'rain';
  };
  const isResting = (a: Accession) => { const r = restRule(a); return r === 'rain' || r === 'cool'; };
  /** Due plants whose habitat's dry months turn on a hemisphere nobody has said (round 380): none is set apart, and the page asks. */
  const restAsks = $derived.by(() => (collection.ready ? stops.reduce((n, s) => n + [...s.overdue, ...s.unknown].filter((a) => restRule(a) === 'ask').length, 0) : 0));
  const hemiSaid = () => void tick().then(() => document.getElementById('water-h')?.focus());
  const byNo = (a: Accession, b: Accession) => accNo(a).localeCompare(accNo(b)); // the order of the labels on the bench
  /** The places with work: a stop listed only for a dry-month rule, a watering dated ahead or a done row is not one (round fifty-nine). */
  const hasWork = (s: Stop) => !!(s.overdue.length || s.unknown.length || s.resting.length || s.unseen.length);
  /** The places as a walk through the tree, each with what needs doing there; a place with nothing to do is not a stop, unless it was watered from here just now. Plants with no place come last. */
  const stops = $derived.by(() => {
    if (!collection.ready) return [] as Stop[];
    void wateredHere.map;
    const out: Stop[] = [];
    const byPlace = new Map<string | null, Accession[]>();
    for (const a of growing) { const k = a.locationId && collection.location(a.locationId) ? collection.placeOf(a.locationId) : null; (byPlace.get(k) ?? byPlace.set(k, []).get(k)!).push(a); }
    const stop = (place: Location | null, depth: number) => {
      const key = place?.id ?? 'none';
      const here = (byPlace.get(place?.id ?? null) ?? []).sort(byNo);
      const dry = here.filter((a) => due.has(a.id));
      // Said apart: not for three weeks; never, by the record; dry on purpose, in the habitat's rest. A watering dated
      // ahead of today is not due (one reading of it everywhere, round fifty-five, 5) and is said as a fact, with no button.
      const ahead = here.filter((a) => collection.wateringAhead(a.id));
      const resting = dry.filter(isResting);
      const active = dry.filter((a) => !isResting(a));
      const unknown = active.filter((a) => !collection.lastWatered(a.id));
      const overdue = active.filter((a) => collection.lastWatered(a.id));
      // Once per stop (round fifty-eight): a plant listed to water is not listed again as unseen; and the ninety days speak
      // only in a place that has been audited (the collection's one reading, `unseenWhy`).
      const listed = new Set([...overdue, ...unknown, ...resting].map((a) => a.id));
      const unseen = here.filter((a) => !listed.has(a.id) && collection.unseenWhy(a.id));
      // No rhythm set (round 175; the review hand-off's 66.2): never due, listed by the days since watering, longest first, as a fact.
      const noRhythmHere = new Set(here.map((a) => a.id));
      const noRhythm = collection.noRhythm.filter((a) => noRhythmHere.has(a.id));
      const watered = wateredHere.get(key);
      // Kept dry this month by the place's own rule: one quiet line, not a warning per plant (round fifty-eight).
      const keptDry = here.filter((a) => collection.placeDry(a)).length;
      // Resting by its own growing season, set or confirmed on the plant (round eighty-seven, t3; plan F7): no Water
      // button, and one line a reason saying why, the plants under it. A plant its space keeps dry is counted there.
      const ownRest = new Map<string, Accession[]>();
      for (const a of here) { if (collection.placeDry(a)) continue; const r = collection.resting(a); if (!r) continue; const why = restReason(r); (ownRest.get(why) ?? ownRest.set(why, []).get(why)!).push(a); }
      const rests = [...ownRest].map(([why, plants]) => ({ why, plants }));
      if (here.length || watered) out.push({ key, place, depth, overdue, unknown, ahead, resting, restRain: resting.filter((a) => restRule(a) === 'rain'), restCool: resting.filter((a) => restRule(a) === 'cool'), unseen, noRhythm, keptDry, ownRest: rests, n: place ? collection.plantsAt(place.id).filter((a) => a.status === 'growing').length : here.length, watered });
    };
    const walk = (parent: string | null, depth: number) => {
      for (const l of collection.children(parent)) { stop(l, depth); walk(l.id, depth + 1); }
    };
    walk(null, 0);
    stop(null, 0);
    // Round 120 (MYPLANTS 28): the spaces with something to look at first, in walking order; the rest after, in walking order.
    return [...out.filter((x) => hasWork(x) || x.watered), ...out.filter((x) => !hasWork(x) && !x.watered)];
  });
  /** Plants that need something, each counted once whatever it needs (round fifty-four, 4); a watering dated ahead is not a need. */
  const todo = $derived(new Set(stops.flatMap((s) => [...s.overdue, ...s.unknown, ...s.resting, ...s.unseen].map((a) => a.id))).size);
  const workPlaces = $derived(stops.filter((s) => s.place && hasWork(s)).length);
  const workNoPlace = $derived(stops.some((s) => !s.place && hasWork(s)));
  const across = $derived(workPlaces ? `across ${workPlaces} ${workPlaces === 1 ? 'space' : 'spaces'}${workNoPlace ? ' and among the plants with no space' : ''}` : workNoPlace ? 'among the plants with no space' : '');
  // Counted to the day store's date, the one the page shows and the taps write, so a page open across midnight says the same day throughout (round fifty-eight).
  const days = (a: Accession) => { const w = collection.lastWatered(a.id); return daysBetween(w ?? collection.madeOn('accession', a.id) ?? a.acquired ?? today, today); };
  /** "watered 12 days ago", or, with none recorded, "added 12 d ago, no watering yet": a fact, no rhythm in it (round 175). */
  const sinceWords = (a: Accession) => { const n = days(a); return collection.lastWatered(a.id) ? (n <= 0 ? 'watered today' : `watered ${n === 1 ? '1 day' : `${n} days`} ago`) : addedWords(n); };
  /** Plants a grower unticked on a stop: left out of its Water button (round fifty-eight; the grower review). Per page visit. */
  let skipped = $state(new Set<string>());
  /**
   * Round 120 (MYPLANTS 28): a space's plants to look at, one list. A plant past its rhythm, or with no watering recorded,
   * opens ticked; one listed only for a look (its habitat's dry season, or unseen) opens unticked: today's "water only if
   * you want to" in one list. A tick is a watering; no tick is "looked at, left dry".
   */
  type Look = { a: Accession; why: 'past' | 'none' | 'rain' | 'cool' | 'unseen'; tick: boolean };
  const looks = (s: Stop): Look[] => [
    ...s.overdue.map((a) => ({ a, why: 'past' as const, tick: true })),
    ...s.unknown.map((a) => ({ a, why: 'none' as const, tick: true })),
    ...s.restRain.map((a) => ({ a, why: 'rain' as const, tick: false })),
    ...s.restCool.map((a) => ({ a, why: 'cool' as const, tick: false })),
    ...s.unseen.map((a) => ({ a, why: 'unseen' as const, tick: false }))
  ];
  /** The grower's own ticks, over each plant's default, for this visit. */
  let ticks = $state(new Map<string, boolean>());
  /**
   * Round 261 (the outside hand-off's 102, board 20; rule 2): a plant the grower did not get to is skipped, and Done writes
   * nothing for it, so it is not recorded as looked at; it stays on Today. Held on this device for the day
   * (`cultifolio.todaySkips`: the day and the plants' ids), so a reload keeps it and the next day starts clean; not part of
   * the collection, never synced, never in a backup.
   */
  const SKIPS_KEY = 'cultifolio.todaySkips';
  let skipState = $state<{ d: string; ids: Set<string> }>({ d: '', ids: new Set() });
  const skipsNow = $derived(skipState.d === today ? skipState.ids : new Set<string>());
  onMount(() => {
    try {
      const v = JSON.parse(localStorage.getItem(SKIPS_KEY) ?? 'null') as { d?: unknown; ids?: unknown } | null;
      if (v && v.d === day.current && Array.isArray(v.ids)) skipState = { d: v.d, ids: new Set(v.ids.filter((x): x is string => typeof x === 'string')) };
      else localStorage.removeItem(SKIPS_KEY);
    } catch { /* none held */ }
  });
  const setSkip = (id: string, on: boolean) => {
    const n = new Set(skipsNow);
    if (on) n.add(id); else n.delete(id);
    skipState = { d: today, ids: n };
    if (on) { const t = new Map(ticks); t.set(id, false); ticks = t; }
    try { if (n.size) localStorage.setItem(SKIPS_KEY, JSON.stringify({ d: today, ids: [...n] })); else localStorage.removeItem(SKIPS_KEY); } catch { /* held for this page only */ }
  };
  const isTicked = (l: Look) => !skipsNow.has(l.a.id) && (ticks.get(l.a.id) ?? l.tick);
  /** Ticking a skipped plant un-skips it. */
  const setTick = (id: string, on: boolean) => { if (on && skipsNow.has(id)) setSkip(id, false); const n = new Map(ticks); n.set(id, on); ticks = n; };
  /** A space's plants still to look at: after its Done, those Done wrote nothing for (skipped), as they were before the round. */
  const shown = (s: Stop): Look[] => { const w = s.watered; return w ? looks(s).filter((l) => !w.plants.some((p) => p.id === l.a.id)) : looks(s); };
  /** What Done writes for: every plant listed but the skipped ones. */
  const toRecord = (s: Stop): Look[] => shown(s).filter((l) => !skipsNow.has(l.a.id));
  /** "Done · 1 watered, 1 left dry": the words follow the ticks, and count only what will be written. */
  const doneWords = (ls: Look[]) => { const w = ls.filter(isTicked).length, d = ls.length - w; return [w ? `${w} watered` : '', d ? `${d} left dry` : ''].filter(Boolean).join(', '); };
  /** Why a plant is listed, in a grower's words; "You have watered it about every N days" where the log holds three gaps. */
  const reasonOf = (l: Look): string => {
    const base = l.why === 'past' ? `${rhythmWords([rhythmOf(l.a)])}: ${dayWords(days(l.a))} since its last watering.`
      : l.why === 'none' ? `No watering recorded: ${addedWords(days(l.a))}.`
      : l.why === 'rain' || l.why === 'cool' ? `${restWords(l.why, units.current)}. It is listed for a look, not for water.`
      : collection.unseenWhy(l.a.id) === 'missed' ? `Missed at the stock check of ${collection.missedAt(l.a.id)}.` : `Not seen since ${collection.lastSeen(l.a.id)}, ninety days and more since this space's stock check.`;
    const gap = collection.wateringGap(l.a.id);
    return gap ? `${base} You have watered it about every ${gap} days.` : base;
  };
  /** "watered 9 days ago · you set 7 days for this space" (round 175; mocks/7): the fact and the grower's own rhythm, named as theirs. */
  const pastWords = (l: Look, s: Stop) => { const r = rhythmOf(l.a); const whose = r.from === 'plant' ? 'this plant' : !r.from || r.from === s.place?.name ? 'this space' : r.from; return `${collection.lastWatered(l.a.id) ? sinceWords(l.a) : 'no watering recorded'} · you set ${r.days === 1 ? '1 day' : `${r.days} days`} for ${whose}`; };
  const shortWhy = (l: Look, s?: Stop) => (l.why === 'past' ? (s ? pastWords(l, s) : 'past the rhythm you set') : l.why === 'none' ? (s && rhythmOf(l.a).days ? pastWords(l, s) : 'no watering recorded') : l.why === 'unseen' ? (collection.unseenWhy(l.a.id) === 'missed' ? 'missed at the stock check' : 'not seen lately') : 'habitat dry season');
  /** The pill: what is to look at, else when the next plant here comes due, else nothing due. */
  const WEEKDAY = new Intl.DateTimeFormat('en-GB', { weekday: 'long', timeZone: 'UTC' });
  const pillOf = (s: Stop): string => {
    const n = shown(s).length;
    if (n) return `${n} to look at`;
    let best: number | null = null;
    for (const a of growing) {
      if ((s.place ? collection.placeOf(a.locationId ?? '') !== s.place.id : a.locationId && collection.location(a.locationId)) || collection.keptDry(a) || collection.wateringAhead(a.id)) continue;
      const r = collection.rhythm(a);
      if (r == null) continue; // no rhythm set: never "next due" (round 175)
      const dry = collection.leftDry(a);
      const left = Math.max(r - collection.careDays(a), dry ? dry.days - daysBetween(dry.d, today) : 0);
      if (left > 0 && (best == null || left < best)) best = left;
    }
    if (best == null) return s.noRhythm.length && !s.keptDry ? 'no rhythm set' : s.keptDry ? 'kept dry' : 'nothing due';
    if (best === 1) return 'next due tomorrow';
    if (best <= 6) { const [y, m, d] = today.split('-').map(Number); return `next due ${WEEKDAY.format(new Date(Date.UTC(y, m - 1, d + best)))}`; }
    return `next due in ${best} days`;
  };
  /** The one space open: the first with something to look at, until the grower opens another. */
  let openKey = $state<string | null | undefined>(undefined);
  const firstOpen = $derived(stops.find((x) => looks(x).length && !x.watered)?.key ?? null);
  const isOpen = (s: Stop) => (openKey === undefined ? firstOpen : openKey) === s.key;
  const toggleOpen = (s: Stop) => { openKey = isOpen(s) ? null : s.key; };
  /** Reasons opened, by plant. */
  let whyOpen = $state(new Set<string>());
  const toggleWhy = (id: string) => { const n = new Set(whyOpen); if (n.has(id)) n.delete(id); else n.add(id); whyOpen = n; };
  /**
   * Done records the space: a watering on each ticked plant, a "looked at, left dry" on each unticked one not skipped,
   * dated today, in one write; nothing for a skipped one (round 261). The space closes to one line with Undo, and the next space with something to look at opens.
   */
  async function doneHere(s: Stop) {
    const ls = toRecord(s);
    if (watering || !ls.length || !sheetsSettled) return;
    watering = s.key;
    try {
      const d = localDate();
      if (day.current !== d) day.current = d;
      const from = `from Today: ${s.place ? s.place.name : 'plants with no space'}`;
      const ids = await collection.addEventsIds(ls.map((l) => ({ acc: l.a.id, d, t: (isTicked(l) ? 'water' : 'dry') as 'water' | 'dry', note: from })));
      wateredHere.add(s.key, ids, ls.map((l) => ({ id: l.a.id, no: accNo(l.a), name: plantLabel(l.a), ...(isTicked(l) ? {} : { dry: true }) })), 0);
      const words = doneWords(ls);
      const i = stops.findIndex((x) => x.key === s.key);
      openKey = [...stops.slice(i + 1), ...stops.slice(0, i)].find((x) => looks(x).length && !wateredHere.get(x.key))?.key ?? null;
      await tick();
      document.querySelector<HTMLElement>(openKey ? `#stop-${CSS.escape(openKey)} .spacehead` : `#stop-${CSS.escape(s.key)} .row.done button`)?.focus();
      toast.show(`Done: ${words}.`);
    } finally {
      watering = null;
    }
  }
  const toggleSkip = (id: string) => { const n = new Set(skipped); if (n.has(id)) n.delete(id); else n.add(id); skipped = n; };
  const ticked = (s: Stop) => [...s.overdue, ...s.unknown].filter((a) => !skipped.has(a.id));
  const tickedOf = (list: Accession[]) => list.filter((a) => !skipped.has(a.id));
  /** "Water this one", "Water these 3": the button counts what is ticked. */
  const waterWords = (n: number) => (n === 1 ? 'Water this one' : `Water these ${n}`);
  /** Where each plant's rhythm comes from, for the row's words: its own figure, the place that sets it, or the default (round sixty; the grower review, 5). */
  const rhythmOf = (a: Accession): Rhythm => ({ days: collection.rhythm(a) ?? 0, from: typeof a.waterDays === 'number' && a.waterDays > 0 ? 'plant' : (a.locationId && collection.location(a.locationId) && collection.conditions(a.locationId).from.waterDays) || '' }); // listed past it only when one is set (round 175)
  /** Ticked plants still waiting anywhere on the stop: the done mark is said only when there are none, so it never stands over a row still to water (round sixty; the grower review, 4; the outside review's A37). */
  const tickedLeft = (s: Stop) => ticked(s).length + tickedOf(s.resting).length;
  /** Whether what was just watered on the stop includes plants of the head's own rows (past the rhythm, or none recorded), not only resting ones: the head's done mark speaks for those (round sixty; the grower review, 4). */
  const headWatered = (s: Stop) => !!s.watered?.plants.some((p) => { const a = collection.accession(p.id); return !!a && !isResting(a); });
  /**
   * Nothing due: which plant comes due next, and in how many days, so "All caught up" says when Today will next speak.
   * A plant kept dry this month, or with a watering dated ahead, is left out of the reckoning.
   */
  const nextDue = $derived.by(() => {
    let best: { a: Accession; days: number } | null = null;
    for (const a of growing) {
      const r = collection.rhythm(a);
      if (r == null || collection.keptDry(a) || collection.wateringAhead(a.id)) continue;
      const left = r - collection.careDays(a);
      if (left > 0 && (!best || left < best.days)) best = { a, days: left };
    }
    return best;
  });
  /** The first weeks: no watering recorded on any plant yet, so every plant is counted from the day it was added (round sixty; the grower review, 6). */
  const waterWaiting = $derived(!collection.ready || (growing.length > 0 && !stopsReady) || example.entering || (example.seeding && !growing.length));
  /** Whether a watering rhythm is set for any growing plant, on it or on its space: "All caught up" is said only then (round 365). */
  const anyRhythm = $derived(growing.some((a) => collection.rhythm(a) != null));
  const firstWeeks = $derived(growing.length > 0 && growing.every((a) => !collection.lastWatered(a.id)));
  let watering = $state<string | null>(null);
  /**
   * One line per plant given, dated today, as a place's "Water all" does. The stop keeps its place and its height: the
   * plants just watered stay on it as a done row with the stop's own Undo, so the stop below never slides under the
   * finger; and the toast says what was done without an Undo of its own, since it sits where the next stop's button was
   * (round fifty-five, 5; the first reviewer's findings 1 and 2).
   */
  async function waterHere(s: Stop, plants: Accession[]) {
    if (watering || !plants.length || !sheetsSettled) return; // the buttons say aria-disabled meanwhile, keeping keyboard focus (round sixty)
    watering = s.key;
    try {
      // The day at the tap, from the corrected clock: the day store looks once a minute, and a tap in the first minute after midnight took yesterday (round fifty-five, 5; both reviewers).
      const d = localDate();
      if (day.current !== d) day.current = d;
      const height = (document.getElementById(`stop-${s.key}`)?.getBoundingClientRect().height ?? 0);
      // The grower's own action, so a sighting of each plant, not an `auto` line (round fifty-eight).
      const ids = await collection.addEventsIds(plants.map((a) => ({ acc: a.id, d, t: 'water' as const, note: `from Today: ${s.place ? s.place.name : 'plants with no space'}` })));
      wateredHere.add(s.key, ids, plants.map((a) => ({ id: a.id, no: accNo(a), name: plantLabel(a) })), height);
      // The button gave way to the done row: focus goes to the row's Undo, else the stop's heading, before the toast is
      // raised, never to the page body (round sixty-one; the accessibility review, 2, still open from round fifty-nine).
      await tick();
      const stopEl = document.getElementById(`stop-${s.key}`);
      for (const sel of ['.row.done button', 'h3']) { const to = stopEl?.querySelector<HTMLElement>(sel); if (to) { to.focus(); break; } }
      toast.show(`Watered ${ids.length}.`); // short: the stop itself says what and offers Undo
    } finally {
      watering = null;
    }
  }
  /** The stop's Undo, in the done row only: one in the header sat where Water had been, so a second tap on Water undid it (round fifty-eight). The entry is let go only once the lines are gone, so a failed Undo can be tried again. */
  let undoing = $state<string | null>(null);
  async function undoHere(key: string) {
    const w = wateredHere.get(key);
    if (!w || undoing) return;
    undoing = key;
    try {
      await collection.removeEvents(w.ids);
      wateredHere.take(key);
      openKey = key; // round 120: the space opens again, its ticks as they were
      toast.show(`Undone: ${w.ids.length} ${w.plants.some((p) => p.dry) ? 'line' : 'watering line'}${w.ids.length === 1 ? '' : 's'} removed.`);
      // The Undo went with its row: focus goes to the stop's Water button, back for the plants, else a resting row's,
      // else the stop's heading, never to the page body. Each in turn: one querySelector over the list returned the
      // first in page order, which was always the heading (round sixty; the outside review's A35).
      await tick();
      const stopEl = document.getElementById(`stop-${key}`);
      for (const sel of ['button.doneall', '.spacehead', 'h3']) {
        const to = stopEl?.querySelector<HTMLElement>(sel);
        if (to) { to.focus(); break; }
      }
    } catch (err) {
      toast.show(`Not undone: ${err instanceof Error ? err.message : String(err)}. Try again.`);
    } finally {
      undoing = null;
    }
  }
  $effect(() => {
    const t = setInterval(() => void prune(), 30_000);
    return () => clearInterval(t);
  });
  /**
   * The done rows go after ten minutes. One that goes with focus on its Undo hands focus to its stop's heading, else the
   * section's, never to the page (round sixty-two; the outside review's A40: a keyboard user resting on Undo fell to <body>).
   */
  async function prune() {
    const at = document.activeElement as HTMLElement | null;
    const stopEl = at?.closest?.('.row.done') ? at.closest<HTMLElement>('li.stop') : null;
    wateredHere.prune();
    if (!stopEl) return;
    await tick();
    if (at?.isConnected && document.activeElement === at) return;
    const to = (stopEl.isConnected ? stopEl.querySelector<HTMLElement>('h3') : null) ?? document.getElementById('water-h');
    to?.focus();
  }
  /**
   * A row of chips draws its first 50, and says how many more: at 3,000 plants a stop drew about 2,000 chips, 18,200
   * elements and tasks of seconds (round sixty-one; the accessibility review, 15). The ones not drawn stay ticked, so the
   * button's count is still every plant ticked; "Show N more" draws them, to untick any.
   */
  const CHIPS = 50;
  let opened = $state(new Set<string>());
  /** "Show N more" goes with its own click: focus moves to the first chip it drew, its tick box or its link, so the next Tab is not back at the first stop (round sixty-two; the accessibility review, 5, the outside review's A37). */
  const openRow = async (k: string) => {
    const n = new Set(opened); n.add(k); opened = n;
    await tick();
    const chip = document.querySelector(`[data-row="${CSS.escape(k)}"]`)?.querySelectorAll(':scope > .chip, :scope > .look')[CHIPS] as HTMLElement | undefined; // a look row since round 120
    (chip?.matches('a') ? chip : chip?.querySelector<HTMLElement>('input, a'))?.focus();
  };
  const firstOf = <T,>(list: T[], k: string): T[] => (opened.has(k) || list.length <= CHIPS ? list : list.slice(0, CHIPS));
</script>

<!-- Each plant a chip with its full name (cultivar or cross) and a tick box inside a finger-sized label of its own,
     apart from the link: the 20 px box sat 6 px from the plant link, and a tap just off it opened the plant (round
     sixty; the grower review, 7; the accessibility review, 6; the outside review's A38). -->
{#snippet notes(s: Stop)}
{#if s.keptDry}
  <p class="row resting"><span class="lab">Kept dry this month by {s.place ? `${collection.conditions(s.place.id).from.dryMonths ?? s.place.name}'s` : 'its space\'s'} rule: {s.keptDry} plant{s.keptDry === 1 ? '' : 's'}, not counted as due</span></p>
{/if}
{#each s.ownRest as r, ri (r.why)}
  <p class="row resting ownrest" data-row="{s.key}-r{ri}"><span class="lab">Resting, not counted as due: {r.why}.</span> {#each firstOf(r.plants, `${s.key}-r${ri}`) as a (a.id)}<a class="chip" href={plantHref(a)}><PlantWho plant={a} /> <span class="muted">{collection.wateringWords(a)}</span></a>{/each}{@render more(r.plants, `${s.key}-r${ri}`, false)}</p>
{/each}
{#if s.noRhythm.length}
  <p class="row norhythm" data-row="{s.key}-n"><span class="lab">No watering rhythm set: longest since watering first, never counted as due</span> {#each firstOf(s.noRhythm, `${s.key}-n`) as a (a.id)}<a class="chip" href={plantHref(a)}><PlantWho plant={a} /> <span class="muted">{sinceWords(a)}</span></a>{/each}{@render more(s.noRhythm, `${s.key}-n`, false)}</p>
{/if}
{#if s.ahead.length}
  <p class="row ahead" data-row="{s.key}-a"><span class="lab">Watering dated ahead of today, so not counted as due</span> {#each firstOf(s.ahead, `${s.key}-a`) as a (a.id)}<a class="chip" href={plantHref(a)}><PlantWho plant={a} /> <span class="muted">dated {collection.wateringAhead(a.id)}</span></a>{/each}{@render more(s.ahead, `${s.key}-a`, false)}</p>
{/if}
{/snippet}

{#snippet more(list: unknown[], k: string, ticks: boolean)}
  {#if list.length > CHIPS && !opened.has(k)}<button class="linkish morechips" type="button" onclick={() => void openRow(k)}>Show {list.length - CHIPS} more{ticks ? ' (ticked)' : ''}</button>{/if}
{/snippet}


<svelte:head><title>Today · Cultifolio</title></svelte:head>

<div class="page">
  <PageHead title="Today" sub="What needs attention today, by space, then the coming nights." />
  <HeldNote />
  <DeskLine />

  <!-- What needs you first, the frost watch under it: at 390 px the first stop started 570 px down, after the frost card and a method paragraph (round sixty; the grower review, §3 and §4). -->
  <!-- While it waits, the section keeps most of a screen, so what is drawn under it (the footer) does not jump down when the stops arrive (round sixty-one; the accessibility review, 5). -->
  <section id="water" aria-labelledby="water-h" class:waiting={waterWaiting}>
    <div class="secrule"><h2 id="water-h" tabindex="-1">By space</h2><div class="line"></div></div>
    <!-- The stops wait for the species sheets as their buttons did: a stop drawn before them reflowed as its resting plants
         moved to their own row, and the page shifted under the reader (round sixty-one; the accessibility review, 5). -->
    {#if collection.failed}
      <!-- A browser that refuses the collection's storage is said, not left opening (round sixty-seven; triage-66 R10, R45-23). -->
      <div class="notice err" role="alert" id="today-failed">{collection.failed}</div>
    {:else if !collection.ready || (growing.length && !stopsReady)}
      <p class="small muted">{collection.ready ? (sheetsSlow ? 'Still reading the species pages…' : 'Reading the species pages…') : 'Opening the collection…'}</p>
    {:else if !growing.length}
      <!-- Today with no plants is one step to adding one (round 107; the first hand-off's round 7): the button, not a line of
           instructions. -->
      <ExampleOffer><div class="emptybox" id="today-empty"><p class="muted" style="margin: 0 0 10px">No growing plants yet.</p><a class="btn pri" id="today-add" href="/plants/new" onclick={(e) => addLeavesExample(e, '/plants/new')}>{collection.accessions.length ? 'Add a plant' : 'Add your first plant'}</a></div></ExampleOffer>
    {:else if !stops.length}<!-- every growing plant is under a stop since round 120, so this is not reached with a plant -->
      <!-- What is true: no record meets the checks; not that every plant was watered. The outcome first, the rule one tap away (round sixty; the grower review, §3). -->
      {#if anyRhythm}<p class="small" id="nothing"><b>All caught up.</b> Nothing is past a watering rhythm you set.{#if nextDue}{' '}The next to come due is <a href={plantHref(nextDue.a)}><PlantWho plant={nextDue.a} /></a>, in {nextDue.days === 1 ? '1 day' : `${nextDue.days} days`}.{/if}</p>{:else}<!-- the head above says it -->{/if}
      {#if firstWeeks}
        <!-- A new collection is quiet for its first weeks: say what will appear here and when, and how to start the count sooner (round sixty; the grower review, 6). -->
        <p class="small muted" id="first-weeks">No watering is recorded yet, so each plant is counted from the day it was added.{#if anyRhythm}{' '}Cultifolio sets no watering rhythm.{/if} Once a rhythm you set on a space or a plant has passed, the plant shows here to look at, with a tick and Done. So does a plant missed at a stock check. To start the count, press Water on a plant's page, or give "Last watered" when you add plants.</p>{#if !PAGE_IN_DEMO}{#if dayOneAt === 'inline'}<DayOne />{/if}{/if}
      {/if}
    {:else}
      <!-- Round 120 (MYPLANTS 28): spaces, not a list of plants. One line of how many have something to look at; each space
           one row in walking order, those to look at first; the one open shows its plants with a tick each and one Done. -->
      {#if !anyRhythm}<NoRhythm {growing} />{/if}
      <p class="small" id="today-count">{#if todo}<b>{plantsToLook(todo)}</b> in {workPlaces + (workNoPlace ? 1 : 0)} {workPlaces + (workNoPlace ? 1 : 0) === 1 ? 'space' : 'spaces'}, in your walking order.{:else if anyRhythm}Nothing to look at; your spaces, in your walking order.{:else}Your spaces, in your walking order.{/if}</p>
      {#if restAsks}<p class="small" id="rest-ask">{hemisphereAsk(restAsks, todo)} <HemiChoice id="today-hemi" lead={false} onpick={hemiSaid} /></p>{/if}
      <ol class="stops spaces">
        {#each stops as s (s.key)}
          {@const ls = shown(s)}
          {@const rec = toRecord(s)}
          {@const open = isOpen(s) && !!ls.length}
          <li class="stop" class:quiet={!ls.length && !s.watered} class:open id="stop-{s.key}" style="--depth: {s.depth}">
            <div class="head">
              <h3 tabindex="-1"><button type="button" class="spacehead" aria-expanded={open} aria-controls="body-{s.key}" onclick={() => toggleOpen(s)} disabled={!ls.length}>
                <span class="sname">{s.place ? s.place.name : 'No space'}</span><span class="sr">,</span>
                <span class="swhere muted small">{#if s.place?.parentId && collection.location(s.place.parentId)}{collection.location(s.place.parentId)?.name} ·{' '}{/if}{s.n} growing{s.place && collection.children(s.place.id).length ? ' here and inside' : ''}</span>
                <span class="spacestate" class:has={!!ls.length}>{s.watered && !ls.length ? 'done' : pillOf(s)}</span>
              </button></h3>
              {#if s.place}<a class="spacelink small" href="/places/{s.place.id}" aria-label="{s.place.name}: its page">›</a>{/if}
            </div>
            {#if s.watered}
              {@const wn = s.watered.plants.filter((p) => !p.dry).length}
              {@const dn = s.watered.plants.length - wn}
              <!-- After Done the space is one line with its Undo; the Undo is here and only here. -->
              <div class="row done" data-row="{s.key}-d"><span class="lab">Done · {[wn ? `${wn} watered` : '', dn ? `${dn} left dry` : ''].filter(Boolean).join(', ')} · <button class="linkish" type="button" onclick={() => undoHere(s.key)} aria-disabled={undoing === s.key}>Undo</button></span></div>
            {/if}
            {#if !ls.length && !s.watered && (s.keptDry || s.ownRest.length || s.ahead.length || s.noRhythm.length)}<div class="notes">{@render notes(s)}</div>{/if}
            {#if open}
              <div class="body" id="body-{s.key}">
                {#if restUnread(s)}
                  <p class="row restnc"><NotChecked what="Resting months" why={`${sheetsClause[0].toUpperCase()}${sheetsClause.slice(1)}, so no plant here is set apart for its habitat's rest.`} /><span>: {sheetsClause}. Every plant past its rhythm is listed.</span> <button class="linkish" type="button" onclick={checkAgain} aria-disabled={!sheetsSettled || sheetsWait > 0}>{againWords(sheetsWhy, nowMs)}</button></p>
                {/if}
                <ul class="looks" data-row="{s.key}-l">
                  {#each firstOf(ls, `${s.key}-l`) as l (l.a.id)}
                    {@const cover = collection.cover(l.a.id)}
                    {@const sk = skipsNow.has(l.a.id)}
                    <li class="look" class:ticked={isTicked(l)} class:skipped={sk}>
                      <label class="tickbox" for="w-{l.a.id}"><input type="checkbox" id="w-{l.a.id}" checked={isTicked(l)} onchange={(e) => setTick(l.a.id, (e.currentTarget as HTMLInputElement).checked)} aria-label="Water {accNo(l.a)} {plantLabel(l.a)}" /></label>
                      <button type="button" class="lookrow" aria-expanded={whyOpen.has(l.a.id)} aria-controls="why-{l.a.id}" onclick={() => toggleWhy(l.a.id)}>
                        {#if cover}<span class="th"><PhotoImg id={cover.id} alt="" loading="lazy" /></span>{/if}
                        <span class="lname">{#if prefs.numberFirst}<b>{accNo(l.a)}</b> <i><PlantName plant={l.a} /></i>{:else}<i><PlantName plant={l.a} common={everyday.of(l.a)} /></i>{/if}<span class="lwhy small muted">{shortWhy(l, s)}</span></span>
                        <span class="ldays" class:due={l.why === 'past'}>{collection.lastWatered(l.a.id) ? dayWords(days(l.a)) : '–'}</span>
                        {#if !prefs.numberFirst}<span class="lno"><span class="sr">{', '}</span>{accNo(l.a)}</span>{/if}
                      </button>
                      {#if whyOpen.has(l.a.id)}<p class="why small" id="why-{l.a.id}">{reasonOf(l)} <a href={plantHref(l.a)}>Its page</a></p>{/if}
                      <!-- Round 261 (102): what Done will write for an unticked plant, and Skip for one not got to. -->
                      {#if sk}
                        <p class="lookrec small" id="rec-{l.a.id}">Skipped: nothing is recorded, it stays on Today<span aria-hidden="true">{' · '}</span><button class="linkish skipbtn" type="button" onclick={() => setSkip(l.a.id, false)} aria-label="Undo the skip of {accNo(l.a)} {plantLabel(l.a)}">Undo</button></p>
                      {:else if !isTicked(l)}
                        <p class="lookrec small muted" id="rec-{l.a.id}">Will be recorded: looked at, left dry<span aria-hidden="true">{' · '}</span><button class="linkish skipbtn" type="button" onclick={() => setSkip(l.a.id, true)} aria-label="Skip {accNo(l.a)} {plantLabel(l.a)}: record nothing for it today">Skip</button></p>
                      {/if}
                    </li>
                  {/each}
                </ul>
                {@render more(ls, `${s.key}-l`, true)}
                {@render notes(s)}
                <button class="btn pri water doneall" type="button" onclick={() => doneHere(s)} aria-disabled={!!watering || !sheetsSettled || !rec.length} aria-describedby={!sheetsSettled ? `why-${s.key}` : undefined} title="Records a watering for each ticked plant and “looked at, left dry” for each unticked one, dated today. A skipped plant gets nothing. Undo on the space takes it back.">{rec.length ? `Done · ${doneWords(rec)}` : 'Nothing to record: every plant here is skipped'}</button>
                <!-- Round 280 (the layout-shift audit, 7): the reason under the button, so its coming and going moves nothing. -->
                {#if !sheetsSettled}<p class="nonetick small muted" id="why-{s.key}">{sheetsSlow ? 'Still reading the species pages…' : 'Reading the species pages first…'}</p>{/if}
                {#if ls.length > rec.length}{@const k = ls.length - rec.length}<p class="small muted skipline" id="skips-{s.key}">{k} skipped: nothing is recorded for {k === 1 ? 'it' : 'them'}, and {k === 1 ? 'it stays' : 'they stay'} on Today.</p>{/if}
              </div>
            {/if}
          </li>
        {/each}
      </ol>
      {#if !todo}
        {#if anyRhythm}<p class="small" id="nothing"><b>All caught up.</b> Nothing is past a watering rhythm you set.{#if nextDue}{' '}The next to come due is <a href={plantHref(nextDue.a)}><PlantWho plant={nextDue.a} /></a>, in {nextDue.days === 1 ? '1 day' : `${nextDue.days} days`}.{/if}</p>{:else}<!-- the head above says it -->{/if}
        {#if firstWeeks}
          <p class="small muted" id="first-weeks">No watering is recorded yet, so each plant is counted from the day it was added.{#if anyRhythm}{' '}Cultifolio sets no watering rhythm.{/if} Once a rhythm you set on a space or a plant has passed, the plant shows here to look at, with a tick and Done. So does a plant missed at a stock check. To start the count, press Water on a plant's page, or give "Last watered" when you add plants.</p>{#if !PAGE_IN_DEMO}{#if dayOneAt === 'inline'}<DayOne />{/if}{/if}
        {/if}
      {/if}
    {/if}
    {#if collection.ready && growing.length && stopsReady && dayOnePlaced}
      <!-- The method, one tap away rather than before the first plant (round sixty; the grower review, §3). -->
      <details class="why howdecides" id="how-today">
        <summary>How Today decides</summary>
        <!-- Round 221 (the review hand-off's 84.18): the rules as a list, each starting with its case, not one paragraph. -->
        <ul class="small muted rules">
          <li><b>Watering rhythm you set:</b> a plant is listed once more days have passed since its last watering than its rhythm, set on the plant or on its space. A space inside another takes the outer one's unless it sets its own.</li>
          <li><b>No rhythm set:</b> Cultifolio sets none. The plant is never listed as due. Its space lists it by the days since its last watering, longest first.</li>
          <li><b>No watering recorded:</b> the plant is counted from the day its record was made, and its line says so.</li>
          <li><b>Resting:</b> a space's dry months keep its plants off the list. So do a plant's own rest months, once you set its growing season on its page. The plant is listed as resting, with the reason, and has no Water button.</li>
          <li><b>Habitat dry season:</b> a species whose habitat is in its dry season now, by the rain rule on its species page, is listed apart, to water only if you want to. Where the habitat has under {ruleRain(120, units.current)} of rain a year, the page divides the year by temperature instead, and the plant is listed apart in the habitat's warmer six months.</li>
          <li><b>Not seen:</b> a plant missed at a stock check, or not seen for ninety days since its space's last stock check, is listed too, for a look.</li>
          <li><b>Done:</b> spaces come in the order you keep them, inner spaces after their parent, those with something to look at first. A plant past its rhythm opens ticked. One listed only for a look opens unticked. Done records a watering for each ticked plant and "looked at, left dry" for each unticked one. Skip, on an unticked plant you did not get to, records nothing: the plant stays on Today, and the skip is remembered on this device for the day. A plant left dry is off this list for half its rhythm, and at least three days. That does not change "since watered". "You have watered it about every N days" is the middle gap between its last waterings, up to six of them, shown with three or more. It changes nothing here.</li>
        </ul>
      </details>
      <!-- Round 311 (the owner's D52): the habitat's figures Today reads (its dry seasons), their sources and the span of days read. -->
      {#if sheetsLine}<p class="small muted" id="read-line">{sheetsLine}</p>{/if}
    {/if}
  </section>

  <!-- The frost watch and "Also today" wait for the collection, as the footer does: drawn under "Opening the collection…",
       they were pushed off the screen by the stops, a shift of 0.15 on a phone (round sixty-one; the accessibility review, 5). -->
  <!-- Nor while the page is on its way into the example, or the example is being set out: the empty page's sections would be drawn and gone (round sixty-three, V2). -->
  {#if collection.ready && (!growing.length || stopsReady) && dayOnePlaced && !example.entering && !(example.seeding && !growing.length)}
  <!-- Round 120 (MYPLANTS 28): frost first when the watch has something to say (the grid's order). -->
  <section id="frost" aria-labelledby="frost-h" class:first={!!data && data.risk.level !== 'none'}>
    <div class="secrule"><h2 id="frost-h">Frost and heat watch</h2><div class="line"></div></div>
    {#if !site.current && site.loaded}
      <!-- One tap from here, as the front page's line offers: in the sample Settings is shut, and "Set your location in Settings" led nowhere (round sixty-two; the grower review, 11); so in the sample the link is not offered (the verification review's words 7). -->
      <!-- The example has no site of its own, and none is made up for it: a real place would be a forecast for a place
           nobody chose (round sixty-seven; triage-66 V8). It says so, and where the visitor's own is set once they leave. -->
      {#if PAGE_IN_DEMO}
        <p class="small muted froststrip" id="frost-example">The example collection has no location, so there is no frost forecast here. Once you leave the example, set your location on Today with Use my location, or in Settings. The forecast then appears on Today and on the front page. Under the top bar it appears for a cold night within three days, a night colder than one of your unheated spaces outdoors or under glass, or a weather alert.</p>
      {:else}
        <!-- The reason before the browser asks, and a town instead (round 107; the first hand-off's round 7). Round 274b (UX-5
             6.3, board 29): a card, what the watch gives, "Use my location" as its main button, "Or find a town" (round
             272's words) opening the town search; the reason and where else it is set under them. -->
        <div class="frostnone" id="frost-none">
          <p class="fnlead">The nights ahead at your location: the coldest forecast, and any weather alert in force.</p>
          <button class="btn pri fnuse" type="button" onclick={locate} aria-disabled={locating}>{locating ? 'Locating…' : 'Use my location'}</button>
          {#if townOpen}<TownSearch id="frost-town" onpick={(p) => { site.set({ lat: p.lat, lon: p.lon, name: p.short }); void frost.check(true); }} />{:else}<p class="fntown"><button class="linkish" type="button" id="frost-find-town" onclick={() => { townOpen = true; void tick().then(() => document.getElementById('frost-town-q')?.focus()); }}>Or find a town</button></p>{/if}
          <p class="small muted whyline" id="frost-why">{LOCATION_WHY}</p>
          <p class="small muted froststrip">Or <a href="/settings#site">set your location in Settings</a>. The forecast then appears here and on the front page. Under the top bar it appears for a cold night within three days, a night colder than one of your unheated spaces outdoors or under glass, or a weather alert.{#if watched.length}{' '}Spaces with coordinates are watched on their own pages either way.{/if}</p>
        </div>
        {@const placed = collection.ready ? collection.locations.find((l) => l.lat != null && l.lon != null) : undefined}
        {#if placed}<!-- round 179 (74.8): a space with a position offers it as the site -->
          <p class="small froststrip" id="frost-use-space"><button class="linkish" type="button" onclick={() => { site.set({ lat: placed.lat!, lon: placed.lon!, name: placed.name }); void frost.check(true); }}>Use {placed.name}'s position as my location</button> ({placed.lat}, {placed.lon}, set on its page).</p>
        {/if}
      {/if}
    {/if}
    {#if locateMsg}<p class="small muted">{locateMsg}</p>{/if}
    {#if err}<div class="notice" role="status">{err}</div>{/if}
    {#if busy && !data}<p class="small muted">Reading the forecast…</p>{/if}
    {#if data}
      <!-- A one-line strip while the nights are clear, the full card when frost or cold is forecast; the nights fold under either (round sixty; the grower review, §4). -->
      {@const loud = data.risk.level !== 'none'}
      {#if loud}<div class="risk card {data.risk.level}">{data.risk.text}{hotLine}</div>{/if}
      <details class="nights" class:strip={!loud} open={loud}>
        <!-- The folded strip says the alerts were not checked too, not only the nights inside it: a clear night's line with
             the NWS silent read as an all-clear until it was opened (round sixty-nine; triage-68 P1, R46-6). -->
        <summary>{#if loud}The next {data.forecast.days.length} nights{:else}<span class="risk none">{data.risk.text}{hotLine}</span>{#if alertsUnchecked(data.alertsStatus)}<span class="unchecked">{' '}Alerts not checked.</span>{/if}{/if}</summary>
        <!-- Reachable and scrollable by keyboard, and named (round fifty-eight; the accessibility review). -->
        <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
        <div class="scroll-x" tabindex="0" role="region" aria-label="Forecast nights">
          <table class="data">
            <thead><tr><th title="Days by the sun at the location, not by the clock: a night that runs past midnight is listed under the day it began">Night (by the sun)</th><th>Min {tempUnit(units.current)}</th><th>Max {tempUnit(units.current)}</th><th>Rain {rainUnit(units.current)}</th></tr></thead>
            <tbody>
              {#each data.forecast.days as d}
                <tr class:frost={d.tmin <= 0} class:cold={d.tmin > 0 && d.tmin <= 3}><td>{d.date}</td><td>{tempN(d.tmin, units.current, 1)}</td><td>{tempN(d.tmax, units.current, 1)}</td><td>{rainN(d.precipMm, units.current)}</td></tr>
              {/each}
            </tbody>
          </table>
        </div>
        {#if data.alerts.length}
          <ul class="alerts">{#each data.alerts as a}<li><strong>{a.event}</strong>{a.headline ? `: ${a.headline}` : ''}</li>{/each}</ul>
        {:else if alertsUnchecked(data.alertsStatus)}
          <!-- Each in its own words, from the one reading the place page uses too (round sixty-nine; triage-68 P1). -->
          {@const why = alertsWhy(data.alertsStatus)}
          <p class="small"><NotChecked what="Alerts" why="{why.charAt(0).toUpperCase()}{why.slice(1)}; the forecast above stands on its own." /></p>
        {:else if data.alertsStatus === 'none'}
          <p class="small muted">No frost or freeze alert in force (NOAA/NWS).</p>
        {/if}
        <p class="faint small">The forecast covers the next {data.forecast.hoursCovered} hours; a night at the end of it is partial. {data.attribution.join(' · ')}. Fetched {data.forecast.fetched.slice(0, 16).replace('T', ' ')} UTC for {data.lat}, {data.lon}.</p>
      </details>
      <!-- The nights still to come (round 410): in the morning after a frost it set the plants beside the night just gone, as the bar no longer does (round 403). -->
      {#if !PAGE_IN_DEMO && nightsAhead.length}{@const lowest = nightsAhead.reduce((b, d) => (d.tmin < b.tmin ? d : b))}<FrostPlants low={lowest.tmin} date={lowest.date} high={hottest?.tmax} highDate={hottest?.date} bind:hot />{/if}
    {/if}
    {#if site.current}
      <p class="small muted">Your location: {site.current.name ? site.current.name + ', ' : ''}{site.current.lat}, {site.current.lon} · <a href="/settings#site">change in Settings</a>.{#if watched.length}{' '}Watched spaces, each with its own forecast on its page: {#each watched as w, i}{i ? ', ' : ''}<a href="/places/{w.id}">{w.name}</a>{/each}.{/if}</p>
    {/if}
  </section>

  <!-- Round 261 (UX 96, board 17): this month at the plants' habitats is its own section after Frost watch, so the jobs
       come first at every width (at 390 px "By space" began 847 px down, under the 592 px card). Its condition, words and
       heading are as round 179 made them; this block is drawn exactly when the stops are (`waterWaiting`'s converse). -->
  <HabitatMonths month={Number(today.slice(5, 7))} />

  <section id="rest" aria-labelledby="rest-h">
    <div class="secrule"><h2 id="rest-h">Also today</h2><div class="line"></div></div>
    <Firsts />
    <NameChanges />
    <FloweredBefore />
    <Today where="today" />
    <CalendarExport />
  </section>
  <!-- Round 318: day one's list at the foot, for a visit where the backup's reading came after the ceiling. -->
  {#if dayOneAt === 'foot'}<div class="dayonefoot"><DayOne /></div>{/if}
  {/if}
</div>

<style>
  /* "Also today" is drawn only when something under it is (round sixty): its parts each render nothing when they have nothing. */
  #rest:not(:has(> :global(:not(.secrule)))) { display: none; }
  /* One column that may shrink to the screen: an auto column took the width of its widest line at 200% text and the page scrolled sideways (round fifty-nine). */
  .page { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.2rem; }
  #water { order: 2; }
  #frost { order: 3; }
  #frost.first { order: 1; }
  .page > :global(#habitat-months) { order: 4; }
  #rest { order: 5; }
  .dayonefoot { order: 6; }
  .dayonefoot:empty { display: none; }
  section { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.6rem; }
  section.waiting { min-height: 80vh; align-content: start; }
  section.waiting .secrule { visibility: hidden; }
  /* The night's risk as a line with a rule in its colour, not a tinted box (DESIGN-87; round eighty-seven's stage-3
     integration): ink on the page, so the words keep AA whatever the tint. */
  .risk { padding: 0.4rem 0 0.4rem 0.8rem; }
  .risk.card { background: none; border: 0; border-left: 3px solid var(--rule); border-radius: 0; box-shadow: none; color: var(--ink); }
  .risk.frost, .risk.warning { border-left-color: var(--bad); font-weight: 600; }
  .risk.cold { border-left-color: var(--warm); }
  tr.frost td { color: var(--bad); font-weight: 600; }
  tr.cold td { color: var(--warm-ink); }
  .alerts { padding-left: 1.1rem; }
  .small { font-size: var(--fs-md); }
  .stops { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; }
  .stop { box-sizing: border-box; background: transparent; border-radius: 0; border-top: 1px solid var(--rule); padding: 10px 0 10px calc(var(--depth) * 14px); }
  .stop .head { display: flex; flex-wrap: nowrap; align-items: center; justify-content: space-between; gap: 6px 10px; } /* the button never off the screen at a large text size (round fifty-nine): the name beside it wraps within itself (round eighty-seven) */
  /* The name takes the line and wraps within itself, so the button stays beside it whatever the face: with the button
     wrapping on the name's whole width, the web font's arrival moved the button and every row under it (round
     eighty-seven; r63v V2's layout shift, 0.12 at 390 px). */
  .stop h3 { min-width: 0; margin: 0; font-size: var(--fs-base); font-weight: 600; flex: 1 1 auto; overflow-wrap: anywhere; }
  .stop h3 .small { font-weight: 400; margin-left: 6px; }
  .stop .btn { flex: none; min-height: 36px; }
  .row { margin: 6px 0 0; font-size: var(--fs-md); line-height: 1.5; border-left: 3px solid var(--rule); padding-left: 10px; }
  .row.warn { border-left-color: var(--warn, #b8692a); }
  .row.unknown { border-left-color: var(--ink3); }
  .row .lab { display: block; font-size: var(--fs-sm); color: var(--ink3); }
  .row .lab .linkish { min-height: var(--tap); color: var(--accent); font-weight: 600; }
  .row.ahead { border-left-color: var(--accent); }
  .row.resting { border-left-color: var(--rule); }
  .row > a { display: inline-block; padding: 9px 8px 9px 0; min-height: var(--tap); } /* a tap target, not a line of text (round fifty-four, 4) */
  /* Each plant a chip with its number and name (round fifty-eight; the grower review): a number alone said nothing at the bench. */
  /* The chip's edge at 3:1 like a field's; its parts never break inside themselves ("no record · 8 / d"), the chip wraps whole parts instead (round fifty-nine). */
  /* Round eighty-seven, stage-3 integration (DESIGN-87: no chips): each plant is its tick box, number and name as plain
     words, a finger tall, set apart by space, not a bordered box. Its width leaves room for the space after it, which
     pushed a page 2 px sideways at 320 px with 200% text (r61a a11y-perf 7). */
  .chip { display: inline-flex; align-items: center; gap: 6px; margin: 4px 18px 0 0; padding: 4px 0; min-height: var(--tap); max-width: calc(100% - 18px); border: 0; border-radius: 0; background: none; color: var(--ink); text-decoration: none; vertical-align: middle; font-variant-numeric: tabular-nums lining-nums; }
  a.chip:hover { text-decoration: underline; }
  .chip :global(i) { color: var(--ink2); }
  .chip :global(b), .chip .muted { white-space: nowrap; }
  /* Room for the italic's overhang inside the clipped box: "Lithops lesliei" drew as "Lithops leslie" with its last letter cut (round sixty-seven; triage-66 P6, S-F13). */
  .chip :global(i) { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; min-width: 0; padding-inline-end: 0.15em; }
  /* A done chip's parts wrap inside it, as a ticked chip's do: at 320 px with 200% text "Conophytum minimum ✓" pushed the page 4 px sideways (round sixty-two; the accessibility review, 9). */
  /* The no-rhythm row's days since ("watered 12 days ago") are longer than a rhythm row's figure: its chips wrap their
     parts and the words, which pushed /today 87 px sideways at 320 px with 200% text (round 175; smoke-4's accessibility test). */
  .norhythm .chip { flex-wrap: wrap; row-gap: 0; }
  .norhythm .chip .muted { white-space: normal; }
  /* The italic name is in the line with upright words here: until its face came, the stand-in's own height made the line 1 px taller, and
     what follows moved up a pixel when it landed (round 419; r318b 6, WebKit, one load in five). The line's height is the upright's alone. */
  .norhythm.row > a :global(i) { line-height: 0; }
  .restnc { border-left-color: var(--warm); }
  .restnc .linkish { min-height: var(--tap); margin-left: 4px; color: var(--accent); }
  /* The box's own target, a finger wide and tall, apart from the plant link (round sixty; the accessibility review, 6). */
  .nonetick { margin-left: 6px; font-size: var(--fs-sm); }
  .howdecides { margin-top: 6px; }
  .howdecides .rules { margin: 4px 0 0; padding-left: 1.2em; }
  .howdecides .rules li { margin: 0 0 4px; }
  .nights.strip > summary { font-weight: 400; color: var(--ink2); }
  .risk.none { padding: 0; }
  .nights.strip .unchecked { color: var(--warm-ink); font-weight: 600; }
  .donemark { cursor: default; background: none; color: var(--accent); }
  .row.done { border-left-color: var(--accent); }
  .row.done .lab { color: var(--accent); font-weight: 600; }
  .linkish { color: inherit; }
  .stop { scroll-margin-bottom: 96px; } /* clear of the tab bar when a control is scrolled to (the second reviewer's phone check) */
  .btn.water { min-height: 44px; } /* a thumb's width */
  .nights > summary { cursor: pointer; font-size: var(--fs-md); font-weight: 600; color: var(--ink2); padding: 4px 0; }
  .muted { color: var(--ink3); }
  .morechips { margin: 4px 6px 0 0; min-height: var(--tap); color: var(--accent); font-weight: 600; }
  @media (max-width: 640px) {
    /* The section follows the head straight away: the head's margin, the grid's gap and the rule's own top margin stood 65 px empty above "By place" (round sixty-two; the outside review's A40). */
    .page > :global(.phead) { margin-bottom: 0; }
    #water > .secrule { margin-top: 0; }
    .stop { padding: 8px 0 8px calc(var(--depth) * 8px); }
    .row { font-size: var(--fs-md); }
  }
  /* Round 120 (MYPLANTS 28): each space one row, its pill and a chevron; the open one shows its plants, a tick each, and Done. */
  .spaces .stop { border: 0; border-radius: var(--r-card); padding: 0; background: var(--card-bg); box-shadow: var(--card-sh); } /* round 190 (76.16): a figure on the white 10 px card */
  .spaces .stop.open { border-color: var(--ink); }
  .spaces .stop.quiet .sname { font-weight: 400; color: var(--ink2); }
  .spaces .head { padding: 0; }
  .spaces h3 { flex: 1 1 auto; }
  .spacehead { display: grid; grid-template-columns: minmax(0, 1fr) auto; grid-template-areas: 'n p' 'w p'; align-items: center; gap: 0 10px; width: 100%; min-height: 56px; padding: 10px 14px; border: 0; background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; }
  .spacehead:disabled { cursor: default; opacity: 1; }
  .spacehead .sname { grid-area: n; font-weight: 600; }
  .spacehead .swhere { grid-area: w; font-weight: 400; }
  /* The state in words, not in a box (DESIGN-87; r87s3 3): what is to look at in the warm ink, the rest muted. */
  .spacehead .spacestate { grid-area: p; font-size: var(--fs-sm); font-weight: 500; color: var(--ink3); white-space: nowrap; }
  .spacehead .spacestate.has { color: var(--warm-ink); font-weight: 600; }
  .spacelink { flex: none; display: inline-flex; align-items: center; justify-content: center; min-width: var(--tap); min-height: var(--tap); margin-right: 4px; color: var(--ink3); text-decoration: none; font-size: 1.3em; }
  .spaces .row.done { margin: 0 14px 10px; }
  .body { border-top: 1px solid var(--rule); padding: 0 14px 14px; }
  .looks { list-style: none; margin: 0; padding: 0; }
  .look { display: grid; grid-template-columns: var(--tap) minmax(0, 1fr); align-items: center; border-bottom: 1px solid var(--rule2); }
  .look .tickbox { display: inline-flex; align-items: center; justify-content: center; min-width: var(--tap); min-height: var(--tap); cursor: pointer; }
  .look .tickbox input { width: 22px; height: 22px; margin: 0; accent-color: var(--accent); }
  .lookrow { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 10px; min-height: 56px; padding: 6px 0; border: 0; background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; }
  .lookrow .th { width: 44px; height: 44px; border-radius: var(--r-sm); overflow: hidden; }
  .lookrow .th :global(img) { width: 100%; height: 100%; object-fit: cover; }
  .lookrow:not(:has(.th)) { grid-template-columns: minmax(0, 1fr) auto; }
  .lname { display: grid; min-width: 0; }
  .lname i { overflow-wrap: anywhere; }
  .ldays { font-variant-numeric: tabular-nums; color: var(--ink2); }
  .frostnone { margin: 6px 0 0; padding: 14px 16px; border: 1px solid var(--rule); border-radius: var(--r-card, var(--r)); background: var(--card-bg, var(--field)); }
  .frostnone .fnlead { margin: 0 0 12px; }
  .frostnone .fnuse { display: flex; width: 100%; justify-content: center; min-height: 48px; }
  .frostnone .fntown { margin: 8px 0 0; text-align: center; }
  .frostnone .whyline { margin-top: 10px; }
  /* Round 378 (Design's reply 14, 8): the name leads, and the number has its own place at the row's end, under the days. */
  .lookrow:has(.lno) { grid-template-rows: auto auto; row-gap: 0; }
  .lookrow:has(.lno) > .th, .lookrow:has(.lno) > .lname { grid-row: 1 / span 2; }
  .lookrow:has(.lno) > .ldays { align-self: end; text-align: end; }
  .lno { align-self: start; text-align: end; font-family: var(--mono); font-size: var(--fs-xs); color: var(--ink3); max-width: 9rem; overflow-wrap: anywhere; }
  .lname :global(.known) { font-weight: 600; }
  .lname :global(.under) { display: block; }
  .ldays.due { color: var(--m-heat); font-weight: 600; } /* round 274b (UX-5 6.3): a due plant's days in the heat colour */
  .look .lookrec { grid-column: 2; margin: -6px 0 6px; display: flex; flex-wrap: wrap; align-items: center; }
  .look .skipbtn { min-height: 44px; /* the outside hand-off's 102.6 */ padding: 0 10px; margin-left: -10px; color: var(--accent); font-weight: 600; }
  .look.skipped > :not(.lookrec) { opacity: 0.55; }
  .look.skipped .lookrec { color: var(--ink2); }
  .skipline { margin: 6px 0 0; }
  .look .why { grid-column: 2; margin: 0 0 10px; padding: 10px 12px; border-radius: var(--r-sm); background: var(--sunk); }
  .notes { padding: 0 14px 8px; }
  .doneall { width: 100%; margin-top: 12px; min-height: 48px; }
  @media (min-width: 1024px) {
    /* On a desktop the spaces are a list at the left and the open space fills the right. */
    .spaces { grid-template-columns: minmax(260px, 340px) minmax(0, 1fr); align-items: start; }
    .spaces .stop { grid-column: 1; }
    .spaces .stop.open { display: contents; }
    .spaces .stop.open > .head { grid-column: 1; border: 1px solid var(--ink); border-radius: var(--r-card); }
    .spaces .stop.open > .body { grid-column: 2; grid-row: 1 / span 40; border: 0; box-shadow: var(--card-sh); background: var(--card-bg); border-radius: var(--r-card); padding-top: 4px; }
  }
</style>
