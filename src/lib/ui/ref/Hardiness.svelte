<script lang="ts">
  import { srcWords } from './src-words';
  import { spotHeight, type Heights } from './spot-height';
  /**
   * The habitat's hardiness (round eighty-seven, derived agent; `$dossier/hardiness`): the USDA zone the mean of the
   * typical spot's yearly lowest nights falls in, and the RHS band of its record low, each with its years, its source and
   * its arithmetic. The habitat's, not a tested hardiness of the plant, and the section says so. Shown only while the
   * page shows the daily extremes it was worked out from; a page whose record has no `hardiness` yet says so.
   */
  import Term from './Term.svelte';
  import { zoneWords } from '$core/alike-words';
  import type { Alike } from '$climate/alike';
  import YearLows from './YearLows.svelte';
  import { frostNightsOf, frostWording, isPartSea, NO_ZONE_SEA, seaWarning } from '$core/extremes';
  import { rhsOf, usdaRange, usdaRead, USDA_YEARS_MIN, type HardinessFigures } from '$dossier/hardiness';
  import { tempN, tempUnit, UNIT_SPACE, type Units } from '$core/units';
  import { yearLowsOf } from './cold-words';
  import { chelsaCold, type Spread } from './chelsa-cold';
  import { tooFewForZone, tooFewWords, fromRecords, FEW_RECORDS } from '$core/few-records';
  import { lowYear } from './brief';
  import { READS_WARM } from '$core/low-note';
  // `extremes`: the shown daily extremes, for round 113's chart and tiles (SPECIES 21: "How cold it gets").
  type Shown = { years: number; minP01: number; maxP99: number; frostDaysPerYear: number; frostNights?: number; lapseAppliedM?: number; lows?: { from: number; t: Array<number | null> } };
  /** Round 148: a height correction over this many metres is said beside the cold figures, with what the mountain stations showed (/about/how#stations). */
  const BIG_LAPSE_M = 800;
  const heightWords = (m: number) => (units === 'us' ? `${Math.round(Math.abs(m) * 3.28084).toLocaleString('en-GB')}\u00a0ft` : `${Math.abs(m).toLocaleString('en-GB')}\u00a0m`);
  const degWords = (m: number) => (units === 'us' ? `${(Math.abs(m) * 0.0065 * 1.8).toFixed(1)}\u00a0°F` : `${(Math.abs(m) * 0.0065).toFixed(1)}\u00a0°C`);
  // `zoneWhy` (round 178; finding 69.13): why a page with a habitat climate has no zone, said here so "How cold" is never absent without a trace.
  let { heading = true, hardiness, extremesShown, cellElevation = null, cellM = null, heights = null, zoneWhy = null, units, extremes = null, cells = null, snowDays = null, freezeThaw = null, alike = null, land = null, records = null, food = false, outside = false }: { /** Round 444: the typical cell's height, and the heights of the page's cells. */ cellM?: number | null; heights?: Heights | null } & { /** Round 439: the place shown lies outside Kew's words for the range. */ outside?: boolean } & { /** Round 432: the page says some records may be of planted plants (#food-note). */ food?: boolean } & { /** Round 395 (the owner's D229): the records the climate rests on; too few of them give no zone, and the lows carry the count. */ records?: number | null } & { /** Round 376: the weather cell's share of land, for the frost's words. */ land?: number | null } & { /** Round 374: the typical places' span, for the run of zones. */ alike?: Alike | null } & { /** Round 265: none where the species page's fold holds the heading. */ heading?: boolean; cellElevation?: string | null;  hardiness: HardinessFigures | null | undefined; extremesShown: boolean; zoneWhy?: { text: string; href: string } | null; units: Units; extremes?: (Shown & { minAbs?: number }) | null; /** Round 427: the grid cells of the range, for CHELSA's line. */ cells?: number | null; snowDays?: Spread | null; freezeThaw?: Spread | null } = $props();
  /** Round 137 (SPECIES 24): CHELSA's snow cover days and frost change frequency a year across the cells read (`chelsaCold`). */
  const chelsa = $derived(extremes && cells ? chelsaCold({ cells, snow: snowDays, freeze: freezeThaw, frost: frostNightsOf(extremes) > 0, units }) : null);
  const h = $derived(extremesShown ? (hardiness ?? null) : null);
  const t = (c: number) => `${tempN(c, units, 1)}\u00a0${tempUnit(units)}`;
  const few = $derived(tooFewForZone(records));
  const high = $derived(extremes ? spotHeight(cellM, heights, (m) => (m < 0 ? '−' : '') + heightWords(m)) : null);
  /** Round 432: beside each low here, as on the cold card: the paragraph under the tiles said it once, and the chart not at all. */
  const warm = $derived(isPartSea(land) ? READS_WARM : '');
  const minus = (s: string) => s.replace(/(^|\s)-(?=\d)/g, '$1−');
  // Round 355: °C and °F each from the exact mean, the tile's own, and the zone the printed °F's (`usdaRead`). The sum is no
  // longer written out: from the rounded °C it gives another tenth of a °F on 4 pages in 10.
  const u = $derived(h?.usda ? usdaRead(h.usda, extremes?.lows) : null);
  /** Round 178 (finding 69.5): the record low's year and the next lowest, from the yearly lows of the same series. */
  const yl = $derived(yearLowsOf(extremes?.lows));
  const lowY = $derived(h ? lowYear(h.rhs.lowC, extremes?.lows) : null);
  const nextLow = $derived(lowY != null && yl?.next && yl.low.year === lowY ? yl.next : null);
