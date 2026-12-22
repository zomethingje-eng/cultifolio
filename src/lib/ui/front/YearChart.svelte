<script lang="ts">
  /**
   * Round 360 (Design's screens 01 and 02): the year where today's plant grows wild, days, nights and rain, in the
   * habitat's own months. Drawn from the page's monthly medians; it holds no number of its own. `small` is the door's.
   */
  let { months, small = false }: { months: ReadonlyArray<{ tmax: number; tmin: number; precipMm: number }>; small?: boolean } = $props();
  const LETTERS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
  const temps = $derived(months.flatMap((m) => [m.tmax, m.tmin]));
  const lo = $derived(Math.min(...temps)), hi = $derived(Math.max(...temps));
  const top = $derived(Math.max(1, ...months.map((m) => m.precipMm)));
  const x = (i: number) => i * 10 + 5;
  const y = (t: number) => 3 + (1 - (t - lo) / (hi - lo || 1)) * 42;
  const path = (k: 'tmax' | 'tmin') => months.map((m, i) => `${i ? 'L' : 'M'}${x(i)} ${y(m[k]).toFixed(1)}`).join(' ');
</script>

<div class="yc" class:small role="img" aria-label="Days, nights and rain, month by month, where it grows wild">
  <span class="yk d" aria-hidden="true">days</span><span class="yk n" aria-hidden="true">nights</span><span class="yk r" aria-hidden="true">rain</span>
  <svg viewBox="0 0 120 78" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    {#each months as m, i (i)}{#if m.precipMm > 0}<rect class="rain" x={i * 10 + 2} y={78 - (m.precipMm / top) * 26} width="6" height={(m.precipMm / top) * 26} />{/if}{/each}
    <path class="days" d={path('tmax')} vector-effect="non-scaling-stroke" />
    <path class="nights" d={path('tmin')} vector-effect="non-scaling-stroke" />
  </svg>
  <span class="l" aria-hidden="true">{#each LETTERS as c, i (i)}<span>{c}</span>{/each}</span>
</div>

<style>
  .yc { display: grid; grid-template-columns: 2.75rem minmax(0, 1fr); column-gap: 4px; font-size: var(--fs-xs); color: var(--mut); line-height: 1.2; grid-template-rows: 1fr 1fr 1fr auto; }
  .yk { grid-column: 1; align-self: center; }
  .yk.d { grid-row: 1; color: var(--m-heat); }
  .yk.n { grid-row: 2; color: var(--m-cold); }
  .yk.r { grid-row: 3; color: var(--m-rain); }
  /* A fixed width capped at its box, so WebKit counts it as something to paint (round 345, r345p). */
  svg { grid-column: 2; grid-row: 1 / span 3; display: block; width: 100vw; max-width: 100%; height: 112px; }
  .l { grid-column: 2; display: grid; grid-template-columns: repeat(12, 1fr); text-align: center; margin-top: 3px; }
  .rain { fill: var(--m-rain); opacity: 0.45; }
  .days, .nights { fill: none; stroke: var(--m-heat); stroke-width: 2; stroke-linejoin: round; }
  .nights { stroke: var(--m-cold); stroke-dasharray: 4 3; }
  .small { font-size: 0.6875rem; }
  .small svg { height: 46px; }
</style>
