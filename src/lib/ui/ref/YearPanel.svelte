<script lang="ts">
  /**
   * The year at the habitat (round 118; SPECIES 19): three charts and four thin rows on one month axis, each on its own
   * scale with its spread (10th to 90th percentile) drawn; the current month shaded through all of them, its figure at the
   * right; Chart | Table; and the year in two halves in sentences, made by rule from the table. Every figure is the page's
   * own (CHELSA's months across the range; the day length is arithmetic on the typical cell's latitude). The charts are
   * drawn for the eye; the table is their text, named so for assistive technology.
   */
  import type { Alike } from '$climate/alike';
  import { tempN, tempUnit, tempRangeN, trueMinus, fixed, cToF, rain, rainUnit, deltaT, type Units } from '$core/units';
  import { dayLengths } from '$climate/day-length';
  import { yearHalves } from '$climate/year-halves';
  import { yearRain as yearRainOf } from '$climate/year-rain';
  import { fromRecords } from '$core/few-records';
  import { lowNoteOf } from '$core/low-note';
  import { isHigh, rainTail } from '$core/rain-note';
  import { site as siteStore } from '$lib/ui/site.svelte';
  import type { SiteMonth } from '$climate/site-climate';
  import { readSite, siteReadNow, lensBus, spaceFor, readSpaces, lampOf, viewOf, holdingOf, openWhere, type SpaceIn } from './lens-bus.svelte';
  import { tick } from 'svelte';
  import { outdoorsLines, CLOSING, monthRunsText } from '$climate/lens-outdoors';
  import { niceAxis, tickText, MAX_TICKS } from '$climate/axis';
  import { LENS_VIEWS, openingView, greenhouseLines, windowsillLines, lightsLines, lampTable, lampCell, molADay, GLASS, LAMP_HOURS, isLensView, speciesLines, otherShift, coolestMonths, type LensView } from '$climate/lens-spaces';
  import { searchCatalogue, type Found } from '$lib/ui/index.svelte';
  import { collection } from '$lib/db/open';
  import { readSetting, writeSetting } from '$lib/ui/stored';
  import type { Accession } from '$lib/db/types';
  import { dayToNight } from './day-night';
  import { smallScale, type SmallKey } from '$climate/small-scale';
  import { rangeLine, RANGE_NOTE, NIGHTS, DAYS, RAIN, LIGHT, ROOM_NIGHT } from '$climate/lens-range';
  import UnitSwitch from './UnitSwitch.svelte';
  import HemiChoice from '$lib/ui/HemiChoice.svelte';
  type M = { tmax: number; tmin: number; tmean: number; precipMm: number; dli?: number; rh?: number; vpdKpa?: number; windMs?: number; cloudPct?: number };
  type YearRead = { grow: string; fog: boolean; frozen: boolean; growMonths: number[]; south?: boolean } | null;
  let { months, p10, p90, lat, shift = 0, ask = false, own = false, floorC = null, yearLowC = null, alike = null, land = null, annualMm = null, high = false, records = null, planted = false, units, year = null, dossierKey, name, src, plants = [], slug = '', busFrom, table: tableKept = false, halvesOpen = false, keep }: {
    /** Round 432: whether the page was left with the table shown and the halves open, and the way it is told (its snapshot). */ table?: boolean; halvesOpen?: boolean; keep?: (o: { table?: boolean; halves?: boolean }) => void;
    months: M[]; p10: M[]; p90: M[]; lat: number; shift?: number; /** Round 380: the year can be moved and the reader has not said where they grow. */ ask?: boolean; /** Round 409: the reader last chose the habitat's own months. */ own?: boolean; floorC?: number | null; /** The mean of the yearly lows (`meanOfLows`). */ yearLowC?: number | null; alike?: Alike | null; /** Round 376: the weather cell's share of land. */ land?: number | null; /** Round 395: the records the climate rests on, said with its lows where they are few. */ records?: number | null; /** Round 436: counted as spots, not wild spots. */ planted?: boolean; /** Round 182 (68.15): the card's year of rain. */ annualMm?: number | null; /** Round 414: weather stations show that rain far too high. */ high?: boolean; units: Units; year?: YearRead; dossierKey: string; name: string; src: string;
    /** Round 299: the lens bus's count when the page started. The panel's code arrives after the page's (Late.svelte), so
     *  a "Month by month on the year's charts" pressed before it is a send this panel has not seen, and is shown as it
     *  arrives (the coordinator's condition 3). Absent, the count at the panel's own start, as before. */
    busFrom?: number;
    /** The reader's plants of this species (round 127): the view opens on the space of the one written last. */
    plants?: Accession[];
    /** The page's address name, for the full comparison's link (round 128). */
    slug?: string;
  } = $props();

  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  let view = $derived<'chart' | 'table'>(tableKept ? 'table' : 'chart');
  const show = (v: 'chart' | 'table') => { view = v; keep?.({ table: v === 'table' }); };
  // The month table's right edge fades while there is more to the right (round 256; the batches table's cue).
  let scroller = $state<HTMLDivElement | null>(null);
  let atEnd = $state(true);
  const measure = () => { const el = scroller; atEnd = !el || el.scrollLeft + el.clientWidth >= el.scrollWidth - 2; };
  /**
   * Round 396 (Design's reply 18): the box slides a column at a time, so the months cover whole columns and no heading is cut
   * through. The stops start at the months' right edge (`--mw`), and `--over` gives the last stop the room to be one of them.
   */
  const stops = () => {
    const ths = scroller?.querySelectorAll<HTMLElement>('thead th'), table = scroller?.querySelector('table');
    if (!scroller || !ths?.length || !table) return;
    const mw = ths[0].offsetWidth, was = parseFloat(getComputedStyle(table).paddingRight) || 0, most = table.offsetWidth - was - scroller.clientWidth;
    const at = [...ths].slice(1).map((t) => t.offsetLeft - mw).find((x) => x >= most - 1);
    scroller.style.setProperty('--mw', `${mw}px`);
    scroller.style.setProperty('--over', `${most > 1 && at != null ? Math.max(0, Math.ceil(at - most)) : 0}px`);
  };
  $effect(() => {
    const el = scroller;
    void view;
    if (!el) return;
    stops(); measure();
    const ro = new ResizeObserver(() => requestAnimationFrame(() => { stops(); measure(); })); // r214e: written in the next frame
    ro.observe(el);
    return () => ro.disconnect();
  });
  const mine = $derived(!own);
  /**
   * Round 380 (the reviewer's reply 91): with no location or hemisphere said the charts are in the habitat's own months, and
   * "My months" asks which hemisphere before it moves them. The two buttons stay once drawn, so an answer that moves
   * nothing (the reader's side is the habitat's) does not take the toolbar's row away.
   */
  let asking = $state(false);
  let kept = $state(false);
  $effect(() => { if (ask) kept = true; });
  /** Round 407: the choice is kept (`site.setMonths`), and Compare opens in it; round 409: so does the next species page. */
  const choose = (m: boolean) => { siteStore.setMonths(m ? 'mine' : 'habitat'); };
  const pressMine = () => { if (ask) asking = !asking; else choose(true); };
  const answered = () => { asking = false; choose(true); document.getElementById('yp-mine')?.focus(); };
  /** The 10th–90th span is shown only where it differs from the median, as the month table showed it (rounds 61 to 117). */
  const spread = (med: unknown, lo: unknown, hi: unknown) => lo != null && hi != null && lo !== '' && hi !== '' && !(String(lo) === String(med) && String(hi) === String(med)) && !String(lo).includes('–') && !String(hi).includes('–');
  const s = $derived(mine ? shift : 0);
  /** The habitat month (0 to 11) shown in column k. */
  const hm = (k: number) => (k + s) % 12;
  const now = new Date().getMonth();
  /**
   * Round 158 (the look hand-off's 52): one read-out for one month, where there were eight "now" figures. It starts on the
   * current month in the reader's months; a pointer over a month, a tap on one, or the arrow keys move it, and one shaded
   * column runs through every chart. Each figure in it is the chart's own for that month.
   */
  let sel = $state(now);
  let chartW = $state(0);
  /** The charts are drawn 600 units wide at any width; their words are held at 12 px as drawn. */
  const fsu = $derived(chartW > 0 ? Math.max(6, (12 * 600) / chartW) : 11);
  function colAt(e: MouseEvent): number | null {
    const svg = (e.target as Element | null)?.closest?.('svg[data-w]') as SVGSVGElement | null;
    if (!svg) return null;
    const r = svg.getBoundingClientRect();
    const w = Number(svg.dataset.w), l = Number(svg.dataset.l), rr = Number(svg.dataset.r);
    const vx = ((e.clientX - r.left) / r.width) * w;
    return Math.max(0, Math.min(11, Math.floor(((vx - l) / (w - l - rr)) * 12)));
  }
  const onPointer = (e: PointerEvent) => { if (e.pointerType === 'mouse') { const c = colAt(e); if (c != null) sel = c; } };
  const onTap = (e: MouseEvent) => { const c = colAt(e); if (c != null) sel = c; };
  function onKey(e: KeyboardEvent) {
    const k = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0;
    if (k) { sel = (sel + k + 12) % 12; e.preventDefault(); }
    else if (e.key === 'Home') { sel = 0; e.preventDefault(); }
    else if (e.key === 'End') { sel = 11; e.preventDefault(); }
  }
  const days = $derived(dayLengths(lat));
  const col = (f: (m: M) => number | undefined, set: M[]) => Array.from({ length: 12 }, (_, k) => f(set[hm(k)]));
  const T = (c: number) => Number(fixed(units === 'us' ? cToF(c) : c, 1)); // a number for the charts' geometry; printed through tN
  const tu = $derived(tempUnit(units));

  /**
   * The lens (round 126; SPECIES 20): "Compare with" sets the reader's place over the habitat's figures. This round draws
   * Outdoors: the reader's site, from Settings, its months from the site's own climate tiles (CHELSA V2.1 1981–2010, the
   * same grid as the habitat's; only the one-degree square is asked of this site). The months are held on the reader's.
   */
  let lens = $state<LensView>('none');
  let siteData = $state<SiteMonth[] | 'sea' | 'unreached' | 'loading' | null>(null);
  let siteTry = $state(0);
  $effect(() => {
    void siteTry;
    const c = siteStore.current;
    if (!c || (lens !== 'outdoors' && lens !== 'greenhouse')) { siteData = null; return; }
    // Greenhouse asks nothing: it draws the site's nights only when they have been read on this page (by Outdoors here or
    // by Growing it's Outdoors panel, round 210: `lens-bus`).
    if (lens === 'greenhouse') { siteData = siteReadNow(c); return; }
    let gone = false;
    siteData = 'loading';
    void readSite(c).then((r) => { if (!gone) siteData = r; });
    return () => { gone = true; };
  });
  $effect(() => { siteStore.held = lens !== 'none' && lens !== 'species'; return () => { siteStore.held = false; }; });

  /**
   * The views that read the reader's spaces (round 127; SPECIES 20): Greenhouse, Windowsill, Under lights. A space's kind
   * is its own or the nearest above it; its conditions are inherited as everywhere (collection.conditions). Which view
   * opens: the space of the reader's plant of this species written last; else the view used last on this device
   * (cultifolio.lensView); else Nothing. Nothing about a space leaves the device.
   */
  // The spaces and their views are read in `lens-bus` (round 210), so Growing it's panels read them the same way.
  const spaces = $derived<SpaceIn[]>(readSpaces());
  const growing = $derived(collection.ready ? plants.filter((a) => a.status === 'growing') : []);
  const plantSpace = (a: Accession) => (a.locationId ? spaces.find((x) => x.l.id === collection.placeOf(a.locationId!)) ?? null : null);
  let opened = false;
  $effect(() => {
    if (opened || !collection.ready) return;
    opened = true;
    const o = openingView(growing.map((a) => { const sp = plantSpace(a); return { space: sp ? { kind: viewOf(sp) === 'lights' ? 'shelf' : (sp.kinds.find((k) => k === 'garden' || k === 'outdoor' || k === 'greenhouse' || k === 'coldframe' || k === 'windowsill') ?? sp.kinds.find((k) => k) ?? null), lampHours: viewOf(sp) === 'lights' ? lampOf(sp) : null } : null, latest: collection.events(a.id)[0]?.d ?? a.acquired ?? collection.madeOn('accession', a.id) ?? '' }; }), readSetting('cultifolio.lensView', 'device'));
    if (o.view === 'outdoors' && !siteStore.current && o.from === 'last') return;
    lens = o.view;
    if (o.from === 'plant') { const sp = plantSpace(growing[o.index]); if (sp) spaceId = sp.l.id; }
  });
  const pick = (v: LensView) => { lens = v; writeSetting('cultifolio.lensView', 'device', v); };
  let spaceId = $state<string | null>(null);
  const fits = $derived(spaces.filter((x) => viewOf(x) === lens));
  /** The spaces holding a plant of this species: of several of one kind, the one shown first (round 210; 80). */
  const holding = $derived(holdingOf(growing));
  const here = $derived(fits.find((x) => x.l.id === spaceId) ?? spaceFor(fits, holding));
  /**
   * Round 210 (the review hand-off's 80): Growing it's "Month by month on the year's charts" turns its comparison on
   * here, on the panel's space, and the page moves to the charts. A space's page is opened to set its figures (?edit=1),
   * and comes back here after Save (80.4).
   */
  let busSeen = busFrom ?? lensBus.n;
  $effect(() => {
    const n = lensBus.n;
    if (n === busSeen || !lensBus.view) return;
    busSeen = n;
    pick(lensBus.view);
    if (lensBus.spaceId) spaceId = lensBus.spaceId;
    void tick().then(() => document.getElementById('year-panel')?.scrollIntoView({ block: 'start' }));
  });
  const editHref = (id: string) => `/places/${id}?edit=1${slug ? `&back=${encodeURIComponent(`/species/${slug}#year-panel`)}` : ''}`;
  const fmtT = (c: number) => `${tempN(c, units, 1)}\u00a0${tempUnit(units)}`;
  const fmtD = (c: number) => deltaT(c, units);
  const sp = $derived(here ? { name: here.l.name, id: here.l.id, ...here.c } : null);
  const from = $derived(fromRecords(records, planted));
  const ghLines = $derived(lens === 'greenhouse' && sp?.floorC != null ? greenhouseLines({ heldC: sp.floorC, held: sp.floorHeld, room: sp.floorRoom, yearLowC, from, alike, land, units, habitat: months, temp: fmtT, dtemp: fmtD }) : []);
  const wsLines = $derived(lens === 'windowsill' && sp ? windowsillLines({ ppfd: sp.ppfd, hours: sp.lightHours, nightC: sp.floorC, room: sp.floorRoom, yearLowC, from, alike, land, units, habitat: months, temp: fmtT, dtemp: fmtD }) : []);
  const ltLines = $derived(lens === 'lights' && sp ? lightsLines({ ppfd: sp.ppfd, hours: sp.lightHours, habitat: months, days, temp: fmtT, dtemp: fmtD }) : []);
  const table = $derived(lens === 'lights' ? lampTable(months) : null);
  const mark = $derived(table && sp ? lampCell(table, sp.ppfd, sp.lightHours) : null);
  /** The space's held temperature, drawn solid across Temperature; its light as mol/m²/day across Light. */
  const heldT = $derived(lens === 'greenhouse' && sp?.floorC != null ? T(sp.floorC) : null);
  const spaceMol = $derived((lens === 'windowsill' || lens === 'lights') && sp?.ppfd != null && sp.lightHours != null ? molADay(sp.ppfd, sp.lightHours) : null);
  /**
   * Another species (round 128; SPECIES 20): a search with the header search's own answers (the catalogue's /api/search,
   * the words typed and nothing else), the species picked read from its page's JSON as any visitor's browser reads it.
   * Its medians are drawn dashed, without bands, each species in its own season: where the typical cells lie in different
   * hemispheres its months are moved six, and the card says so.
   */
  type Other = { name: string; slug: string; months: M[]; floorC: number | null; mm: number; from: string; high?: boolean; lat: number };
  let spQ = $state('');
  let spHits = $state<Found[]>([]);
  let spOther = $state<Other | 'loading' | 'none' | 'unreached' | null>(null);
  /** The name a pick wrote into the box (round 245): its matches are not asked again, and did come back over the pick. */
  let spPicked = '';
  $effect(() => {
    const q = spQ.trim();
    if (lens !== 'species' || q.length < 2 || q === spPicked) { spHits = []; return; }
    let gone = false;
    const t = setTimeout(() => { void searchCatalogue(q, 8).then((r) => { if (!gone) spHits = Array.isArray(r) ? r.filter((h) => h.key !== dossierKey).slice(0, 8) : []; }); }, 250);
    return () => { gone = true; clearTimeout(t); };
  });
  async function pickOther(h: Found) {
    spPicked = h.name.trim(); spHits = []; spQ = h.name; spOther = 'loading';
    try {
      const r = await fetch(`/api/dossier/${h.key}`);
      if (!r.ok) { spOther = 'unreached'; return; }
      const j = (await r.json()) as { climate?: { status?: string; months?: M[]; records?: number; landFraction?: number | null; annualRain?: { p50?: number | null } | null; gauges?: string | null; extremes?: { minP01?: number }; at?: { lat?: number } } };
      const c = j?.climate;
      spOther = c?.status === 'ok' && Array.isArray(c.months) && c.months.length === 12 ? { name: h.name, slug: h.slug, months: c.months, floorC: c.extremes?.minP01 ?? null, mm: yearRainOf(c.months, c.annualRain).mm, from: lowNoteOf(c), high: isHigh(c), lat: c.at?.lat ?? 0 } : 'none';
    } catch { spOther = 'unreached'; }
  }
  const oth = $derived(lens === 'species' && spOther && typeof spOther === 'object' ? spOther : null);
  const oS = $derived(oth ? otherShift(lat, oth.lat) : 0);
  /** The other's month drawn in column k: the same season as this habitat's month there. */
  const ocol = (f: (m: M) => number | undefined) => (oth ? Array.from({ length: 12 }, (_, k) => f(oth.months[(hm(k) + oS) % 12])) : null);
  const oDay = $derived(ocol((m) => T(m.tmax))), oNight = $derived(ocol((m) => T(m.tmin)));
  const oRain = $derived(ocol((m) => m.precipMm)), oDli = $derived(oth && oth.months.every((m) => m.dli != null) ? ocol((m) => m.dli) : null);
  const oDays = $derived(oth ? (() => { const d = dayLengths(oth.lat); return Array.from({ length: 12 }, (_, k) => d[(hm(k) + oS) % 12]); })() : null);
  const oRow = (k: string) => (k === 'day' ? oDays : k === 'rh' ? ocol((m) => m.rh) : k === 'vpd' ? ocol((m) => m.vpdKpa) : k === 'wind' ? ocol((m) => m.windMs) : k === 'cloud' ? ocol((m) => m.cloudPct) : null);
  const spLines = $derived(oth ? speciesLines({ name, other: oth.name, habitat: months, theirs: oth.months, yearMm: annualMm ?? yearRainOf(months).mm, theirYearMm: oth.mm, from: lowNoteOf({ records, landFraction: land, planted }), theirFrom: oth.from, high, theirHigh: oth.high, floorC, theirFloorC: oth.floorC, temp: fmtT, mm: (n) => rain(n, units) }) : []);
  const KIND_WORD: Record<string, string> = { greenhouse: 'a greenhouse or cold frame', windowsill: 'a windowsill (or a room, shelf, bench or tray without a lamp)', lights: 'a room, shelf, bench or tray with a lamp' };
  const sm = $derived(Array.isArray(siteData) ? siteData : null);
  const sDay = $derived(sm ? sm.map((m) => T(m.tmax)) : null), sNight = $derived(sm ? sm.map((m) => T(m.tmin)) : null);
  const sRain = $derived(sm ? sm.map((m) => m.precipMm) : null);
  const sDays = $derived(sm && siteStore.current ? dayLengths(siteStore.current.lat) : null);
  const coldBelow = $derived(sm && floorC != null ? sm.map((m) => m.tmin < floorC!) : null);
  // Round 148 (GROWERS 42 d): where the reader's figure sits against the habitat's 10th to 90th percentile for the same
  // months, one fixed line a measure (`$climate/lens-range`); in °C and mm, whatever the display, as the bands are.
  const ranged = (w: Parameters<typeof rangeLine>[0], yours: Array<number | null | undefined>, f: (m: M) => number | undefined) => rangeLine(w, yours, col(f, p10), col(f, p90));
  const all12 = (v: number | null | undefined) => Array.from({ length: 12 }, () => v);
  /** The columns of the habitat's three coolest months, in the reader's months (round 210; 80.4). */
  const winterCols = $derived.by(() => { const c = coolestMonths(months); return Array.from({ length: 12 }, (_, k) => c.includes(hm(k))); });
  const winterOnly = (v: number) => winterCols.map((w) => (w ? v : null));
  /** A windowsill's coldest night, drawn across its winter months on Temperature (round 210; 80.4), as a greenhouse's is across the year. */
  const sillT = $derived(lens === 'windowsill' && sp?.floorC != null ? T(sp.floorC) : null);
  const rangeLines = $derived.by(() => {
    const out: Array<string | null> = [];
    if (lens === 'outdoors' && sm) out.push(ranged(NIGHTS, sm.map((m) => m.tmin), (m) => m.tmin), ranged(DAYS, sm.map((m) => m.tmax), (m) => m.tmax), ranged(RAIN, sm.map((m) => m.precipMm), (m) => m.precipMm));
    if (lens === 'greenhouse' && sp?.floorRoom && !sp.floorHeld && sp.floorC != null) out.push(ranged(ROOM_NIGHT, all12(sp.floorC), (m) => m.tmin)); // a room's night alone (round 364)
    if ((lens === 'windowsill' || lens === 'lights') && spaceMol != null) out.push(ranged(LIGHT, all12(spaceMol), (m) => m.dli));
    if (lens === 'windowsill' && sp?.floorRoom && sp.floorC != null) out.push(ranged(ROOM_NIGHT, winterOnly(sp.floorC), (m) => m.tmin)); // its winter months alone (round 210; 80.4)
    return out.filter((x): x is string => !!x);
  });
  const lensLines = $derived(sm && siteStore.current ? outdoorsLines({ site: sm, siteLat: siteStore.current.lat, habitat: months, habitatLat: lat, floorC, from: lowNoteOf({ records, landFraction: land, planted }), habitatYearMm: annualMm, high, temp: (c) => `${tempN(c, units, 1)}\u00a0${tempUnit(units)}`, mm: (n) => rain(n, units), dtemp: (c) => deltaT(c, units, 1) }) : []);

  /**
   * Round 210 (the review hand-off's 80.3): with a comparison on, the reader's own figures for each month, printed where
   * the habitat's are: the read-out, the slider's words for a screen reader, the table and its CSV. Before, they were drawn
   * as unlabelled dashed lines only. Each is twelve values in the reader's months (index 0 their January), in °C, mm and
   * mol a day as stored; a month with no figure of theirs is null and printed as a dash. `who` names whose they are, and
   * `src` where they come from, for the table's caption (rule 1).
   */
  type Col = Array<number | null | undefined>;
  type Yours = { who: string; src: string; day: Col | null; night: Col | null; rain: Col | null; dli: Col | null };
  const yours = $derived.by<Yours | null>(() => {
    if (lens === 'outdoors' && sm) return { who: 'Yours', src: `your location's figures: CHELSA V2.1, 1981–2010, the 0.05° cell your location falls in${siteStore.current?.name ? ` (${siteStore.current.name})` : ''}`, day: sm.map((m) => m.tmax), night: sm.map((m) => m.tmin), rain: sm.map((m) => m.precipMm), dli: null };
    if (lens === 'greenhouse' && sp?.floorC != null) return { who: 'Yours', src: `${sp.name}'s own figure, ${sp.floorHeld ? 'the temperature it is held at' : sp.floorRoom ? 'your room at night' : 'the coldest it gets'}, kept on this device`, day: null, night: all12(sp.floorC), rain: null, dli: null };
    if (lens === 'windowsill' && sp && (sp.floorC != null || spaceMol != null)) return { who: 'Yours', src: `${sp.name}'s own figures, kept on this device; ${sp.floorRoom ? 'your room at night is set against' : 'its coldest night is drawn over'} the habitat's three coolest months`, day: null, night: sp.floorC != null ? winterOnly(sp.floorC) : null, rain: null, dli: spaceMol != null && hasDli ? all12(spaceMol) : null };
    if (lens === 'lights' && sp && spaceMol != null && hasDli) return { who: 'Yours', src: `${sp.name}'s lamp, kept on this device`, day: null, night: null, rain: null, dli: all12(spaceMol) };
    if (lens === 'species' && oth) { const at = (f: (m: M) => number) => Array.from({ length: 12 }, (_, k) => f(oth.months[(hm(k) + oS) % 12])); return { who: oth.name, src: `${oth.name}'s medians, from its page${oS ? ', its months moved six to the same season' : ''}`, day: at((m) => m.tmax), night: at((m) => m.tmin), rain: at((m) => m.precipMm), dli: oth.months.every((m) => m.dli != null) && hasDli ? at((m) => m.dli!) : null }; }
    return null;
  });
  /** "yours 1.2 °C" for a month, or nothing where the reader has no figure then. */
  const yWord = $derived(yours ? (yours.who === 'Yours' ? 'yours' : yours.who) : '');
  const yT = (v: Col | null | undefined, k: number) => (v && v[k] != null ? `${tempN(v[k]!, units, 1)}\u00a0${tu}` : null);
  const yR = (v: Col | null | undefined, k: number) => (v && v[k] != null ? rain(v[k]!, units) : null);
  const yL = (v: Col | null | undefined, k: number) => (v && v[k] != null ? `${v[k]!.toFixed(1)} DLI` : null);

  /** The dashed and solid lines on Temperature, named (round 210; 80.3): they were drawn without a word. */
  const tKey = $derived(lens === 'outdoors' && sDay ? "long dashes: your location's days, short: its nights" : lens === 'species' && oDay ? `long dashes: ${oth?.name}'s days, short: its nights` : heldT != null ? `solid ink: ${sp?.floorHeld ? 'held at' : sp?.floorRoom ? 'your room at night, for' : 'the coldest at'} ${sp?.name}` : sillT != null ? `solid ink over its winter months: ${sp?.floorRoom ? 'your room at night, for' : 'the coldest at'} ${sp?.name}` : '');
  const W = 600, R = 8;
  /**
   * Round 186 (the review hand-off's 71.1): under 500 px the charts are drawn in their own boxes, not 600 units scaled to
   * the width (a 358 px panel drew the temperature chart 77 px tall, its six ticks touching): temperature 150 px tall, rain
   * and light 110, four ticks each, one row of single-letter months. `u` is the drawing's units to a pixel there.
   */
  const narrow = $derived(chartW > 0 && chartW < 500);
  const u = $derived(narrow ? W / chartW : 1);
  const L = $derived(narrow ? Math.round(38 * u) : 46);
  const hA = $derived(narrow ? Math.round(18 * u) : s ? 30 : 16);
  const hF = $derived(narrow ? Math.round(18 * u) : 16); // the foot's strip: the letters alone
  const hT = $derived(narrow ? Math.round(150 * u) : 130), hR = $derived(narrow ? Math.round(110 * u) : 100), hL = $derived(narrow ? Math.round(110 * u) : 90);
  const TICKS = $derived(narrow ? 4 : MAX_TICKS);
  const x = (k: number) => L + ((k + 0.5) * (W - L - R)) / 12;
  const cw = $derived((W - L - R) / 12);
  const y = (v: number, sc: { lo: number; hi: number }, h: number, top = 6, bot = 6) => top + ((sc.hi - v) / (sc.hi - sc.lo)) * (h - top - bot);
  const path = (vals: Array<number | null | undefined>, sc: { lo: number; hi: number }, h: number) => vals.map((v, k) => (v == null || !Number.isFinite(v) ? '' : `${k && vals[k - 1] != null && Number.isFinite(vals[k - 1]) ? 'L' : 'M'}${x(k).toFixed(1)},${y(v, sc, h).toFixed(1)}`)).join('');
  const band = (lo: Array<number | undefined>, hi: Array<number | undefined>, sc: { lo: number; hi: number }, h: number) => {
    if (lo.some((v) => v == null) || hi.some((v) => v == null)) return '';
    const up = hi.map((v, k) => `${k ? 'L' : 'M'}${x(k).toFixed(1)},${y(v!, sc, h).toFixed(1)}`).join('');
    const down = lo.map((v, k) => [k, v] as const).reverse().map(([k, v]) => `L${x(k).toFixed(1)},${y(v!, sc, h).toFixed(1)}`).join('');
    return `${up}${down}Z`;
  };

  // Temperature: days and nights, each with its band, and the cold floor.
  const tDay = $derived(col((m) => T(m.tmax), months)), tNight = $derived(col((m) => T(m.tmin), months));
  const tDay10 = $derived(col((m) => T(m.tmax), p10)), tDay90 = $derived(col((m) => T(m.tmax), p90));
  const tN10 = $derived(col((m) => T(m.tmin), p10)), tN90 = $derived(col((m) => T(m.tmin), p90));
  // Round 182 (68.16): every axis's step chosen in the reader's unit, 1, 2 or 5 times a power of ten, at most six ticks.
  const tSc = $derived(niceAxis([...tDay90, ...tN10, ...(floorC != null ? [T(floorC)] : []), ...(sDay ?? []), ...(sNight ?? []), ...(heldT != null ? [heldT] : []), ...(sillT != null ? [sillT] : []), ...((oDay ?? []) as number[]), ...((oNight ?? []) as number[])] as number[], false, TICKS, 1));
  // Rain: bars of the median, a whisker for the spread; the axis from zero.
  const rMm = $derived(col((m) => m.precipMm, months)), r10 = $derived(col((m) => m.precipMm, p10)), r90 = $derived(col((m) => m.precipMm, p90));
  /** Rain's axis chosen in inches for a reader in inches, then drawn in millimetres: its ticks are round in the unit read. */
  const rK = $derived(units === 'us' ? 25.4 : 1);
  const rAx = $derived(niceAxis([...(r90 as number[]), ...(sRain ?? []), ...((oRain ?? []) as number[])].map((v) => v / rK), true, TICKS, units === 'us' ? 0.1 : 1));
  const rSc = $derived({ lo: rAx.lo * rK, hi: rAx.hi * rK, ticks: rAx.ticks.map((t) => t * rK) });
  // Light: DLI with its band.
  const hasDli = $derived(months.every((m) => m.dli != null));
  /** Round 137: cloud cover in the table where every month holds it. */
  const hasCloud = $derived(months.every((m) => m.cloudPct != null));
  const lDli = $derived(col((m) => m.dli, months)), l10 = $derived(col((m) => m.dli, p10)), l90 = $derived(col((m) => m.dli, p90));
  const lSc = $derived(hasDli ? niceAxis([...(l10 as number[]), ...(l90 as number[]), ...(spaceMol != null ? [spaceMol] : []), ...((oDli ?? []) as number[])], true, TICKS, 1) : null);
  // The small charts' rows: what each draws (its scale is made below, from all of it).
  const rows = $derived([
    { k: 'day' as SmallKey, label: 'Day length', unit: 'h', v: Array.from({ length: 12 }, (_, k) => days[hm(k)]), lo: null as Array<number | undefined> | null, hi: null as Array<number | undefined> | null, d: 1 },
    { k: 'rh' as SmallKey, label: 'Humidity', unit: '%', v: col((m) => m.rh, months), lo: col((m) => m.rh, p10), hi: col((m) => m.rh, p90), d: 0 },
    { k: 'vpd' as SmallKey, label: 'Dryness of the air', unit: 'kPa', v: col((m) => m.vpdKpa, months), lo: col((m) => m.vpdKpa, p10), hi: col((m) => m.vpdKpa, p90), d: 2 },
    { k: 'wind' as SmallKey, label: 'Wind', unit: 'm/s', v: col((m) => m.windMs, months), lo: col((m) => m.windMs, p10), hi: col((m) => m.windMs, p90), d: 1 },
    // Round 137 (SPECIES 24): CHELSA V2.1's cloud area fraction, drawn only where every month holds it (a page read before has none).
    { k: 'cloud' as SmallKey, label: 'Cloud cover', unit: '%', v: col((m) => m.cloudPct, months), lo: col((m) => m.cloudPct, p10), hi: col((m) => m.cloudPct, p90), d: 0 }
  ].filter((r) => r.v.every((v) => v != null)));
  /**
   * Rounds 165 and 166 (the charts hand-off's 59 and 60): each small chart on its own scale, made from everything it draws
   * (the months, the spread, and the reader's figures under "Compare with"), never tighter than its measure's minimum span
   * (`$climate/small-scale`). No figure is drawn anywhere but at its own height; until round 164 a month beyond a fixed
   * span was drawn at its edge.
   */
  const scaled = $derived(rows.map((r) => ({ ...r, sc: smallScale(r.k, [...r.v, ...(r.lo ?? []), ...(r.hi ?? []), ...(oRow(r.k) ?? []), ...(r.k === 'day' && sDays ? sDays : [])]) })));
  const fmt = (v: number | undefined, d: number) => (v == null ? '–' : v.toFixed(d));
  const now10 = (lo: Array<number | undefined> | null, hi: Array<number | undefined> | null, d: number) => (lo && hi && lo[now] != null && hi[now] != null ? `${fmt(lo[now], d)}–${fmt(hi[now], d)}` : '');

  // The halves, in sentences: days, nights, how far apart, the rain against the twelve months' sum (round 404: never the page's yearly figure), humidity, light, day length.
  const halves = $derived(yearHalves(months, year));
  const yearRain = $derived(months.reduce((a, m) => a + m.precipMm, 0));
  /**
   * Round 182 (the review hand-off's 68.6, 68.14 and 68.22): a half's months as runs that may cross the new year and may
   * be more than one ("November to April"; "March to June; September and October"). The first and last of a calendar-
   * sorted list printed "Jan to Dec" for nearly every page's half that holds December and January.
   */
  const runText = (ms: number[], shiftBy: number) => monthRunsText(ms.map((m) => (m - 1 + 12 - shiftBy) % 12));
  /** Round 182 (68.42): a printed temperature, the true minus; and a difference worked from the two figures as printed. */
  const tN = (v: number | undefined) => (v == null ? '–' : trueMinus(String(v)));
  const half = (h: NonNullable<typeof halves>[number]) => {
    const habit = runText(h.months, 0);
    const yours = s ? runText(h.months, s) : null;
    const dayP = Number(fixed(units === 'us' ? cToF(h.dayC) : h.dayC, 0)), nightP = Number(fixed(units === 'us' ? cToF(h.nightC) : h.nightC, 0));
    const word = h.kind === 'wet' ? 'The wet months' : h.kind === 'dry' ? 'The dry months' : h.kind === 'warmer' ? 'The warmer six months' : 'The cooler six months';
    const dl = h.months.map((m) => days[m - 1]);
    return `${word}, ${habit} at the habitat${yours ? ` (${yours} in your months)` : ''}: days of ${tempN(h.dayC, units, 0)}\u00a0${tu} and nights of ${tempN(h.nightC, units, 0)}\u00a0${tu}, ${dayP - nightP}\u00a0${tu} apart; ${rain(h.rainMm, units)}${rainTail(high)}, ${yearRain > 0 ? Math.round((h.rainMm / yearRain) * 100) : 0}% of the twelve typical months' rain${h.rh != null ? `; humidity ${Math.round(h.rh)}%` : ''}${h.dli != null ? `; light ${Math.round(h.dli)} DLI` : ''}; days ${Math.min(...dl).toFixed(1)} to ${Math.max(...dl).toFixed(1)}\u00a0h long.`;
  };

  /** What the read-out says, for a screen reader too: the month, whose, and each chart's figure for it. */
  const also = (v: string | null) => (v ? ` (${yWord} ${v})` : '');
  const readText = $derived(`${MONTH[sel]}${s ? `, ${MONTH[hm(sel)]} at the habitat` : ''}: days ${tN(tDay[sel])}\u00a0${tu}${also(yT(yours?.day, sel))}, nights ${tN(tNight[sel])}\u00a0${tu}${also(yT(yours?.night, sel))}, rain ${rain(rMm[sel] ?? 0, units)}${rainTail(high)}${also(yR(yours?.rain, sel))}${lSc ? `, light ${fmt(lDli[sel], 0)} DLI${also(yL(yours?.dli, sel))}` : ''}`);
  // Small charts: each on its own scale (rounds 165 and 166), drawn 240 units wide.
  const SW = 240, SL = 2, SR = 2;
  const xs = (k: number) => SL + ((k + 0.5) * (SW - SL - SR)) / 12;
  const scw = (SW - SL - SR) / 12;
  const spath = (vals: Array<number | null | undefined>, sc: { lo: number; hi: number }, h: number) => vals.map((v, k) => (v == null || !Number.isFinite(v) ? '' : `${k && vals[k - 1] != null && Number.isFinite(vals[k - 1]) ? 'L' : 'M'}${xs(k).toFixed(1)},${y(v, sc, h).toFixed(1)}`)).join('');
  const sband = (lo: Array<number | undefined>, hi: Array<number | undefined>, sc: { lo: number; hi: number }, h: number) => {
    if (lo.some((v) => v == null) || hi.some((v) => v == null)) return '';
    const up = hi.map((v, k) => `${k ? 'L' : 'M'}${xs(k).toFixed(1)},${y(v!, sc, h).toFixed(1)}`).join('');
    const down = lo.map((v, k) => [k, v] as const).reverse().map(([k, v]) => `L${xs(k).toFixed(1)},${y(v!, sc, h).toFixed(1)}`).join('');
    return `${up}${down}Z`;
  };
  const selRange = (lo: Array<number | undefined> | null, hi: Array<number | undefined> | null, d: number) => (lo && hi && lo[sel] != null && hi[sel] != null ? `${fmt(lo[sel], d)}–${fmt(hi[sel], d)}` : '');

  /** Round 334: rain in the CSV as the table prints it in inches (two decimals under an inch, one from an inch up); millimetres as held. */
  const rC = (mm: number) => (units === 'us' ? rain(mm, units).replace(/\s(mm|in)$/, '') : mm);
  /** The reader's columns for the table and the CSV (round 210; 80.3): one a measure they hold. */
  const yCols = $derived.by(() => {
    if (!yours) return [] as Array<{ key: string; head: string; unit: string; cell: (k: number) => string; csv: (k: number) => string | number }>;
    const w = yours.who;
    const out: Array<{ key: string; head: string; unit: string; cell: (k: number) => string; csv: (k: number) => string | number }> = [];
    const t = (v: Col) => ({ cell: (k: number) => (v[k] == null ? '–' : tempN(v[k]!, units, 0)), csv: (k: number) => (v[k] == null ? '' : T(v[k]!)) });
    if (yours.day) out.push({ key: 'day', head: `${w}, day`, unit: tu, ...t(yours.day) });
    if (yours.night) out.push({ key: 'night', head: `${w}, ${lens === 'greenhouse' ? (sp?.floorRoom ? 'room at night' : 'held') : sp?.floorRoom && lens === 'windowsill' ? 'room at night' : 'night'}`, unit: tu, ...t(yours.night) });
    if (yours.rain) { const v = yours.rain; out.push({ key: 'rain', head: `${w}, rain`, unit: rainUnit(units), cell: (k) => (v[k] == null ? '–' : rain(v[k]!, units).replace(/\s(mm|in)$/, '')), csv: (k) => (v[k] == null ? '' : rC(v[k]!)) }); }
    if (yours.dli) { const v = yours.dli; out.push({ key: 'dli', head: `${w}, light`, unit: 'DLI', cell: (k) => (v[k] == null ? '–' : v[k]!.toFixed(1)), csv: (k) => (v[k] == null ? '' : +v[k]!.toFixed(2)) }); }
    return out;
  });
  // The table as shown, as CSV, made here in the browser.
  function csv() {
    // Round 210 (80.3): the reader's own columns after the habitat's, while a comparison is on, named as the table names them.
    const yc = yCols;
    const head = ['month', 'habitat month', `day ${tu}`, `day p10`, `day p90`, `night ${tu}`, 'night p10', 'night p90', `day to night ${tu}`, `rain ${rainUnit(units)}`, 'rain p10', 'rain p90', 'DLI', 'RH %', 'VPD kPa', 'wind m/s', 'day length h', ...(hasCloud ? ['cloud %'] : []), ...yc.map((c) => `${c.head} ${c.unit}`.replace(/"/g, "'")).map((h) => (h.includes(',') ? `"${h}"` : h))];
    const lines = Array.from({ length: 12 }, (_, k) => { const h = hm(k); const m = months[h], a = p10[h], b = p90[h]; return [MON[k], MON[h], T(m.tmax), T(a.tmax), T(b.tmax), T(m.tmin), T(a.tmin), T(b.tmin), dayToNight(m, units), rC(m.precipMm), rC(a.precipMm), rC(b.precipMm), m.dli ?? '', m.rh ?? '', m.vpdKpa ?? '', m.windMs ?? '', days[h], ...(hasCloud ? [m.cloudPct ?? ''] : []), ...yc.map((c) => c.csv(k))].join(','); });
    const blob = new Blob([`# ${name}, the habitat's months (median, 10th and 90th percentile across the range; day to night is the median day less the median night); ${src}${yours ? `; ${yours.who === 'Yours' ? 'yours' : yours.who}: ${yours.src}`.replace(/\n/g, ' ') : ''}\n${head.join(',')}\n${lines.join('\n')}\n`], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${name.replace(/\s+/g, '-').toLowerCase()}-months.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
</script>

<section class="yp" aria-label="The year at the habitat" id="year-panel">
  <!-- Where "At home, aim for" was (round 129; SPECIES 20): an address kept, so a link to #at-home lands on the panel. -->
  <span id="at-home" class="athome-anchor"></span>
  <!-- Round 158 (the look hand-off's 52): one toolbar, where there were four rows of controls: Compare with (one control
       that opens the same choices on a phone), My months or Its months, the units, Chart or Table. -->
  <div class="ytool">
    <div class="yps lensbtns" role="group" aria-label="Compare with" id="lens-row">
      <span class="small muted lenslab">Compare with</span>
      {#each LENS_VIEWS as v (v.k)}<button type="button" aria-pressed={lens === v.k} onclick={() => pick(v.k)}>{v.label}</button>{/each}
    </div>
    <label class="lenssel"><span class="small muted">Compare with</span> <select value={lens} onchange={(e) => { const v = (e.currentTarget as HTMLSelectElement).value; if (isLensView(v)) pick(v); }}>{#each LENS_VIEWS as v (v.k)}<option value={v.k}>{v.label}</option>{/each}</select></label>
    <div class="ytool2">
      {#if shift || ask || kept}
        <div class="yps" role="group" aria-label="Whose months">
          <button type="button" id="yp-mine" aria-pressed={mine && !ask} aria-expanded={ask ? asking : undefined} onclick={pressMine}>My months</button>
          <button type="button" aria-pressed={!mine || ask} aria-disabled={lens !== 'none' && !ask} title={lens !== 'none' && !ask ? 'Held on your months while comparing: the year at your location is in your months' : undefined} onclick={() => { if (ask) asking = false; else if (lens === 'none') choose(false); }}>Its months</button>
        </div>
      {/if}
      <UnitSwitch back={slug ? `/species/${slug}#year-panel` : '/'} />
      <div class="yps" role="group" aria-label="Chart or table">
        <button type="button" aria-pressed={view === 'chart'} onclick={() => show('chart')}>Chart</button>
        <button type="button" aria-pressed={view === 'table'} onclick={() => show('table')}>Table</button>
      </div>
    </div>
  </div>

  {#if ask && asking}<p class="small yask"><HemiChoice id="year-ask" onpick={answered} /></p>{/if}

  {#snippet where()}
    {#if rangeLines.length}<div class="lensrange" id="lens-range">{#each rangeLines as t, i (i)}<p>{t}</p>{/each}<p class="small muted">{RANGE_NOTE}</p></div>{/if}
  {/snippet}
  {#if lens === 'outdoors'}
    <div class="lenscard" id="lens-card" role="status">
      {#if !siteStore.current}
        <!-- Round 272 (UX-5 5.1): set in place, from the "where you grow" sheet; with no sheet yet (no scripts, or before it
             is mounted) the link goes to Growing it's Outdoors panel, as it did. -->
        <p><a href="#growing-outdoors" id="lens-set-site" onclick={(e) => { if (openWhere('outdoors')) e.preventDefault(); }}>Set your location</a> to compare.</p>
      {:else if siteData === 'loading' || siteData == null}
        <p class="muted">Reading your location's climate…</p>
      {:else if siteData === 'sea'}
        <p>Your location's cell has no land climate in the grid (it counts as sea), so there is nothing to put beside the habitat's.</p>
      {:else if siteData === 'unreached'}
        <p>Your location's climate was not reached just now, so nothing is compared. <button type="button" class="linkish" onclick={() => siteTry++}>Try again</button></p>
      {:else}
        {#each lensLines as l (l.k)}<p id="lens-{l.k}">{l.text}</p>{/each}
        {@render where()}
        <p class="small muted">{CLOSING} Your location's figures: CHELSA V2.1, 1981–2010, the 0.05° cell your location falls in{siteStore.current.name ? ` (${siteStore.current.name})` : ''}, drawn dashed. Only the one-degree square around it was asked of this site.</p>
      {/if}
    </div>
  {:else if lens === 'species'}
    <div class="lenscard" id="lens-card">
      <label class="small lensspace" for="lens-sp-q">Another species</label>
      <input id="lens-sp-q" type="search" autocomplete="off" placeholder="A species' name" bind:value={spQ} oninput={() => { if (spOther && typeof spOther === 'object' && spQ !== spOther.name) spOther = null; }} aria-controls="lens-sp-hits" />
      {#if spHits.length}
        <ul class="lenshits" id="lens-sp-hits">{#each spHits as h (h.key)}<li><button type="button" class="linkish" onclick={() => pickOther(h)}>{h.name}</button>{#if h.common}{' '}<span class="small muted">· {h.common}</span>{/if}</li>{/each}</ul>
      {/if}
      <div role="status">
        {#if spOther === 'loading'}<p class="muted">Reading its page…</p>
        {:else if spOther === 'none'}<p>Its page has no habitat climate, so nothing is compared.</p>
        {:else if spOther === 'unreached'}<p>Its page was not reached just now, so nothing is compared.</p>
        {:else if oth}
          {#if oS}<p class="small muted" id="lens-sp-shift">{oth.name} grows wild in the other hemisphere: its months are moved six, so each is drawn in its own season.</p>{/if}
          {#each spLines as l (l.k)}<p id="lens-sp-{l.k}">{l.text}</p>{/each}
          <p class="small muted">{CLOSING} {oth.name}'s medians are drawn dashed, without their bands. <a href="/compare?s={slug},{oth.slug}" id="lens-sp-full">The full comparison</a></p>
        {:else}<p class="small muted">Type a name to set its habitat's year beside this one.</p>{/if}
      </div>
    </div>
  {:else if lens !== 'none'}
    <div class="lenscard" id="lens-card" role="status">
      {#if !collection.ready}
        <p class="muted">Opening your collection…</p>
      {:else if !here}
        <p id="lens-ask"><a href="/places" onclick={(e) => { if (openWhere(lens as 'greenhouse' | 'windowsill' | 'lights')) e.preventDefault(); }}>Add {KIND_WORD[lens]}</a> to compare.</p>
      {:else}
        {#if fits.length > 1}
          <label class="small lensspace">Your space <select id="lens-space" bind:value={spaceId}>{#each fits as x (x.l.id)}<option value={x.l.id}>{x.l.name}</option>{/each}</select></label>
        {:else}
          <p class="small muted">Your space: {here.l.name}</p>
        {/if}
        {#if lens === 'greenhouse'}
          {#if sp?.floorC == null}
            <p id="lens-ask">Set the temperature {here.l.name} is held at, or bottoms out at, on <a href={editHref(here.l.id)}>its page</a> to compare.</p>
          {:else}
            {#each ghLines as l (l.k)}<p id="lens-{l.k}">{l.text}</p>{/each}
            {#each lensLines.filter((l) => l.k === 'nights') as l (l.k)}<p id="lens-site">Outdoors, {l.text.charAt(0).toLowerCase()}{l.text.slice(1)}</p>{/each}
            {@render where()}
            <p class="small muted">{GLASS}</p>
          {/if}
        {:else if lens === 'windowsill'}
          {#each wsLines as l (l.k)}<p id="lens-{l.k}">{l.text}</p>{/each}
          {#if sp?.ppfd == null || sp.lightHours == null}<p id="lens-ask">Set the light at {here.l.name} and its hours on <a href={editHref(here.l.id)}>its page</a> (in µmol/m²/s or lux) to compare its light.</p>{/if}
          {#if sp?.floorC == null}<p id="lens-ask-night">Set {here.l.name}'s coldest temperature on <a href={editHref(here.l.id)}>its page</a> to compare its winter night.</p>{/if}
          {@render where()}
          {#if wsLines.length}<p class="small muted">mol/m²/day = µmol/m²/s × hours × 3,600 ÷ 1,000,000.</p>{/if}
        {:else if lens === 'lights'}
          {#each ltLines as l (l.k)}<p id="lens-{l.k}">{l.text}</p>{/each}
          {@render where()}
          {#if sp?.ppfd == null || sp.lightHours == null}<p id="lens-ask">Set your lamp's light at the plant and its hours on <a href={editHref(here.l.id)}>{here.l.name}'s page</a> to mark it in the table.</p>{/if}
        {/if}
        {#if ask}<p class="small muted" id="lens-months">The months are the habitat's own{year?.south == null ? '' : ` (${year.south ? 'southern' : 'northern'} hemisphere)`} until you say which hemisphere you grow in.</p>{/if}
        <p class="small muted">{CLOSING} Your figures are the space's own, or the nearest space above it that sets them, and stay on this device unless you turn on sync.</p>
      {/if}
      {#if lens === 'lights' && table}
        <div class="scroll-x" role="region" aria-label="What its habitat's light comes to, under open sky">
          <table class="wx lamptable" id="lamp-table">
            <caption class="small muted">What its habitat&rsquo;s light comes to, under open sky</caption>
            <thead><tr><th scope="col">µmol/m²/s at the plant</th>{#each LAMP_HOURS as h (h)}<th scope="col">{h}&nbsp;h</th>{/each}</tr></thead>
            <tbody>{#each table.rows as r, i (r.label)}<tr><th scope="row">{r.label}</th>{#each r.cells as c, j (j)}<td class:mine={mark?.[0] === i && mark?.[1] === j}>{c}{#if mark?.[0] === i && mark?.[1] === j}<span class="sr"> (your lamp)</span>{/if}</td>{/each}</tr>{/each}</tbody>
          </table>
        </div>
        <p class="small muted">Its darkest month, {table.dark.toFixed(1)}&nbsp;mol/m²/day, is the least light the habitat's open sky gives in any month, and a lamp is usually held at one setting. µmol/m²/s = mol/m²/day × share × 1,000,000 ÷ (hours × 3,600).</p>
      {/if}
    </div>
  {/if}
  {#if view === 'chart'}
    <p class="readout" id="year-readout" aria-hidden="true"><b>{MONTH[sel]}</b>{#if s}{' '}for you · {MONTH[hm(sel)]} at the habitat{:else}{' '}at the habitat{year?.south == null ? '' : ` (${year.south ? 'southern' : 'northern'} hemisphere)`}{/if}{' '}<span class="ro w">days {tN(tDay[sel])}&nbsp;{tu}{#if yT(yours?.day, sel)}<span class="yo"> · {yWord} {yT(yours?.day, sel)}</span>{/if}</span>{' '}<span class="ro c">nights {tN(tNight[sel])}&nbsp;{tu}{#if yT(yours?.night, sel)}<span class="yo"> · {yWord} {yT(yours?.night, sel)}</span>{/if}</span>{' '}<span class="ro r">rain {rain(rMm[sel] ?? 0, units)}{spread(rMm[sel], r10[sel], r90[sel]) ? ` (${rain(r10[sel] ?? 0, units)}–${rain(r90[sel] ?? 0, units)})` : ''}{#if yR(yours?.rain, sel)}<span class="yo"> · {yWord} {yR(yours?.rain, sel)}</span>{/if}</span>{#if lSc}{' '}<span class="ro l">light {fmt(lDli[sel], 0)} DLI{#if yL(yours?.dli, sel)}<span class="yo"> · {yWord} {yL(yours?.dli, sel)}</span>{/if}</span>{/if}</p>
    <!-- The charts are one control: the month shown, moved by a pointer, a tap or the arrow keys; a screen reader hears the
         month and its figures. The figures themselves are the table's, read by assistive technology always. -->
    <div class="charts" role="slider" tabindex="0" aria-label="Month shown" aria-valuemin={1} aria-valuemax={12} aria-valuenow={sel + 1} aria-valuetext={readText} style="--fsu: {fsu}px" bind:clientWidth={chartW} onpointermove={onPointer} onclick={onTap} onkeydown={onKey}>
      <svg viewBox="0 0 {W} {hA}" class="axis" aria-hidden="true" data-w={W} data-l={L} data-r={R}>
        <rect x={x(sel) - cw / 2} y="0" width={cw} height={hA} class="nowcol" />
        <!-- Round 186 (71.1): on a phone one row of single letters; the habitat's month is the read-out's. -->
        {#each MON as m, k (k)}<text x={x(k)} y={12 * u} text-anchor="middle">{narrow ? m[0] : m}</text>{#if s && !narrow}<text x={x(k)} y="26" text-anchor="middle" class="hab">{MON[hm(k)]}</text>{/if}{/each}
      </svg>
      <p class="chartname">Temperature, {tu} <span class="key"><span class="kd">— days</span> <span class="kn">- - nights</span>{#if floorC != null}{' · dotted: the cold floor'}{/if}{#if tKey}<span class="ky" id="yours-key"> · {tKey}</span>{/if}</span></p>
      <svg viewBox="0 0 {W} {hT}" aria-hidden="true" data-w={W} data-l={L} data-r={R}>
        <rect x={x(sel) - cw / 2} y="0" width={cw} height={hT} class="nowcol" />
        {#each tSc.ticks as t (t)}<line x1={L} x2={W - R} y1={y(t, tSc, hT)} y2={y(t, tSc, hT)} class="grid" /><text x={L - 6} y={y(t, tSc, hT) + 4 * u} text-anchor="end">{tickText(t, tSc.step)}</text>{/each}
        <path d={band(tDay10, tDay90, tSc, hT)} class="bandw" />
        <path d={band(tN10, tN90, tSc, hT)} class="bandc" />
        <path d={path(tDay, tSc, hT)} class="linew" />
        <path d={path(tNight, tSc, hT)} class="linec dashed" />
        {#if floorC != null}<line x1={L} x2={W - R} y1={y(T(floorC), tSc, hT)} y2={y(T(floorC), tSc, hT)} class="floor" />{/if}
        {#if sDay && sNight}<path d={path(sDay, tSc, hT)} class="sitew" /><path d={path(sNight, tSc, hT)} class="sitec" />{/if}
        {#if oDay && oNight}<path d={path(oDay, tSc, hT)} class="sitew" /><path d={path(oNight, tSc, hT)} class="sitec" />{/if}
        {#if heldT != null}<line x1={L} x2={W - R} y1={y(heldT, tSc, hT)} y2={y(heldT, tSc, hT)} class="heldline" />{/if}
        {#if sillT != null}{#each winterCols as w, k (k)}{#if w}<line x1={x(k) - cw / 2} x2={x(k) + cw / 2} y1={y(sillT, tSc, hT)} y2={y(sillT, tSc, hT)} class="heldline sill" />{/if}{/each}{/if}
        {#if coldBelow}{#each coldBelow as b, k (k)}{#if b}<rect x={x(k) - cw * 0.4} y={hT - 6 * u} width={cw * 0.8} height={5 * u} class="belowfloor" />{/if}{/each}{/if}
      </svg>
      <p class="chartname">Rain, {rainUnit(units)}{rainTail(high)}{#if (lens === 'outdoors' && sRain) || oRain}<span class="key ky"> · dashed bars: {lens === 'species' && oth ? oth.name : 'your location'}</span>{/if}</p>
      <svg viewBox="0 0 {W} {hR}" aria-hidden="true" data-w={W} data-l={L} data-r={R}>
        <rect x={x(sel) - cw / 2} y="0" width={cw} height={hR} class="nowcol" />
        {#each rSc.ticks as t (t)}<line x1={L} x2={W - R} y1={y(t, rSc, hR)} y2={y(t, rSc, hR)} class="grid" /><text x={L - 6} y={y(t, rSc, hR) + 4 * u} text-anchor="end">{tickText(t / rK, rAx.step)}</text>{/each}
        {#each rMm as v, k (k)}<rect x={x(k) - cw * 0.3} width={cw * 0.6} y={y(v ?? 0, rSc, hR)} height={Math.max(0, y(0, rSc, hR) - y(v ?? 0, rSc, hR))} class="barc" /><line x1={x(k)} x2={x(k)} y1={y(r90[k] ?? 0, rSc, hR)} y2={y(r10[k] ?? 0, rSc, hR)} class="whisk" />{/each}
        {#if oRain}{#each oRain as v, k (k)}{#if v != null}<line x1={x(k) - cw * 0.38} x2={x(k) + cw * 0.38} y1={y(v, rSc, hR)} y2={y(v, rSc, hR)} class="siterain" />{/if}{/each}{/if}
        {#if sRain}{#each sRain as v, k (k)}<line x1={x(k) - cw * 0.38} x2={x(k) + cw * 0.38} y1={y(v, rSc, hR)} y2={y(v, rSc, hR)} class="siterain" />{/each}{/if}
      </svg>
      {#if lSc}
        <p class="chartname">Light, DLI under open sky <span class="muted mean">the year's mean {fmt((lDli as number[]).reduce((t: number, v: number) => t + v, 0) / 12, 1)}&nbsp;mol/m²/day</span>{#if spaceMol != null || oDli}<span class="key ky"> · {spaceMol != null ? `solid ink: ${sp?.name ?? 'your space'}, ${spaceMol.toFixed(1)}\u00a0mol/m²/day` : `dashed: ${oth?.name ?? ''}`}</span>{/if}</p>
        <svg viewBox="0 0 {W} {hL}" aria-hidden="true" data-w={W} data-l={L} data-r={R}>
          <rect x={x(sel) - cw / 2} y="0" width={cw} height={hL} class="nowcol" />
          {#each lSc.ticks as t (t)}<line x1={L} x2={W - R} y1={y(t, lSc, hL)} y2={y(t, lSc, hL)} class="grid" /><text x={L - 6} y={y(t, lSc, hL) + 4 * u} text-anchor="end">{tickText(t, lSc.step)}</text>{/each}
          <path d={band(l10, l90, lSc, hL)} class="bandl" />
          <path d={path(lDli, lSc, hL)} class="linel" />
          {#if oDli}<path d={path(oDli, lSc, hL)} class="sitew" />{/if}
          {#if spaceMol != null}<line x1={L} x2={W - R} y1={y(spaceMol, lSc, hL)} y2={y(spaceMol, lSc, hL)} class="heldline" />{/if}
        </svg>
      {/if}
      <!-- Round 260 (the UX hand-off's 94.1): the month letters again at the stack's foot, under its last chart, so the bars
           can be read by month once the strip at the top has scrolled away (482 px of charts on a phone). -->
      <svg viewBox="0 0 {W} {hF}" class="axis foot" aria-hidden="true" data-w={W} data-l={L} data-r={R}>
        <rect x={x(sel) - cw / 2} y="0" width={cw} height={hF} class="nowcol" />
        {#each MON as m, k (k)}<text x={x(k)} y={12 * u} text-anchor="middle">{narrow ? m[0] : m}</text>{/each}
      </svg>
      <!-- Round 270 (UX-5 part 2): from 900 px the month table's figures in twelve columns under the chart's months, at the
           chart's own x; the table below stays the text a screen reader hears. -->
      <div class="mcolw">
      <svg viewBox="0 0 {W} {lSc ? 60 : 46}" class="mcols" aria-hidden="true" data-w={W} data-l={L} data-r={R}>
        <rect x={x(sel) - cw / 2} y="0" width={cw} height={lSc ? 60 : 46} class="nowcol" />
        {#each [['Day', 'mw', tDay.map(tN)], ['Night', 'mc', tNight.map(tN)], ['Rain', 'mr', rMm.map((v) => (v == null ? '–' : units === 'us' ? (v / 25.4).toFixed(1) : String(Math.round(v))))], ...(lSc ? [['DLI', 'ml', lDli.map((v) => (v == null ? '–' : fmt(v, 0)))]] : [])] as row, i (row[0])}
          <text x={L - 6} y={12 + 14 * i} text-anchor="end">{row[0]}</text>
          {#each row[2] as v, k (k)}<text x={x(k)} y={12 + 14 * i} text-anchor="middle" class={row[1] as string}>{v}</text>{/each}
        {/each}
      </svg>
      </div>
      <!-- Small charts in a row (five across on a desktop, two on a phone), each on its own scale (rounds 165 and 166), with the read-out month's figure. -->
      <div class="smalls">
        {#each scaled as r (r.k)}
          <div class="small1" data-k={r.k} data-lo={r.sc.lo} data-hi={r.sc.hi} data-wider={r.sc.wider}>
            <p class="chartname thin">{r.label}, {r.unit}</p>
            <p class="srange">{fmt(Math.min(...(r.v as number[])), r.d)}–{fmt(Math.max(...(r.v as number[])), r.d)} over the year</p>
            <!-- Round 186 (71.4): each chart prints its scale's two ends at its right edge, where "wider scale" said only that
                 it differed. -->
            <div class="sbox"><span class="send hi" aria-hidden="true">{fmt(r.sc.hi, r.d)}</span><span class="send lo" aria-hidden="true">{fmt(r.sc.lo, r.d)}</span>
            <svg viewBox="0 0 {SW} 48" preserveAspectRatio="none" class="thinsvg" aria-hidden="true" data-w={SW} data-l={SL} data-r={SR}>
              <rect x={xs(sel) - scw / 2} y="0" width={scw} height="48" class="nowcol" />
              {#if r.lo && r.hi}<path d={sband(r.lo, r.hi, r.sc, 48)} class="bandc" />{/if}
              <path d={spath(r.v, r.sc, 48)} class="linec" />
              <!-- The reader's figures: a month they do not hold is a gap, never a point at the foot of the chart. -->
              {#if oRow(r.k)}<path d={spath(oRow(r.k)!, r.sc, 48)} class="sitec" />{/if}
              {#if r.k === 'day' && sDays}<path d={spath(sDays, r.sc, 48)} class="sitec" />{/if}
            </svg></div>
            <p class="sfig"><span class="sm">{MON[sel]}</span> {fmt(r.v[sel], r.d)}{selRange(r.lo, r.hi, r.d) ? ` (${selRange(r.lo, r.hi, r.d)})` : ''}</p>
          </div>
        {/each}
      </div>
    </div>
  {/if}

  {#if view === 'table'}
    <p class="small"><button type="button" class="linkish" onclick={csv}>CSV</button> · <a href="/api/dossier/{dossierKey}">JSON</a></p>
  {/if}
  <!-- The table is the charts' text: shown with Table, and read by assistive technology always. -->
  <!-- Round 256 (the UX hand-off's 93.1): the sentence a cell holds is a paragraph above the scroller, wrapped at the
       screen's width (as the table's caption it was the table's width, cut mid-word at a phone's edge); the table is
       described by it, and its own caption is short. -->
  <p class="small muted" class:sr={view === 'chart'} id="bymonth-what">Each cell: the month's median across the habitat's grid cells and, under it where it differs, the 10th to 90th percentile across them.{#if s}{' '}Under your month, the habitat's own.{/if}{#if yours} <span class="ycap" id="yours-caption">{yours.who === 'Yours' ? 'Yours' : yours.who}: {yours.src}.</span>{/if}</p>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <div class="scroll-x" class:cue={view === 'table'} class:end={atEnd} class:sr={view === 'chart'} bind:this={scroller} onscroll={measure} tabindex={view === 'table' ? 0 : -1} role="region" aria-label="Habitat climate by month">
    <table class="wx bymonth" aria-describedby="bymonth-what">
      <!-- Round 219 (the review hand-off's 84.4): the table is the charts' only text for a blind reader, so it says what a
           cell holds (the paragraph above, since round 256), each month is its row's header, and each span is named as the
           10th to 90th percentile. -->
      <caption class="small muted">Habitat climate by month</caption>
      <thead><tr><th scope="col">Month</th><th scope="col">Day {tu}</th><th scope="col">Night {tu}</th><th scope="col">Day to night {tu}</th><th scope="col">Rain {rainUnit(units)}{rainTail(high)}</th><th scope="col">Light, DLI</th><th scope="col">Humidity, %</th><th scope="col">Dryness of the air, kPa</th><th scope="col">Wind m/s</th><th scope="col">Day h</th>{#if hasCloud}<th scope="col">Cloud %</th>{/if}{#each yCols as c (c.key)}<th scope="col" class="ycol">{c.head} {c.unit}</th>{/each}</tr></thead>
      <tbody>
        {#each MON as mo, k (k)}
          {@const h = hm(k)}
          <tr class:now={k === now}><th scope="row">{mo}{#if s}<span class="pp"><span class="sr">,{' '}</span>{MON[h]} there</span>{/if}</th><td>{tempN(months[h].tmax, units, 0)}{#if spread(tempN(months[h].tmax, units, 0), tempN(p10[h].tmax, units, 0), tempN(p90[h].tmax, units, 0))}<span class="pp"><span class="sr">, 10th to 90th percentile{' '}</span>{tempRangeN(p10[h].tmax, p90[h].tmax, units, 0)}</span>{/if}</td><td>{tempN(months[h].tmin, units, 0)}{#if spread(tempN(months[h].tmin, units, 0), tempN(p10[h].tmin, units, 0), tempN(p90[h].tmin, units, 0))}<span class="pp"><span class="sr">, 10th to 90th percentile{' '}</span>{tempRangeN(p10[h].tmin, p90[h].tmin, units, 0)}</span>{/if}</td><td>{dayToNight(months[h], units).toFixed(1)}</td><td>{rain(months[h].precipMm, units).replace(/\s(mm|in)$/, '')}{#if spread(rain(months[h].precipMm, units).replace(/\s(mm|in)$/, ''), rain(p10[h].precipMm, units).replace(/\s(mm|in)$/, ''), rain(p90[h].precipMm, units).replace(/\s(mm|in)$/, ''))}<span class="pp"><span class="sr">, 10th to 90th percentile{' '}</span>{rain(p10[h].precipMm, units).replace(/\s(mm|in)$/, '')}–{rain(p90[h].precipMm, units).replace(/\s(mm|in)$/, '')}</span>{/if}</td><td>{fmt(months[h].dli, 0)}{#if spread(fmt(months[h].dli, 0), fmt(p10[h].dli, 0), fmt(p90[h].dli, 0))}<span class="pp"><span class="sr">, 10th to 90th percentile{' '}</span>{fmt(p10[h].dli, 0)}–{fmt(p90[h].dli, 0)}</span>{/if}</td><td>{fmt(months[h].rh, 0)}{#if spread(fmt(months[h].rh, 0), fmt(p10[h].rh, 0), fmt(p90[h].rh, 0))}<span class="pp"><span class="sr">, 10th to 90th percentile{' '}</span>{fmt(p10[h].rh, 0)}–{fmt(p90[h].rh, 0)}</span>{/if}</td><td>{fmt(months[h].vpdKpa, 2)}{#if spread(fmt(months[h].vpdKpa, 2), fmt(p10[h].vpdKpa, 2), fmt(p90[h].vpdKpa, 2))}<span class="pp"><span class="sr">, 10th to 90th percentile{' '}</span>{fmt(p10[h].vpdKpa, 2)}–{fmt(p90[h].vpdKpa, 2)}</span>{/if}</td><td>{fmt(months[h].windMs, 1)}{#if spread(fmt(months[h].windMs, 1), fmt(p10[h].windMs, 1), fmt(p90[h].windMs, 1))}<span class="pp"><span class="sr">, 10th to 90th percentile{' '}</span>{fmt(p10[h].windMs, 1)}–{fmt(p90[h].windMs, 1)}</span>{/if}</td><td>{days[h].toFixed(1)}</td>{#if hasCloud}<td>{fmt(months[h].cloudPct, 0)}{#if spread(fmt(months[h].cloudPct, 0), fmt(p10[h].cloudPct, 0), fmt(p90[h].cloudPct, 0))}<span class="pp"><span class="sr">, 10th to 90th percentile{' '}</span>{fmt(p10[h].cloudPct, 0)}–{fmt(p90[h].cloudPct, 0)}</span>{/if}</td>{/if}{#each yCols as c (c.key)}<td class="ycol">{c.cell(k)}</td>{/each}</tr>
        {/each}
      </tbody>
    </table>
  </div>

  {#if view === 'table'}<p class="small faint" id="daynight-note">Day to night is the month's median day less its median night, not a median of each cell's difference.</p>{/if}

  {#if halves}
    <!-- Round 158: the two halves in words, in a fold under the charts, in the HTML the server sends. -->
    <details class="yfold halves" id="year-halves" open={halvesOpen} ontoggle={(e) => keep?.({ halves: e.currentTarget.open })}><summary>The two halves of the year in words</summary>{#each halves as h (h.kind)}<p class="small">{half(h)}</p>{/each}</details>
  {/if}
</section>

<style>
  .yp { margin: 8px 0 14px; }
  .ytool { display: flex; flex-wrap: wrap; gap: 10px 18px; align-items: center; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid var(--rule); }
  .yask { margin: 8px 0 0; }
  .ytool2 { display: flex; flex-wrap: wrap; gap: 8px 14px; align-items: center; }
  .lenssel { display: none; flex-wrap: wrap; align-items: center; gap: 4px 8px; max-width: 100%; }
  .lenssel select { max-width: 100%; }
  .lenssel select { min-height: var(--tap); font: inherit; font-size: var(--fs-md); border: 1px solid var(--rule); border-radius: var(--r-ctl); background: var(--card-bg); color: var(--ink); padding: 0 10px; }
  /* Round 182 (68.20, 68.23): .yps.lensbtns, since the row holds both classes and the later .yps rule undid a bare .lensbtns. */
  @media (max-width: 700px) { .yps.lensbtns { display: none; } .lenssel { display: inline-flex; } }
  /* Round 186 (71.3): My months or Its months, the units and Chart or Table on one line on a phone. */
  /* One line where it fits; with the text at 200% the groups wrap rather than overlap or widen the page (r62ba N10, r80u 2). */
  @media (max-width: 700px) { .ytool2 { flex-wrap: wrap; gap: 6px; width: 100%; justify-content: space-between; } .ytool2 .yps { flex-wrap: wrap; gap: 0; } .ytool2 .yps button { padding: 0 7px; white-space: nowrap; } }
  .readout { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 18px; margin: 14px 0 4px; font-size: var(--fs-md); color: var(--ink2); font-variant-numeric: tabular-nums; }
  .readout b { font-size: var(--fs-lg); color: var(--ink); margin-right: 2px; }
  .readout .ro { white-space: nowrap; }
  .readout .ro::before { content: '●'; margin-right: 5px; }
  .ro.w::before { color: var(--m-heat); } .ro.c::before { color: var(--m-cold); } .ro.r::before { color: var(--m-rain); } .ro.l::before { color: var(--m-light); }
  .charts { outline: none; border-radius: var(--r-ctl); cursor: crosshair; }
  .charts:focus-visible { outline: 2px solid var(--accent); outline-offset: 4px; }
  .smalls { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 14px 18px; margin: 18px 0 0; }
  @media (max-width: 900px) { .smalls { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
  @media (max-width: 700px) { .smalls { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  /* Round 166: each tile's four rows (name, range, chart, figure) on the row's own lines, so a name that wraps ("Dryness of
     the air, kPa") does not push its chart below its neighbours'. */
  .small1 { min-width: 0; display: grid; grid-template-rows: subgrid; grid-row: span 4; row-gap: 0; align-content: start; }
  .small1 .sbox { align-self: end; position: relative; padding-right: 3.2em; }
  /* Five across, the chart was 12 px tall and its scale's two ends printed over one another (the reviewer's reply 76). */
  .charts .thinsvg { min-height: 32px; } .thinsvg path { vector-effect: non-scaling-stroke; }
  .send { position: absolute; right: 0; font-size: var(--fs-xs); line-height: 1; color: var(--ink3); font-variant-numeric: tabular-nums; }
  .send.hi { top: 0; } .send.lo { bottom: 0; }
  .small1 .chartname { margin: 0; font-weight: 600; color: var(--ink); }
  .srange { margin: 0 0 4px; font-size: var(--fs-xs); color: var(--ink3); }
  .sfig { margin: 2px 0 0; font-size: var(--fs-sm); color: var(--ink); font-variant-numeric: tabular-nums; }
  .sfig .sm { color: var(--ink3); }
  .yfold { margin: 8px 0 0; border-top: 1px solid var(--rule); }
  .yfold > summary { cursor: pointer; padding: 11px 0; min-height: 44px; box-sizing: border-box; font-size: var(--fs-md); font-weight: 600; color: var(--ink2); }
  /* Round 190 (the review hand-off's 76.7): Compare with, the months and Chart or Table are the site's joined control,
     as the units are: one 8 px edge round the group, the choice filled with the ink (they were separate 3 px boxes). */
  .yps { display: inline-flex; flex-wrap: wrap; gap: 0; max-width: 100%; border: 1px solid var(--edge); border-radius: var(--r-ctl); overflow: hidden; background: var(--bg); }
  /* Round 267: at least a tap wide as well as tall; on a phone "Table" was 43 px wide in Liberation Sans (GitHub's gate). */
  .yps button { min-height: var(--tap); min-width: var(--tap); padding: 0 10px; border: 0; border-right: 1px solid var(--rule); background: none; color: var(--ink2); font: inherit; font-size: var(--fs-sm); border-radius: 0; cursor: pointer; transition: background-color 120ms ease, color 120ms ease; }
  .yps button:last-child { border-right: 0; }
  .yps button[aria-pressed='true'] { background: var(--ink); color: var(--bg); font-weight: 600; }
  @media (forced-colors: active) { .yps button[aria-pressed='true'] { forced-color-adjust: none; background: Highlight; color: HighlightText; } }
  .charts svg { display: block; width: 100%; height: auto; }
  .charts text { font-size: var(--fsu, 11px); fill: var(--ink3); font-variant-numeric: tabular-nums; }
  .charts .hab { fill: var(--ink3); }
  .mcolw { display: none; }
  @media (min-width: 900px) { .mcolw { display: block; margin-top: 4px; } }
  .charts .mcols .mw { fill: var(--m-heat); } .charts .mcols .mc { fill: var(--m-cold); } .charts .mcols .mr { fill: var(--m-rain); } .charts .mcols .ml { fill: var(--m-light); }
  .chartname { margin: 10px 0 0; font-size: var(--fs-sm); color: var(--ink2); display: flex; flex-wrap: wrap; gap: 0 10px; }
  .key { color: var(--ink3); }
  .grid { stroke: var(--rule2); }
  .nowcol { fill: var(--band-sunk); }
  .linew { fill: none; stroke: var(--m-heat); stroke-width: 2; }
  .linec { fill: none; stroke: var(--m-cold); stroke-width: 2; }
  .linel { fill: none; stroke: var(--m-light); stroke-width: 2; }
  .bandl { fill: var(--m-light); opacity: 0.16; }
  .dashed { stroke-dasharray: 5 3; }
  .bandw { fill: var(--m-heat); opacity: 0.16; }
  .bandc { fill: var(--m-cold); opacity: 0.16; }
  .barc { fill: var(--m-rain); opacity: 0.75; }
  .whisk { stroke: var(--ink2); stroke-width: 1; }
  .floor { stroke: var(--ink); stroke-width: 1.2; stroke-dasharray: 1.5 3; }
  /* The month table's layout, from the page's old "Figures by month" fold (round 118). */
  table.wx { margin-top: 6px; }
  table.bymonth { width: auto; min-width: min(100%, 640px); }
  /* Round 395: under 900 px the table scrolls in a box a little shorter than the window, and its heading row stays at the
     box's top as the months do at its left; from August on a phone showed figures under no heading. A cell keeps its own
     line under it (borders joined are left behind by a cell that stays). */
  @media (max-width: 899.98px) {
    .scroll-x.cue { max-height: max(320px, calc(100dvh - 230px)); overflow-y: auto; scroll-snap-type: x mandatory; scroll-padding-left: var(--mw, 0); }
    table.bymonth { border-collapse: separate; padding-right: var(--over, 0); }
    .bymonth thead th:not(:first-child) { scroll-snap-align: start; }
    .bymonth thead th { position: sticky; top: 0; z-index: 1; background: var(--bg); }
    .bymonth thead th:first-child { z-index: 2; }
  }
  @media print { .scroll-x { overflow: visible !important; max-height: none !important; } .ytool { display: none; } } /* round 186 (71.15): the screen's controls are not printed */
  .bymonth .pp { display: block; font-size: var(--fs-xs); color: var(--ink3); }
  .bymonth tr.now td, .bymonth tr.now th { background: var(--sunk); }
  /* Round 269 (UX-5 4.2): each column in its measure's colour, its head and its figures (the head names the measure, so the
     colour is never alone): day heat, night cold, rain, light, humidity and dryness air. Round 395: the habitat's
     month stands under yours in the row's head. The current month's row keeps ink: on its fill heat, rain and light are 4.46 to 4.49 to 1, under 4.5. */
  .bymonth tr > :nth-child(2) { --mc: var(--m-heat); } .bymonth tr > :nth-child(3) { --mc: var(--m-cold); }
  .bymonth tr > :nth-child(5) { --mc: var(--m-rain); } .bymonth tr > :nth-child(6) { --mc: var(--m-light); }
  .bymonth tr > :nth-child(7), .bymonth tr > :nth-child(8) { --mc: var(--m-air); }
  .bymonth thead th, .bymonth td { color: var(--mc, inherit); }
  .bymonth tr.now td { color: inherit; }
  .bymonth caption { caption-side: top; text-align: start; padding: 0 0 6px; }
  /* The month as its row's header (round 219), drawn as the first column was. */
  .bymonth tbody th { font-family: var(--ui); font-size: var(--fs-sm); font-weight: 600; letter-spacing: normal; text-transform: none; color: var(--ink); text-align: left; white-space: nowrap; padding: 8px 10px; }
  .halves p { margin: 4px 0 8px; }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
  /* The lens (round 126): the reader's place dashed in the ink, the habitat's lines as before; months below the floor marked. */
  .sitew, .sitec { fill: none; stroke: var(--ink); stroke-width: 1.6; stroke-dasharray: 6 3; }
  .sitec { stroke-dasharray: 2 3; }
  .siterain { stroke: var(--ink); stroke-width: 2; stroke-dasharray: 4 2; }
  .belowfloor { fill: #4a6fa5; }
  .lenslab { align-self: center; margin-right: 2px; }
  .lenscard { margin: 10px 0; padding: 10px 12px; border: 1px solid var(--rule); border-radius: var(--r); }
  .lenscard p { margin: 0 0 6px; }
  .athome-anchor { display: block; scroll-margin-top: 64px; }
  .heldline { stroke: var(--ink); stroke-width: 1.8; }
  .lensspace { display: block; margin: 0 0 6px; }
  #lens-sp-q { width: 100%; max-width: 360px; min-height: var(--tap); font: inherit; }
  .lenshits { list-style: none; margin: 6px 0; padding: 0; }
  .lenshits li { min-height: var(--tap); display: flex; align-items: center; flex-wrap: wrap; gap: 4px; }
  .ycol { background: var(--sunk); }
  .ycap { display: block; padding: 4px 0 0; } /* round 210's source of the reader's columns, inside round 219's caption */
  .readout .yo { color: var(--ink); }
  .sill { stroke-width: 2.4; }
  .lamptable td.mine { font-weight: 700; text-decoration: underline; }
  /* Round 148: where your figure sits, set apart from the comparison's own lines. */
  .lensrange { border-left: 3px solid var(--rule); padding-left: 10px; margin: 6px 0; }
  .lensrange p { margin: 4px 0; }
</style>
