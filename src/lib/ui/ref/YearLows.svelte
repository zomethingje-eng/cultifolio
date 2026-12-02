<script lang="ts">
  /**
   * The habitat's coldest night of each year, as bars (round 113; SPECIES 21): a dashed line at their mean, labelled with
   * the mean and the USDA zone it gives; a dotted line at the cold floor, "1 night in 100 is colder"; the coldest year's
   * bar darker, with its figure, and the caption naming the year. A year the series holds too few days of is a gap. The
   * figures are the series' own (`climate.extremes.lows`, NASA POWER), drawn in the reader's units. The chart is drawn for
   * the eye; its figures are in the caption and the table beside it, and a screen reader is given the caption.
   */
  import { yearLows, lowsScale, belowZone } from './year-lows';
  import { tempN, tempUnit, type Units } from '$core/units';
  let { lows, floorC, zone, units }: { lows: { from: number; t: ReadonlyArray<number | null> }; floorC: number; zone: string | null; units: Units } = $props();
  const y = $derived(yearLows(lows));
  const W = 640, H = 170, T = 10, B = 22;
  /** Round 154: the chart's words held at 12 px as drawn, whatever its width (an SVG's text scales with its frame); the
   *  margins for the axis and the two labels at the right grow with them. */
  let figW = $state(0);
  const fsu = $derived(figW > 0 ? Math.max(9, (12.5 * W) / figW) : 15);
  const L = $derived(Math.max(40, Math.round(fsu * 2.6)));
  const R = $derived(Math.max(150, Math.round(fsu * 11.5)));
  // Round 158 (the look hand-off's 52): bars that do not start at zero overstate the differences between years. The bars
  // start at the reader's zero (0 °C, or 0 °F) where it is near the lows: inside their range, or no further from the
  // nearest low than the lows' own spread. Where zero would crush them (a habitat whose lows run from −35 to −28 °C), each
  // year is a point on the line of years, and no bar is drawn.
  const zeroC = $derived(units === 'us' ? (0 - 32) * (5 / 9) : 0);
  const vals = $derived(y ? y.bars.flatMap((b) => (b.c === null ? [] : [b.c])) : []);
  const asBars = $derived.by(() => {
    if (!vals.length) return true;
    const lo = Math.min(...vals), hi = Math.max(...vals);
    if (lo <= zeroC && hi >= zeroC) return true;
    return Math.min(Math.abs(lo - zeroC), Math.abs(hi - zeroC)) <= Math.max(hi - lo, 1);
  });
  const scale = $derived(y ? lowsScale([...vals, floorC, y.meanC, ...(asBars ? [zeroC] : [])]) : null);
  const t = (c: number) => `${tempN(c, units, 1)} ${tempUnit(units)}`.replace(/(^|\s)-(?=\d)/g, '$1−');
  const yOf = (c: number) => (scale ? T + ((scale.max - c) / (scale.max - scale.min)) * (H - T - B) : 0);
  const bw = $derived(y ? (W - L - R) / y.bars.length : 0);
  // The two labels at the right a line apart at least (round 144): where the mean and the cold floor are close, the lower
  // label moves down and the upper up, by half the shortfall each; the lines stay where they are.
  const labs = $derived.by(() => {
    if (!y) return { mean: 0, floor: 0 };
    const m = yOf(y.meanC) + 4, f = yOf(floorC) + 4, gap = 13, d = Math.abs(m - f);
    if (d >= gap) return { mean: m, floor: f };
    const push = (gap - d) / 2;
    return f <= m ? { mean: m + push, floor: f - push } : { mean: m - push, floor: f + push };
  });
  // Round 144 (GROWERS 42 b): a count of the bars below the zone's lower edge, in the reader's unit (°F exact, °C to a tenth).
  const below = $derived(y ? belowZone(y, zone) : null);
  const edge = (b: NonNullable<typeof below>) => (units === 'us' ? `${b.edgeF} °F` : `${tempN(b.edgeC, units, 1)} °C`).replace(/(^|\s)-(?=\d)/g, '$1−');
</script>