</script>

{#if extremesShown}
  <section class="hard" aria-labelledby="hard-t" id="hardiness">
    <!-- Round 113 (SPECIES 21): "How cold it gets", its yearly lows drawn and four tiles. Round 158 (the look hand-off's 52):
         the tiles and the sentence that they are the habitat's at the left, the chart in a card at the right, and the
         working of each figure in a fold at the foot, named for what it holds; a correction over 800 m stays outside. -->
    <div class="hcols">
      <div class="hleft">
        {#if heading}<h2 id="hard-t">How cold it gets</h2>{/if}
        {#if extremes?.lows}<p class="sub">The lowest night of each year at the habitat&rsquo;s typical spot, {extremes.lows.from}&ndash;{extremes.lows.from + extremes.lows.t.length - 1}{few ? `, ${fromRecords(few, food)}` : ''}.</p>{/if}
        {#if extremes}
          <div class="tiles">
            <!-- Round 280 (the owner's note of 15 December): "How cold it gets" leads with the lowest night of the series, its year
                 and the years read; the hottest day in 100 is heat, and is in the Heat panel above, where it was also. -->
            {#if yl}<div class="htile" id="low-night"><div class="tl">Lowest night on record</div><div class="tv">{minus(t(yl.low.c)).replace(UNIT_SPACE, ' ')}</div><div class="ty">in {yl.low.year}, of {yl.n} years{warm ? `, ${warm}` : ''}</div></div>{/if}
            <!-- Round 358 (Design, 22 December): the three cold figures in the order of cold, lowest first, the middle one under
                 the name the cold card gives it; then the zone and band, and frost. -->
            {#if yl}<div class="htile" id="mean-low"><div class="tl">Average coldest night of the year</div><div class="tv">{minus(t(yl.mean)).replace(UNIT_SPACE, ' ')}</div><div class="ty">the average of each year&rsquo;s lowest, {yl.n} years{warm ? `, ${warm}` : ''}</div></div>{/if}
            {#if extremes.minP01 != null}<div class="htile" id="cold-floor"><div class="tl">Cold floor</div><div class="tv">{minus(t(extremes.minP01)).replace(UNIT_SPACE, ' ')}</div><div class="ty">one night in a hundred is colder than this{warm ? `; ${warm}` : ''}</div></div>{/if}
            {#if h}<div class="htile"><div class="tl">{#if h.usda && u}<Term k="usda">USDA zone</Term> ·{' '}{/if}<Term k="rhs">RHS band</Term></div><div class="tv">{#if h.usda && u}{u.zone} ·{' '}{/if}{h.rhs.band}</div><div class="ty" id="rhs-night">{yl && lowY != null && yl.low.year === lowY ? `${h.usda && u ? 'the zone from the average, the band ' : ''}from the lowest night` : `${h.usda && u ? 'the zone from the average, the band ' : ''}from one night, ${minus(t(h.rhs.lowC))}${lowY != null ? `, in ${lowY}` : ''}`}</div></div>
            {:else if few}<div class="htile" id="zone-few"><div class="tl">USDA zone · RHS band</div><div class="tv small">{tooFewWords(few, food)}</div></div>{/if}
            <div class="htile"><div class="tl">Frost</div><div class="tv small">{frostWording(extremes, land)}</div></div>
          </div>
        {/if}
        {#if few}<p class="lead" id="zone-few-why">These figures rest on {few} {food ? '' : 'wild '}spot{few === 1 ? '' : 's'}. A zone would say more than so few can show, so none is given under {FEW_RECORDS}. The temperatures are shown as read. <a href="/about/how#zone-few">The rule</a></p>{/if}
        {#if isPartSea(land)}<p class="lead" id="zone-why">{few ? '' : 'Habitat zone: not given. '}{NO_ZONE_SEA} {seaWarning(land!).replace('this figure is', 'these figures are')}</p>{/if}
        {#if h}<p class="lead" id="hard-habitat">These describe the place, not a tested limit for the plant. The zone and the band are the habitat&rsquo;s too, worked out from where it grows wild.</p>
          {#if h.usda && u}<p class="lead" id="zone-run">{zoneWords(alike, u.zone, units, yl?.mean)}</p>{/if}
          <p class="lead" id="record-low">The lowest night was {minus(t(h.rhs.lowC))}{lowY != null ? `, in ${lowY}` : ''}{nextLow ? `; the next lowest ${minus(t(nextLow.c))}, in ${nextLow.year}` : ''}. The RHS band rests on that one night of a coarse weather model. The USDA zone rests on the mean of every year&rsquo;s lowest.{#if extremes}{' '}The cold floor, 1 night in 100 colder, is {minus(t(extremes.minP01))}.{/if}</p>{:else if !few && !isPartSea(land)}<p class="note">Not worked out for this page yet: its record was written before the hardiness figures were.</p>{/if}
        {#if extremes && extremes.lapseAppliedM != null && Math.abs(extremes.lapseAppliedM) > BIG_LAPSE_M}<p class="note" id="lapse-big">The typical cell lies {heightWords(extremes.lapseAppliedM)} {extremes.lapseAppliedM > 0 ? 'above' : 'below'} NASA POWER's cell, so these figures are corrected {degWords(extremes.lapseAppliedM)} {extremes.lapseAppliedM > 0 ? 'colder' : 'warmer'}. At mountain stations, corrections this large missed by several degrees, most often too cold on summits. <a href="/about/how#stations">The stations</a></p>{/if}
        {#if high}<p class="note" id="spot-height">{high}</p>{/if}
        {#if chelsa}<p class="note" id="cold-chelsa">{chelsa}</p>{/if}
        {#if food}<p class="note" id="cold-food"><a href="#food-note">{outside ? "This place lies outside Kew's words for the range" : 'Some spots may be of planted ones'}</a></p>{/if}
      </div>
      {#if extremes?.lows}
        <div class="hcard">
          <YearLows lows={extremes.lows} floorC={extremes.minP01} zone={u?.zone ?? null} {units} {warm} />
          <p class="csrc">NASA POWER, daily, at a typical spot. The cell and its correction are below.</p>
        </div>
      {/if}
    </div>
    {#if h}
      <div class="folds">
        <details class="hfold" id="usda-how">
          <summary>How the USDA zone is worked out</summary>
          <p class="how"><span class="hk"><Term k="usda">USDA zone</Term> of the habitat</span> {#if h.usda && u}<b class="v">{u.zone}</b>: the mean of the typical spot&rsquo;s lowest night in each of {h.usda.years} complete years, {h.usda.from}–{h.usda.to}: {minus(`${u.c}\u00a0°C`)}, or {minus(`${u.f}\u00a0°F`)}, each rounded from the exact mean, in zone {u.zone}{usdaRange(u.zone) ? ` (${minus(usdaRange(u.zone)!)})` : ''}. USDA&rsquo;s zones are the 30-year mean of each year&rsquo;s lowest temperature, in 10&nbsp;°F zones with 5&nbsp;°F half-zones (<a href="https://planthardiness.ars.usda.gov/">USDA Plant Hardiness Zone Map</a>). This mean is of the years the series holds, not USDA&rsquo;s 1991–2020.{:else}<b class="v none">not worked out</b>: {h.usdaWhy ?? `a mean needs ${USDA_YEARS_MIN} complete years`}.{/if}</p>
        </details>
        <details class="hfold" id="rhs-how">
          <summary>How the RHS band is worked out</summary>
          <p class="how"><span class="hk"><Term k="rhs">RHS band</Term> of the record low</span> <b class="v">{h.rhs.band}</b>: the record low falls in RHS&rsquo;s {h.rhs.band} band ({rhsOf(h.rhs.band).range}: {rhsOf(h.rhs.band).words}; <a href="https://www.rhs.org.uk/plants/trials-awards/award-of-garden-merit/rhs-hardiness-rating">RHS hardiness rating</a>): {minus(t(h.rhs.lowC))}, the lowest night in {h.rhs.years} years.</p>
        </details>
        <details class="hfold" id="cell-how">
          <summary>The grid cell and the correction</summary>
          <p class="how">Lows from {srcWords(h.src)}.</p>
          <!-- Round 257 (OUTSIDE 101, 1): the typical cell's own elevation is said here, as that cell's; the Ground card's figure is the median across the cells. -->
          {#if cellElevation}<p class="how" id="cell-elevation">The typical cell's elevation: {srcWords(cellElevation, units)}.</p>{/if}
        </details>
      </div>
    {/if}
  </section>
{:else if zoneWhy}
  <section class="hard" aria-labelledby="hard-t" id="hardiness">
    {#if heading}<h2 id="hard-t">How cold it gets</h2>{/if}
    <p class="lead" id="zone-why">No USDA zone or RHS band is derived for this habitat. {zoneWhy.text} <a href={zoneWhy.href}>Where the page says more</a>.</p>
  </section>
{/if}

<style>
  .hard { margin: 0; }
  .hcols { display: grid; grid-template-columns: minmax(0, 1fr); gap: 18px 48px; align-items: start; }
  @media (min-width: 900px) { .hcols { grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr); } }
  h2 { margin: 0 0 6px; font-family: var(--serif); font-size: var(--fs-2xl); font-weight: 400; line-height: 1.2; color: var(--ink); } /* round 157: a section title */
  .sub { margin: 0 0 16px; font-size: var(--fs-md); color: var(--ink3); max-width: 78ch; }
  .tiles { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin: 0 0 14px; }
  .htile { background: var(--card-bg); border-radius: var(--r-card); box-shadow: var(--card-sh); padding: 12px 14px; border: 1px solid var(--rule); min-width: 0; }
  .tl { border: 0; font-size: var(--fs-xs); color: var(--ink3); font-weight: 600; } /* round 417: the theme's .tl is a list with a rule at its top; this is a tile's label */
  .tv { font-size: var(--fs-tile); font-weight: 600; line-height: 1.15; font-variant-numeric: tabular-nums lining-nums; margin-top: 4px; }
  .ty { font-size: var(--fs-xs); color: var(--ink3); margin-top: 2px; }
  .tv.small { font-size: var(--fs-base); font-weight: 400; line-height: 1.4; }
  .lead { margin: 0 0 8px; font-size: var(--fs-base); line-height: 1.5; color: var(--ink); max-width: 66ch; }
  .note { margin: 6px 0 0; font-size: var(--fs-sm); color: var(--ink3); max-width: 66ch; }
  .hcard { background: var(--card-bg); border-radius: var(--r-card); box-shadow: var(--card-sh); padding: 16px 18px 12px; min-width: 0; }
  .csrc { margin: 6px 0 0; font-size: var(--fs-xs); color: var(--ink3); }
  .folds { margin: 18px 0 0; border-top: 1px solid var(--rule); }
  .hfold { border-bottom: 1px solid var(--rule); }
  .hfold > summary { cursor: pointer; padding: 11px 0; min-height: 44px; box-sizing: border-box; font-size: var(--fs-md); font-weight: 600; color: var(--ink2); }
  .hfold > summary:hover { color: var(--link); }
  .how { margin: 0 0 12px; font-size: var(--fs-md); line-height: 1.55; color: var(--ink2); max-width: 78ch; }
  .how .hk { color: var(--ink3); }
  .how .v { font-variant-numeric: tabular-nums lining-nums; color: var(--ink); }
  .how .v.none { color: var(--ink3); font-weight: 400; }
</style>
