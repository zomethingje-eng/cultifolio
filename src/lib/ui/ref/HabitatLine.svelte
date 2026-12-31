<script lang="ts">
  import { AIR_ERROR, SEA_AIR, SEA_AIR_TAG, seaAirWords } from '$climate/chelsa-error';
  import { cardLine, sheetLines } from '$core/alike-words';
  import type { Alike } from '$climate/alike';
  import { srcWords } from './src-words';
  /**
   * The six answers on a species page's first screen (round 114, SPECIES 18 c; as cards since round 156, the look hand-off's
   * 50): Cold, Heat, Rain, Light, Air and Ground, the same six in the same order on every page, on the sunk band under the
   * name. A card's face is its measure, its figure, one line saying what the figure is, the page's "not measured" or "not
   * read" for that measure, and its source in short. Everything else a card held (the second and third lines, the small
   * chart, the source in full with its period and the day read, the way to the section with the working) is in a closed
   * panel under the row, in the HTML the server sends: a tap on a card opens it, one at a time.
   *
   * A page with no habitat climate draws no cards (round 160, the look hand-off's 54: six dashes were six statements of
   * nothing): one band says the state and why, in the Climate section's own words (rule 2: pending and not checked are
   * said as that, never as none), and where other species of the genus hold a climate, a way to them.
   */
  import { temp, rain, rainSay, ruleRain, tempN, tempRangeN, tempUnit } from '$core/units';
  import { frostWording, isPartSea, readsWarm, seaWarning } from '$core/extremes';
  import { sixAnswers, FOG_RAIN_MM } from './six-answers';
  import type { Units } from '$core/units';
  import type { Year } from '$core/sheet';
  import { yearRain } from '$climate/year-rain';
  import { seasonWords } from './season';
  import Term from './Term.svelte';
  import { app } from '$lib/ui/started';
  import { yearLowsOf } from './cold-words';
  import { lowYear } from './brief';
  import { onMount } from 'svelte';
  import UnitSwitch from './UnitSwitch.svelte';
  import Sheet from '$lib/ui/kit/Sheet.svelte';
  import type { SaidPlaces } from './position-words';
  import { fromRecords } from '$core/few-records';
  import { lowTail } from '$core/low-note';
  import { howWeKnow, placeSteps, recordSteps, type SourceIn } from './sourcing';
  type M = { tmax: number; tmin: number; precipMm: number; dli?: number; rh?: number; vpdKpa?: number; windMs?: number };
  type Ex = { minP01: number; minAbs?: number; maxP99?: number; years?: number; frostDaysPerYear?: number; frostNights?: number; lows?: { from: number; t: Array<number | null> } };
  let {
    months,
    recordHref = null,
    p10 = null,
    p90 = null,
    elevation = null,
    elevationRange = null,
    extremes = null,
    annualRain = null,
    year = null,
    readerLat = null,
    units,
    few = null,
    gauge = null,
    fewHref = null,
    href = '#s-climate',
    besideHref = null,
    water = false,
    state: cstate = 'ok',
    why = '',
    records = null,
    cells = null,
    coarse = null,
    src = null,
    coldHref = '#hardiness',
    genus = null,
    landFraction = null,
    spotPlace = null,
    alike = null,
    page = null,
    trust = null,
    source = null,
    places = null,
    back = '/'
  }: {
    /** Round 269 (UX-5 4.1, point 4): the trust line under the tiles, as markup (`trustHtml`, every word escaped there), the page's to give. */
    trust?: string | null;
    /** Round 358: the record's own counts, for "How we know" and the sheet under each figure (`sourcing.ts`); the species page's to give. */
    source?: SourceIn | null;
    /** Round 361: where each figure sits among the species that have it (`placesOf`), in the server's words (`saidPlaces`, round 404), or why it has none; null until the corpus holds the table. */
    places?: SaidPlaces | null;
    /** Round 265 (UX-3's round 109, item 1): the figures' source line links the page's record. */
    recordHref?: string | null;
    months: M[];
    /** Round 214: the page the °C | °F form returns to (the site sends no referrer, so the form carries it). */
    back?: string;
    /** Round 114 (SPECIES 18): the months' 10th and 90th percentiles across the range, and the typical cell's elevation sentence. */
    p10?: M[] | null;
    p90?: M[] | null;
    elevation?: string | null;
    /** Round 137 (SPECIES 24): the elevation across the cells read. */
    elevationRange?: { p10: number; p50: number; p90: number; cells: number } | null;
    extremes?: Ex | null;
    /** Round 178 (findings 69.3, 69.11): the weather cell's land share (said under 80%) and the typical spot's place. */
    landFraction?: number | null;
    spotPlace?: string | null;
    /** Round 374 (`$core/alike-words`): what the other places as typical read, one line on the cold card and in full on its sheet. */
    alike?: Alike | null;
    annualRain?: { p10?: number; p90?: number; p50?: number | null } | null;
    year?: Year | null;
    readerLat?: number | null;
    units: Units;
    few?: { records: number; cells: number } | null;
    /** Where the page says more of the few records (its climate notice); the mark links there (round eighty-five; P4). */
    fewHref?: string | null;
    /** Where the full figures are: the year at the habitat, its chart and its folds. */
    href?: string;
    /** Round 412: the box that sets the reader's own window beside these figures, where the page has it; the light's working links there. */
    besideHref?: string | null;
    /** Round 444: a plant of water, whose light the water over it takes from. */
    water?: boolean;
    /** The habitat climate's state: its figures, or the state said as it is. */
    state?: 'ok' | 'none' | 'pending' | 'refused';
    /** For a state other than ok: the reason, a sentence of the page's own. */
    why?: string;
    /** The records and grid cells the figures are read from, said under the cards. */
    records?: number | null;
    cells?: number | null;
    /** Round 108 (`$core/coarse`): the climate rests on records placed only to within `km` km, each read as an area. */
    coarse?: { km: number } | null;
    /** Round 414: what weather stations say of the rain: a line on the card where it reads high, and the sheet's sentences. */
    gauge?: { card: string; sheet: string; src: string } | null;
    /** The record's own word for it (`climate.gauges`), given with the six figures; the words are the server's (`gauge`). */
    gauges?: string | null;
    /** Round 156: each source in full as the record holds it, and the day each was read (the record's upstream days). */
    src?: { normals?: string; extremes?: string; elevation?: string; envelope?: string; climateDay?: string | null; extremesDay?: string | null } | null;
    /** Where the cold card's working is: "How cold it gets" where the page draws it. */
    coldHref?: string;
    /** Round 160: other species of the genus that hold a habitat climate, for a page with none. */
    genus?: { name: string; n: number; href: string } | null;
    /**
     * Round 194 (the review hand-off's 72, decision 5): the species page's address, for the six drawn elsewhere (the front
     * page's lead). Each card is then a link to that page (`href`, `coldHref` and the page's #ground, given in full), with
     * no panel and no line under the cards: the page holds them.
     */
    page?: string | null;
  } = $props();
  const yr = $derived(yearRain(months, annualRain));
  /** Round 182 (68.24): the twelve monthly medians added, said on the card where it is more than a tenth from the card's figure. */
  const addedMm = $derived(months ? months.reduce((a: number, m: { precipMm: number }) => a + m.precipMm, 0) : null);
  const season = $derived(year ? seasonWords(year, readerLat) : null);
  const ok = $derived(cstate === 'ok' && months.length > 0);
  const n = (x: number, one: string, many: string) => `${x.toLocaleString('en-GB')} ${x === 1 ? one : many}`;
  // Round 144 (GROWERS 42 a): each answer's source line says how much stands behind it.
  const across = $derived(cells ? ` · ${n(cells, coarse ? 'area' : 'cell', coarse ? 'areas' : 'cells')}` : '');
  const spot = $derived(` · 1 typical spot${spotPlace ? ` (${spotPlace})` : ''}${extremes?.years ? `, ${extremes.years} years` : ''}`);
  /** Round 178 (finding 69.8): the card leads with the mean of the yearly lowest nights, the figure a USDA zone is built on. */
  const yl = $derived(yearLowsOf(extremes?.lows));
  /** Round 395: "from 3 records", where they are too few for a zone; on the cold card in the place of the count of yearly lows. */
  const lowsFrom = $derived(fromRecords(records, source?.planted));
  const lowY = $derived(extremes?.minAbs != null ? lowYear(extremes.minAbs, extremes.lows) : null);
  /** Round 178 (finding 69.11): where the coldest month's nights span widely across the range, one spot cannot stand for it. */
  const WIDE_SPAN_C = 15;
  const elev = (m: number) => (units === 'us' ? `${Math.round(m * 3.28084).toLocaleString('en-GB')}\u00a0ft` : `${m.toLocaleString('en-GB')}\u00a0m`);
  const six = $derived(ok ? sixAnswers({ months, p10, p90, annualRain, extremes, elevation, elevationRange }) : null);
  /** Round 376 (the reviewer's reply 92): where the weather cell is part sea the card says it reads warm, and the span goes to the sheet. */
  const sea = $derived(isPartSea(landFraction) && six?.cold.floor != null ? landFraction! : null);
  /** Round 412: on a plant's own page, which draws the six with no sheet behind them, the same is said after the words. */
  const coldNote = $derived(lowTail(records, sea != null, source?.planted));
  const alikeLine = $derived(sea != null ? readsWarm(sea) : yl ? cardLine(alike, units, yl.mean) : null);
  const minus = (x: string) => x.replace(/(^|[\s–(])-(?=\d)/g, '$1−');
  const t1 = (c: number) => minus(temp(c, units, 1));
  const tRange = (a: number | null | undefined, b: number | null | undefined) => (a == null || b == null ? null : `${tempRangeN(a, b, units, 0)}\u00a0${tempUnit(units)}`);
  const gapRange = (a: number, b: number) => { const [lo, hi] = [a, b].map((x) => Math.round(units === 'us' ? x * 1.8 : x)); return `${lo === hi ? lo : `${lo}–${hi}`}\u00a0°${units === 'us' ? 'F' : 'C'}`; }; // round 436: one number where the two round to it
  const r2 = (x: number) => x.toFixed(2);
  const r1 = (x: number) => x.toFixed(1);
  /** A figure as its number and its unit, so the unit can be set smaller: "5.5 °C" is "5.5" and "°C". */
  // The last space of either kind: `temp` and `rain` join with the no-break space (round 246).
  const vu = (s: string): [string, string] => { const i = s.search(/\s\S*$/); return i > 0 ? [s.slice(0, i), s.slice(i + 1)] : [s, '']; };
  const day = (iso: string | null | undefined) => (iso ? iso.slice(0, 10) : null);
  /** The elevation's source by name alone ("ETOPO 2022"): its sentence carries the typical cell's figure, said elsewhere as that cell's (round 257). */
  const elevSrc = $derived((src?.elevation ?? 'ETOPO 2022').split(',')[0].trim());
  const read = (iso: string | null | undefined) => (day(iso) ? ` · read ${day(iso)}` : '');
  /** A chart's path: twelve months (or the yearly lows) as a line, a gap where a value is missing. Decoration only. */
  function spark(v: number[], w = 240, h = 56): string {
    const ok2 = v.filter((x) => Number.isFinite(x));
    if (ok2.length < 2) return '';
    const lo = Math.min(...ok2), hi = Math.max(...ok2), dx = w / (v.length - 1);
    let d = '', pen = false;
    v.forEach((x, i) => { if (!Number.isFinite(x)) { pen = false; return; } const y = hi === lo ? h / 2 : h - 2 - ((x - lo) / (hi - lo)) * (h - 4); d += `${pen ? 'L' : 'M'}${(i * dx).toFixed(1)},${y.toFixed(1)}`; pen = true; });
    return d;
  }
  /** Bars for rain and the yearly lows: the heights from zero, or from the lowest figure where it is below zero. */
  function bars(v: number[], w = 240, h = 56): Array<{ x: number; y: number; w: number; h: number }> {
    const ok2 = v.filter((x) => Number.isFinite(x));
    if (!ok2.length) return [];
    const lo = Math.min(0, ...ok2), hi = Math.max(...ok2), bw = w / v.length;
    return v.flatMap((x, i) => (Number.isFinite(x) ? [{ x: i * bw + bw * 0.15, w: bw * 0.7, y: h - Math.max(1, ((x - lo) / (hi - lo || 1)) * h), h: Math.max(1, ((x - lo) / (hi - lo || 1)) * h) }] : []));
  }
  type K = 'cold' | 'heat' | 'rain' | 'light' | 'air' | 'ground';
  const LABEL: Record<K, string> = { cold: 'Cold', heat: 'Heat', rain: 'Rain', light: 'Light', air: 'Air', ground: 'Ground' };
  const KEYS: K[] = ['cold', 'heat', 'rain', 'light', 'air', 'ground'];
  let open = $state<K | null>(null);
  /** Round 214 (the owner's rule of 6 December 2026, b): until the page has started, each figure's name is a link to its own
   *  panel below, whose summary opens it without the page's script; once started, the button that opens it in place. */
  let live = $state(app.started);
  /** A figure's name followed before the page started (`#six-cold`, …): the browser lands on that panel's summary, and
   *  once started the panel is opened as a tap would (round 214). */
  onMount(() => { live = true; const m = /^#six-(\w+)$/.exec(location.hash); if (m && (KEYS as readonly string[]).includes(m[1]) && open !== m[1]) toggle(m[1] as K); });
  // Round 358 (stage 1 of the first-visit rework): a figure opens the sheet that says where it comes from, in place of the
  // panel under the row; the sheet takes Escape, the focus and its return (Sheet.svelte). Without the page's script the
  // same words stand in the panels, as before.
  function toggle(k: K) { open = k; }
  const spotYears = $derived(yl && extremes?.lows ? { from: extremes.lows.from, to: extremes.lows.from + extremes.lows.t.length - 1, corrected: !!(extremes as { lapseAppliedM?: number }).lapseAppliedM } : null);
  const know = $derived(source ? howWeKnow(source, yl?.n ?? null) : null);
  const mildest = $derived(six?.cold.lows?.max ?? null);
  /** What each figure is, the same words on its card and at the head of its sheet. */
  const WHAT = $derived<Record<K, string>>({
    cold: yl ? 'Average coldest night of the year' : six?.cold.floor != null ? 'One night in a hundred is colder' : 'Average nightly low in the coldest month',
    heat: 'Typical daily high in the warmest month',
    rain: yr.cells ? 'Rain in an average year' : 'Rain in a year, its months added',
    light: 'Daily light under open sky',
    air: 'Humidity, driest to dampest month',
    ground: six?.ground.range || six?.ground.m != null ? 'Height above sea level' : 'Height not in the record'
  });
  const FROM = $derived<Record<K, string>>({
    cold: six?.cold.floor != null ? 'NASA POWER' : 'CHELSA 1981–2010',
    heat: 'CHELSA 1981–2010',
    rain: yr.cells ? 'median across its range · CHELSA 1981–2010' : 'CHELSA 1981–2010',
    light: 'darkest to brightest month · CHELSA',
    air: 'CHELSA',
    ground: `${six?.ground.range ? 'median across its range · ' : ''}ETOPO`
  });
  const sheetOpen = { get on() { return open != null; }, set on(v: boolean) { if (!v) open = null; } };
  let last: K = 'cold';
  $effect(() => { if (open) last = open; });
  /** Round 457: the days and nights read like the air over open sea (`readsAsSea`); the widest month's gap is `six.air.gap.max`. */
  const seaAir = $derived(!!six && landFraction != null && landFraction < SEA_AIR.land && six.air.gap.max < SEA_AIR.gapC ? seaAirWords(landFraction, units === 'us') : null);
  /** The page's "not measured" and "not read" lines, each on its card on a wide screen and on the line under the tiles on a phone. */
  const nm = $derived.by(() => {
    if (!six) return {} as Partial<Record<K, string>>;
    const out: Partial<Record<K, string>> = {};
    // Round 269: fog, dew and shade are said once, in the trust line's fixed sentence.
    if (!six.light) out.light = 'Light: not in this page\'s figures.';
    if (!six.air.rh) out.air = 'Humidity: not in this page\'s figures.';
    // Round 178 (findings 69.3, 69.14): what the cold figure rests on, on the card itself.
    const tags: string[] = [];
    if (coarse) tags.push(`Placed to ${coarse.km}\u00a0km.`);
    else if (few && !(yl && lowsFrom)) tags.push(`From ${few.records} ${source?.planted ? '' : 'wild '}spot${few.records === 1 ? '' : 's'} in ${few.cells} cell${few.cells === 1 ? '' : 's'}.`);
    // Round 457: a small island's days and nights read as the sea's, said on both cards.
    if (seaAir) { out.heat = SEA_AIR_TAG; tags.push(SEA_AIR_TAG); }
    if (tags.length) out.cold = tags.join(' ');
    return out;
  });
  /** Round 186 (the review hand-off's 71.16, REVIEW round 71): what is not read of the ground, in the Ground panel only; a
   *  caveat about something absent was among the six headline answers on every climate page. Round 252: the soil is not
   *  planned (the owner, 11 December 2026), so the panel no longer names it; only a range the page lacks is said. */
  const groundUnread = $derived(six?.ground.range || six?.ground.m == null ? '' : 'Range across the cells: not in the reference yet.');
</script>

{#snippet fig(s: string)}{@const p = vu(s)}<b class="fig">{p[0]}{#if p[1]}<small>{' '}{p[1]}</small>{/if}</b>{/snippet}
{#snippet face(k: K, short: string, long: string, source: string, sourceName: string)}
  <div class="card m-{k}" class:on={open === k}>
    <dt>{#if page}<a class="open" href={k === 'cold' ? (six?.cold.floor != null ? coldHref : href) : k === 'ground' ? `${page}#ground` : href}>{LABEL[k]}</a>{:else if live}<button type="button" class="open" id="six-btn-{k}" aria-expanded={open === k} aria-controls="six-{k}" onclick={() => toggle(k)}>{LABEL[k]}</button>{:else}<a class="open" id="six-btn-{k}" href="#six-{k}">{LABEL[k]}</a>{/if}</dt>
    <dd>
      {@render body(k)}
      <span class="what"><span class="long">{long}</span><span class="short">{short}</span></span>
      {#if nm[k]}<span class="nm">{nm[k]}</span>{/if}
      <i class="src"><span class="long">{source}</span><span class="short">{sourceName}</span></i>
    </dd>
  </div>
{/snippet}
{#snippet facts(k: K)}
  {#if six}
    {#if k === 'cold'}
        <div class="pbody">
          <div class="plines">
            {#if six.cold.floor != null && yl}<p><b>{t1(yl.mean)}</b>: the mean of the lowest night of each of {yl.n} years at a typical spot{spotPlace ? ` (${spotPlace}${six.ground.m != null ? `, ${elev(six.ground.m)}` : ''})` : six.ground.m != null ? ` (${elev(six.ground.m)})` : ''}, the figure a hardiness zone is built on.</p>{/if}
            {#if sea != null}<p id="cold-sea">{seaWarning(sea)}</p>{/if}
            {#if seaAir}<p id="cold-sea-air">{seaAir}</p>{/if}
            {#if yl}<p id="cold-span">{sheetLines(alike, yl.mean, units).join(' ')}</p>{/if}
            {#if yl}<p id="cold-record">Of the {yl.n} yearly lows: the coldest was {t1(yl.low.c)} in {yl.low.year}{yl.next ? `, the next ${t1(yl.next.c)} in ${yl.next.year}` : ''}{mildest != null ? `, the mildest ${t1(mildest)}` : ''}.</p>{:else if six.cold.floor != null && extremes?.minAbs != null}<p id="cold-record">The record low, {t1(extremes.minAbs)}{lowY != null ? `, in ${lowY}` : ''}.</p>{/if}
            {#if six.cold.floor != null}<p><b>{t1(six.cold.floor)}</b>: the <Term k="coldFloor" />, 1 night in 100 is colder at a typical spot.</p>{/if}
            {#if six.cold.floor != null && six.cold.coolest.p10 != null && six.cold.coolest.p90 != null && six.cold.coolest.p90 - six.cold.coolest.p10 > WIDE_SPAN_C}<p id="cold-wide">Across the range the coldest month's nights span {tRange(six.cold.coolest.p10, six.cold.coolest.p90)}: one spot cannot stand for it.</p>{/if}
            {#if six.cold.floor != null && tRange(six.cold.coolest.p10, six.cold.coolest.p90)}<p>The coolest month's nights, {tRange(six.cold.coolest.p10, six.cold.coolest.p90)} across the range.</p>{/if}
            {#if six.cold.lows}<p>Yearly lows {tRange(six.cold.lows.min, six.cold.lows.max)}{extremes?.frostDaysPerYear != null && extremes.years != null ? `, ${frostWording({ frostDaysPerYear: extremes.frostDaysPerYear, frostNights: extremes.frostNights, years: extremes.years }, landFraction)}` : ''}.</p>{/if}
            <p class="psrc">{#if six.cold.floor != null}{srcWords(src?.extremes ?? 'NASA POWER')}{read(src?.extremesDay)}{:else}{srcWords(src?.normals ?? 'CHELSA V2.1')}{read(src?.climateDay)}{/if}</p>
            <p><a href={six.cold.floor != null ? coldHref : href} class="hit">{six.cold.floor != null ? 'How cold it gets' : 'The year at the habitat'} ›</a></p>
          </div>
          {#if six.cold.lows}<svg class="pc" viewBox="0 0 240 56" aria-hidden="true">{#each bars(six.spark.cold) as r, i (i)}<rect x={r.x} y={r.y} width={r.w} height={r.h} />{/each}</svg>{/if}
        </div>
    {:else if k === 'heat'}
        <div class="pbody">
          <div class="plines">
            {#if seaAir}<p id="heat-sea-air">{seaAir}</p>{/if}
            <p>The warmest month's mean daily high{tRange(six.heat.warmest.p10, six.heat.warmest.p90) ? `, ${tRange(six.heat.warmest.p10, six.heat.warmest.p90)} across the range` : ''}.</p>
            {#if six.heat.p99 != null}<p>The hottest day in 100: {t1(six.heat.p99)}, at one typical spot (NASA POWER{spot}).{#if six.heat.p99 < six.heat.warmest.mid}{' '}<span id="heat-two">It is under the figure above because that is the middle of the whole range, and this is one place in it.</span>{/if}</p>{/if}
            <p class="psrc">{srcWords(src?.normals ?? 'CHELSA V2.1')}{read(src?.climateDay)}{#if six.heat.p99 != null}; {srcWords(src?.extremes ?? 'NASA POWER')}{read(src?.extremesDay)}{/if}</p>
            <p><a {href} class="hit">The year at the habitat ›</a></p>
          </div>
          <svg class="pc" viewBox="0 0 240 56" aria-hidden="true"><path d={spark(six.spark.heat)} /></svg>
        </div>
    {:else if k === 'rain'}
        <div class="pbody">
          <div class="plines">
            <p>{rainSay(yr.mm, units)} a year, {yr.cells ? 'median across the range' : 'monthly medians added'}{six.rain.p10 != null && six.rain.p90 != null ? `, ${rain(six.rain.p10, units)}–${rain(six.rain.p90, units)}` : ''}.</p>
            {#if gauge}<p id="rain-gauges">{gauge.sheet}</p><p class="psrc">{gauge.src}</p>{/if}
            {#if yr.cells && addedMm != null && Math.abs(addedMm - yr.mm) > 0.1 * yr.mm}<p id="rain-added">The month-by-month year below adds to {rainSay(addedMm, units)}, the twelve monthly medians added. The figure above is the middle of the places' own yearly totals, so the two need not agree.</p>{/if}
            {#if season}<p>{season.head}, {season.months}{six.rain.dryMonths ? `; ${six.rain.dryMonths} month${six.rain.dryMonths === 1 ? '' : 's'} under ${ruleRain(5, units)}` : ''}.</p>{:else if six.rain.dryMonths}<p>{six.rain.dryMonths} month{six.rain.dryMonths === 1 ? '' : 's'} under {ruleRain(5, units)}.</p>{/if}
            {#if year}<p id="rain-rule">{year.fog ? `A rainy season is named only where the median year brings ${ruleRain(FOG_RAIN_MM, units)} or more, so none is named here.` : year.spread ? "The rainy season is the fewest months that hold 70% of the twelve typical months' rain. Here that takes eight or more, so none is named." : "The rainy season is the fewest months that hold 70% of the twelve typical months' rain."}</p>{/if}
            <p class="psrc">{srcWords(src?.normals ?? 'CHELSA V2.1')}{read(src?.climateDay)}</p>
            <p><a {href} class="hit">The year at the habitat ›</a></p>
          </div>
          <svg class="pc" viewBox="0 0 240 56" aria-hidden="true">{#each bars(six.spark.rain) as r, i (i)}<rect x={r.x} y={r.y} width={r.w} height={r.h} />{/each}</svg>
        </div>
    {:else if k === 'light'}
        <div class="pbody">
          <div class="plines">
            {#if six.light}<p>{six.light.min.toFixed(0)}–{six.light.max.toFixed(0)} <Term k="dli" />, lowest to highest month, under open sky.</p>{:else}<p>Not in this page's figures.</p>{/if}
            <p class="psrc">{srcWords(src?.normals ?? 'CHELSA V2.1')}{read(src?.climateDay)}</p>
            <p><a {href} class="hit">The year at the habitat ›</a></p>
            {#if besideHref && six.light}<p><a href={besideHref} class="hit">Set your own window's light beside it ›</a></p>{/if}
          </div>
          {#if six.light}<svg class="pc" viewBox="0 0 240 56" aria-hidden="true"><path d={spark(six.spark.light)} /></svg>{/if}
        </div>
    {:else if k === 'air'}
        <div class="pbody">
          <div class="plines">
            {#if six.air.rh}<p>Humidity {six.air.rh.min.toFixed(0)}–{six.air.rh.max.toFixed(0)}%, lowest to highest month.</p>{:else}<p>Humidity not in this page's figures.</p>{/if}
            {#if six.air.vpd || six.air.wind}<p>{six.air.vpd ? `Dryness ${r2(six.air.vpd.min)}–${r2(six.air.vpd.max)}\u00a0kPa` : ''}{six.air.vpd && six.air.wind ? ', wind' : six.air.wind ? 'Wind' : ''}{six.air.wind ? ` ${r1(six.air.wind.min)}–${r1(six.air.wind.max)}\u00a0m/s` : ''}, lowest to highest month.</p>{/if}
            {#if six.air.rh}<p id="air-error">{AIR_ERROR} <a class="help" href="/about/how#air-error">Where that is from</a></p>{/if}
            <p id="air-fog">Fog and dew are not measured.</p>
            <p>Nights {gapRange(six.air.gap.min, six.air.gap.max)} cooler than days.</p>
            <p class="psrc">{srcWords(src?.normals ?? 'CHELSA V2.1')}{read(src?.climateDay)}</p>
            <p><a {href} class="hit">The year at the habitat ›</a></p>
          </div>
          {#if six.air.rh}<svg class="pc" viewBox="0 0 240 56" aria-hidden="true"><path d={spark(six.spark.air)} /></svg>{/if}
        </div>
    {:else if k === 'ground'}
        <div class="pbody">
          <div class="plines">
            {#if six.ground.range}
              <!-- Round 137 (SPECIES 24): the median across the cells read, with its 10th to 90th percentile. -->
              <p id="ground-range">{elev(six.ground.range.p50)}, the median elevation across {six.ground.range.cells.toLocaleString('en-GB')} cells, 10th to 90th percentile {elev(six.ground.range.p10)} to {elev(six.ground.range.p90)}.</p>
            {:else if six.ground.m != null}<p>{elev(six.ground.m)}, the elevation of the typical cell.</p>{/if}
            <!-- Round 186 (71.16): what is not read of the ground is said here, in its panel, not on the card or the line of sources. -->
            {#if groundUnread}<p id="ground-unread">{groundUnread}</p>{/if}
            <!-- Round 257 (OUTSIDE 101, 1): the line names the figure's own source; the typical cell's elevation is said, as that cell's, under "The grid cell and the correction". -->
            <p class="psrc" id="ground-src">{elevSrc}{six.ground.range ? ` across ${six.ground.range.cells.toLocaleString('en-GB')} cells` : ", the typical cell's mean"}{read(src?.climateDay)}</p>
            <p><a href="#ground" class="hit">Where it grows wild ›</a></p>
          </div>
        </div>
    {/if}
  {/if}
{/snippet}
{#snippet steps(k: K)}
  {#if source}
    {@const rec = recordSteps(source)}
    <ol class="steps">
      {#each [...rec.steps, ...placeSteps(k, source, { spot: k === 'cold' ? spotYears : null, cellGround: k === 'ground' && !six?.ground.range })] as st, i (i)}
        <li><span class="st">{st.t}</span><span class="ss">{st.s}.</span></li>
      {/each}
    </ol>
    <p class="leftout">{rec.left}</p>
  {/if}
{/snippet}
{#snippet bar(k: K)}{@const p = places?.of[k]}{#if p}<span class="pbar" aria-hidden="true"><span style:left="{p.at}%"></span></span><span class="vh">{p.words}</span>{/if}{/snippet}
{#snippet working(k: K)}
  {#if k === 'rain'}<p id="rain-pot">Rain where it grows wild, not a measure for a pot.</p>{:else if k === 'light'}<p id="light-open">Light over open ground where it grows wild. It does not count shade from other plants or rocks{water ? ', or the water over it' : ''}.</p>{/if}<!-- round 425 -->
  {#if places?.of[k]}<p class="among" id="among-{k}">{places.of[k]!.words}</p>{/if}
  {@render steps(k)}
  {@render facts(k)}
  <p class="psrc bound">A fact about a place. Not a tested limit for the plant.</p>
  <p class="slinks"><a href={coarse ? '/about/how#coarse' : k === 'cold' && six?.cold.floor != null ? '/about/how#extremes' : '/about/how#climate'}>The method in full</a></p>
{/snippet}

{#snippet body(k: K)}
  {#if six}
    {#if k === 'cold'}{@render fig(six.cold.floor != null ? t1(yl ? yl.mean : six.cold.floor) : t1(six.cold.coolest.mid))}
    {:else if k === 'heat'}{@render fig(t1(six.heat.warmest.mid))}
    {:else if k === 'rain'}{@render fig(rain(yr.mm, units))}
    {:else if k === 'light'}{#if six.light}<b class="fig">{six.light.min.toFixed(0)}–{six.light.max.toFixed(0)}<small>{' '}<Term k="dli" /></small></b>{/if}
    {:else if k === 'air'}{#if six.air.rh}<b class="fig">{six.air.rh.min.toFixed(0)}–{six.air.rh.max.toFixed(0)}<small>%</small></b>{/if}
    {:else if k === 'ground'}{#if six.ground.range}{@render fig(elev(six.ground.range.p50))}{:else if six.ground.m != null}{@render fig(elev(six.ground.m))}{/if}{/if}
  {/if}
{/snippet}

<section class="hline" class:hstate={!ok} aria-labelledby="hline-t">
  {#if ok && six}
    <h2 id="hline-t" class="vh">The habitat in six figures</h2>
    {#if know && !page}
      <!-- Round 358: how the page knows, over the figures: the records kept and the nights behind the cold one. It opens the
           cold figure's sheet where the page has yearly lows, the heat's where it has none. -->
      <p class="know" id="how-we-know">{#if live}<button type="button" class="knowb" onclick={() => toggle(yl ? 'cold' : 'heat')}><b>How we know.</b> {know}</button>{:else}<a class="knowb" href="#six-{yl ? 'cold' : 'heat'}"><b>How we know.</b> {know}</a>{/if}</p>
    {/if}
    <dl class="six" class:onpage={!!page}>
      {#if page}
      <!-- The typical spot is the source line's ("1 typical spot, 40 years"), not said twice: with it the Cold line ran a line
           longer, every card with it, and in Safari's engine the six ended past a 1280 × 900 screen (r156b, the gate on 54a2c29). -->
      {@render face('cold', six.cold.floor != null ? `${yl ? 'yearly lowest, mean' : 'coldest night in 100'}${coldNote}` : 'coldest month\'s mean night, not the lowest', six.cold.floor != null ? (yl ? `the mean of each year's lowest night${extremes?.minAbs != null ? `; record ${t1(extremes.minAbs)}${lowY != null ? ` in ${lowY}` : ''}` : ''}${coldNote}` : `the coldest night in 100, at a typical spot${coldNote}`) : 'the coldest month\'s mean nightly low, not a floor', six.cold.floor != null ? `NASA POWER${spot}` : `CHELSA${across}`, six.cold.floor != null ? 'NASA POWER' : 'CHELSA')}
      {@render face('heat', 'warmest month, daily high', 'mean daily high of the warmest month', `CHELSA${across}`, 'CHELSA')}
      {@render face('rain', yr.cells ? 'a year, median' : 'a year, added', yr.cells ? 'a year, median across the range' : 'a year, monthly medians added', `CHELSA${across}`, 'CHELSA')}
      {@render face('light', 'lowest to highest month', 'lowest to highest month, under open sky', `CHELSA${across}`, 'CHELSA')}
      {@render face('air', 'humidity, low to high month', 'humidity, lowest to highest month', `CHELSA${across}`, 'CHELSA')}
      {@render face('ground', six.ground.range ? 'median elevation' : six.ground.m != null ? 'typical cell\'s elevation' : 'elevation not in the record', six.ground.range ? 'the median elevation across the range' : six.ground.m != null ? 'the elevation of the typical cell' : 'elevation not in this page\'s record', `ETOPO 2022${six.ground.range ? ` · ${n(six.ground.range.cells, 'cell', 'cells')}` : six.ground.m != null ? ' · 1 typical cell' : ''}`, 'ETOPO 2022')}
      {:else}{#each KEYS as k (k)}
        <div class="card m-{k}">
          <dt>{#if live}<button type="button" class="open" id="six-btn-{k}" aria-haspopup="dialog" onclick={() => toggle(k)}>{LABEL[k]}<span class="vh">: where this figure comes from</span></button>{:else}<a class="open" id="six-btn-{k}" href="#six-{k}">{LABEL[k]}</a>{/if}</dt>
          <dd>{@render body(k)}<span class="what">{WHAT[k]}</span>{#if k === 'cold' && alikeLine}<span class="alk" id="cold-alike">{alikeLine}</span>{:else if k === 'rain' && gauge}<span class="alk" id="rain-high">{gauge.card}</span>{/if}{@render bar(k)}{#if nm[k]}<span class="nm">{nm[k]}</span>{/if}<i class="src">{#if k === 'cold' && yl}{lowsFrom || `${yl.n} yearly lows`} · <span class="srcn">NASA POWER</span>{:else}{FROM[k]}{/if}</i></dd>
        </div>
      {/each}{/if}
    </dl>
    <!-- The panels: each card's second and third lines, its chart, its source in full and the day read, and the way to the
         section with the working. Closed, in the HTML the server sends (round 156; the look hand-off's 50). Drawn elsewhere
         (`page`, round 194), the cards are links and the page holds the panels. -->
    {#if !page}
    {#if !live}
      <!-- Before the page's script, or without it: the same words, closed under the row, each opened by its own line. -->
      <div class="panels">
        {#each KEYS as k (k)}
          <details class="sixpanel m-{k}" id="six-{k}" name="six" aria-labelledby="six-btn-{k}"><summary>{LABEL[k]}: where this figure comes from</summary>{@render working(k)}</details>
        {/each}
      </div>
    {:else}
      <Sheet bind:open={sheetOpen.on} id="six-sheet" title="Where this figure comes from" refocus={() => document.getElementById(`six-btn-${last}`)}>
        {#if open}{@const k = open}
          <div class="m-{k} inbox" id="six-{k}"><p class="shead">{@render body(k)}<span class="what">{WHAT[k]}</span></p>
          {@render working(k)}</div>
        {/if}
      </Sheet>
    {/if}
    <div class="hfrom">
      {#if places}<p class="hbars" id="six-bars">{places.line}</p>{/if}
      <!-- Round 256 (the UX hand-off's 93.2): each thing said once. The sentence's own words are the link to the records
           (a second link after it said "Placed to 30 km" or "From 7 records" again, and on a phone the note under it a
           third time), and the last link's words stand alone ("How" ran into the site's sentence below). -->
      <!-- Round 269 (UX-5 4.1, point 4; amendment 6): the trust line, worded to what is true of each tile
           (src/lib/ui/ref/trust-words.ts), from the species page. -->
      <p class="hrec">{#if trust}{@html trust}{/if}
        {#each KEYS as k (k)}{@const line = k === 'cold' ? '' : nm[k]}{#if line}<span class="nmline">{' '}{line}</span>{/if}{/each}
        {' '}<a href={coarse ? '/about/how#coarse' : '/about/how#climate'}>How this is worked out</a>{#if recordHref}{' · '}<a href={recordHref} id="to-record">The record</a>{/if}</p>
      <div class="htap"><span>Tap a figure for where it comes from.</span><UnitSwitch {back} /></div>
    </div>
    {/if}
  {:else}
    <!-- Round 160 (the look hand-off's 54): no cards and no dashes; the state, its reason in the page's own words, and the
         way to the relatives that hold a climate. Nothing of theirs is shown here (rule 3). -->
    <h2 id="hline-t" class="nohead">{cstate === 'pending' ? 'Habitat climate pending' : cstate === 'refused' ? 'Habitat climate not checked' : 'No habitat climate'}</h2>
    <p class="hnone" id="hline-state"><b class="vh" aria-hidden="true">{cstate === 'pending' ? 'Habitat climate pending.' : cstate === 'refused' ? 'Habitat climate not checked.' : 'No habitat climate.'}</b>{why ? ` ${why}` : ''}</p>
    <p class="hnone">The six habitat figures are not shown for this species. <a href="#s-climate" onclick={() => { const f = document.getElementById('s-climate'); if (f instanceof HTMLDetailsElement) f.open = true; }}>How the rule decides</a></p>
    {#if genus && genus.n > 0}<p class="hgenus"><a class="btn hit" href={genus.href}>{genus.n} other <i>{genus.name}</i> {genus.n === 1 ? 'has' : 'have'} one ›</a></p>{/if}
  {/if}
</section>

<style>
  /* The band: the sunk ground, full width under the two columns, the cards on it (round 156). */
  .hline { display: block; margin: 0; padding: 22px 0 14px; position: relative; }
  .hline::before { content: ''; position: absolute; inset: 0 var(--bleed, calc(50% - 50vw)); background: var(--band-sunk); z-index: -1; }
  .vh { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; margin: 0; }
  dl.six { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 12px; margin: 0; }
  .card { position: relative; min-width: 0; display: flex; flex-direction: column; padding: 14px 16px 12px; background: var(--card-bg); border-radius: var(--r-card); box-shadow: var(--card-sh); }
  .card.on { outline: 2px solid var(--mc); outline-offset: -1px; }
  .m-cold { --mc: var(--m-cold); } .m-heat { --mc: var(--m-heat); } .m-rain { --mc: var(--m-rain); }
  .m-light { --mc: var(--m-light); } .m-air { --mc: var(--m-air); } .m-ground { --mc: var(--m-ground); }
  dt { margin: 0; }
  /* Round 361: a figure's place among the species that have it, a mark on a line 0 to 100; no colour says good or bad. */
  .pbar { position: relative; display: block; height: 4px; margin: 7px 4px 5px; border-radius: 2px; background: var(--rule); }
  .pbar > span { position: absolute; top: -3px; width: 4px; height: 10px; margin-left: -2px; border-radius: 1px; background: var(--mc); }
  .among { margin: 0 0 10px; font-weight: 600; color: var(--ink); }
  .hfrom .hbars { flex: 1 1 100%; }
  /* The card is one control: its label is the button, and the button's area covers the card. */
  .open { all: unset; cursor: pointer; font-family: var(--ui); font-size: var(--fs-xs); font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: var(--mc); }
  .open .vh { text-transform: none; letter-spacing: 0; } /* a sentence read out, not a label */
  .open::after { content: ''; position: absolute; inset: 0; border-radius: var(--r-card); }
  .open:focus-visible::after { outline: 2px solid var(--accent); outline-offset: 2px; }
  /* A dotted word inside a card is its own control, above the card's. Its tip keeps the position the tip has everywhere
     (absolute, under the word) and only rises above the cards: made relative here until round 168, it was laid out inside
     the card, and a pointer resting on "DLI" stretched every card of the row. */
  .card :global(.tw) { position: relative; z-index: 2; }
  .card :global(.tip) { z-index: 3; overflow-wrap: normal; }
  dd { margin: 0; display: flex; flex-direction: column; flex: 1; line-height: 1.35; overflow-wrap: anywhere; }
  .fig { display: block; margin: 6px 0 4px; font-family: var(--ui); font-variant-numeric: var(--figs); font-size: var(--fs-figure); line-height: 1.1; font-weight: 600; color: var(--ink); }
  .fig small { font-size: var(--fs-md); font-weight: 600; color: var(--ink2); }
  .what { font-size: var(--fs-sm); color: var(--ink2); }
  .alk { margin-top: 4px; font-size: var(--fs-xs); color: var(--ink3); }
  .nm { margin-top: 4px; font-size: var(--fs-xs); color: var(--ink3); }
  .src { margin-top: auto; padding-top: 10px; font-style: normal; font-size: var(--fs-xs); color: var(--ink3); }
  /* Round 383: the count and its source are a line each. As one line they fitted a card in one face and not in another, and the page below
     moved by a line as the web font came (r379b 6 on GitHub). */
  .srcn { display: block; }
  .short { display: none; }
  .panels { margin: 0; } /* round 358: none of its own, so nothing moves when the script takes the panels' place */
  .know { margin: 0 0 12px; }
  .knowb { all: unset; box-sizing: border-box; cursor: pointer; position: relative; display: block; width: 100%; min-height: 44px; padding: 10px 34px 10px 14px; font-size: var(--fs-sm); line-height: 1.45; color: var(--ink2); background: var(--card-bg); border: 1px solid var(--rule); border-radius: var(--r-card); }
  .knowb b { color: var(--ink); font-weight: 600; }
  .knowb::after { content: '›'; position: absolute; right: 14px; top: 50%; transform: translateY(-50%); color: var(--accent); }
  .knowb:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  .six:not(.onpage) .card::after { content: '›'; position: absolute; right: 10px; top: 8px; color: var(--mc); pointer-events: none; }
  /* Round 395: an address that names a figure (#six-rain) opens its box at the box's head, not under its title bar. */
  .inbox { scroll-margin-top: 100vh; }
  .shead { margin: 0 0 10px; }
  .shead .what { font-size: var(--fs-base); color: var(--ink); }
  .steps { list-style: none; counter-reset: s; margin: 0 0 10px; padding: 0; border-top: 1px solid var(--rule); }
  .steps li { counter-increment: s; position: relative; padding: 10px 0 10px 34px; border-bottom: 1px solid var(--rule); line-height: 1.4; }
  .steps li::before { content: counter(s); position: absolute; left: 0; top: 10px; width: 22px; height: 22px; border-radius: 50%; background: var(--ink); color: var(--bg); font-size: var(--fs-xs); font-weight: 600; display: grid; place-items: center; }
  .st { display: block; color: var(--ink); font-size: var(--fs-md); }
  .ss { display: block; color: var(--ink3); font-size: var(--fs-sm); }
  .leftout { margin: 0 0 12px; font-size: var(--fs-sm); line-height: 1.45; color: var(--ink2); }
  .bound { margin: 8px 0; }
  .slinks { margin: 8px 0 0; font-size: var(--fs-sm); }
  .sixpanel > summary { font-size: var(--fs-sm); color: var(--link); cursor: pointer; padding: 4px 0; }
  /* Round 332: hidden from the first paint wherever the page's script runs (app.html's first line marks html[data-js]), not
     at its start: on a phone the six summaries stood 264 px tall until the page was ready, then went, and everything under
     them moved up. With no script they stay, each opening its panel. Before the start, a figure's name followed lands on
     its panel (#six-cold), whose summary is then shown, as before; once started, the panel opens itself (onMount). */
  :global(html[data-js]) .sixpanel > summary, :global(html[data-ready]) .sixpanel > summary { display: none; } /* data-ready: should the first line fail before it marks */
  :global(html[data-js]:not([data-ready])) .sixpanel:target > summary { display: block; }
  .sixpanel[open] { background: var(--card-bg); border-radius: var(--r-card); box-shadow: var(--card-sh); border: 1px solid var(--rule); padding: 14px 18px; margin: 0 0 4px; }
  .pbody { display: flex; flex-wrap: wrap; gap: 8px 28px; align-items: flex-start; }
  .plines { flex: 1 1 min(100%, 26rem); min-width: 0; }
  .plines p { margin: 0 0 6px; font-size: var(--fs-md); line-height: 1.45; color: var(--ink2); max-width: 66ch; }
  .plines p.psrc { font-size: var(--fs-xs); color: var(--ink3); }
  .pc { flex: 0 0 240px; width: 240px; height: 56px; fill: none; stroke: var(--mc); stroke-width: 1.6; }
  .pc rect { fill: var(--mc); stroke: none; opacity: 0.7; }
  .hfrom { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 4px 20px; margin: 12px 0 0; font-size: var(--fs-sm); color: var(--ink3); }
  .hfrom p, .hfrom .htap { margin: 0; }
  .hrec { flex: 1 1 22rem; min-width: 0; }
  @media print { .htap { display: none; } }
  .htap { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
  .nmline { display: none; }
  .hrec :global(.few) { white-space: nowrap; }
  .hstate { padding: 22px 0 20px; }
  .nohead { margin: 0 0 6px; font-size: var(--fs-2xl); font-weight: 600; line-height: 1.2; }
  .hnone { margin: 0 0 6px; font-size: var(--fs-base); line-height: 1.5; color: var(--ink2); max-width: 66ch; }
  .hnone b { color: var(--ink); font-weight: 600; }
  .hgenus { margin: 10px 0 0; }
  @media (max-width: 1099.98px) { dl.six { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
  /* A phone (the look hand-off's 50): three across and two down, the label, the figure and its short line; the page's
     "not measured" and "not read" lines on the line under the tiles; each source by its name alone. */
  @media (max-width: 700px) {
    .hline { padding: 12px 0 10px; }
    /* Three across at the browser's own text size; fewer as the text grows, so no label runs past its card. */
    dl.six.onpage { gap: 8px; grid-template-columns: repeat(auto-fit, minmax(min(5.6rem, 100%), 1fr)); }
    /* Round 358 (Design's screen 04): the species page's six two across, so each says what it is in full. */
    dl.six:not(.onpage) { gap: 10px; grid-template-columns: repeat(auto-fit, minmax(min(8.5rem, 100%), 1fr)); }
    .card { padding: 10px 10px 8px; }
    .fig { font-size: var(--fs-figure); margin: 4px 0 2px; }
    .fig small { font-size: var(--fs-xs); }
    .what { font-size: var(--fs-xs); }
    dd > .what { min-height: 2.7em; } /* round 383: two lines' room, whatever the face makes of them */
    .long { display: none; }
    .short { display: inline; }
    .nm { display: none; }
    .nmline { display: inline; }
    .src { padding-top: 4px; }
    .htap > span { display: none; }
    .pc { flex-basis: 100%; width: 100%; }
  }
</style>