{#if y && scale}
  <figure class="lows" bind:clientWidth={figW} style="--fsu: {fsu}px">
    <svg viewBox="0 0 {W} {H}" role="img" aria-labelledby="lows-cap" preserveAspectRatio="xMinYMin meet">
      {#each scale.ticks as v (v)}
        <line x1={L} x2={W - R} y1={yOf(v)} y2={yOf(v)} class="grid" />
        <text x={L - 6} y={yOf(v) + 4} class="tick" text-anchor="end">{tempN(v, units, 0).replace(/^-/, '−')}</text>
      {/each}
      {#each y.bars as b, i (b.year)}
        {#if b.c !== null}
          {#if asBars}<rect x={L + i * bw + bw * 0.15} width={bw * 0.7} y={Math.min(yOf(b.c), yOf(zeroC))} height={Math.max(1, Math.abs(yOf(zeroC) - yOf(b.c)))} class="bar" class:cold={b.year === y.coldest.year} />
          {:else}<circle cx={L + i * bw + bw / 2} cy={yOf(b.c)} r={Math.min(4, bw * 0.45)} class="bar dot" class:cold={b.year === y.coldest.year} />{/if}
        {/if}
      {/each}
      {#if asBars}<line x1={L} x2={W - R} y1={yOf(zeroC)} y2={yOf(zeroC)} class="zero" />{/if}
      <line x1={L} x2={W - R} y1={yOf(y.meanC)} y2={yOf(y.meanC)} class="mean" />
      <text x={W - R + 6} y={labs.mean} class="lab">mean {t(y.meanC)}{zone ? `, zone ${zone}` : ''}</text>
      <line x1={L} x2={W - R} y1={yOf(floorC)} y2={yOf(floorC)} class="floor" />
      <text x={W - R + 6} y={labs.floor} class="lab">1 night in 100 is colder</text>
      <text x={L + y.bars.findIndex((b) => b.year === y.coldest.year) * bw + bw / 2} y={yOf(y.coldest.c) + 13} class="lab cold" text-anchor="middle">{t(y.coldest.c)}</text>
      <text x={L} y={H - 4} class="tick">{y.from}</text>
      <text x={W - R} y={H - 4} class="tick" text-anchor="end">{y.to}</text>
    </svg>
    <figcaption id="lows-cap">The lowest night of each year at the typical spot, {y.from}–{y.to} ({y.n} years with a low): the coldest {t(y.coldest.c)} in {y.coldest.year}, the warmest {t(y.warmest.c)}, their mean {t(y.meanC)}{zone ? ` (USDA zone ${zone})` : ''}. The dotted line is the cold floor, {t(floorC)}: 1 night in 100 is colder.</figcaption>
  </figure>
  {#if below}<p class="below" id="lows-below">In {below.n} years, the lowest night fell below {edge(below)}, the lower edge of zone {below.zone}, in {below.k}.</p>{/if}
{/if}

<style>
  .lows { margin: 4px 0 12px; }
  svg { width: 100%; height: auto; display: block; }
  .grid { stroke: var(--rule2); stroke-width: 1; }
  /* Round 154: no text under 12 px; the chart is 640 units wide, drawn about 520 px wide on a desktop and 330 on a phone. */
  .tick { font-size: var(--fsu, 15px); fill: var(--ink3); font-variant-numeric: tabular-nums; }
  .zero { stroke: var(--ink3); stroke-width: 1; }
  .bar { fill: var(--m-cold); opacity: 0.55; }
  .bar.cold { opacity: 1; }
  .mean { stroke: var(--ink); stroke-width: 1.2; stroke-dasharray: 5 4; }
  .floor { stroke: var(--ink2); stroke-width: 1.2; stroke-dasharray: 1.5 3; }
  .lab { font-size: var(--fsu, 15px); fill: var(--ink2); }
  .lab.cold { fill: var(--ink); font-weight: 600; paint-order: stroke; stroke: var(--bg); stroke-width: 3px; stroke-linejoin: round; } /* round 144: read over the bars beside it */
  figcaption { font-size: var(--fs-sm); color: var(--ink2); margin-top: 6px; line-height: 1.5; }
  .below { font-size: var(--fs-sm); color: var(--ink2); margin: -6px 0 6px; }
</style>
