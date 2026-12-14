<script lang="ts">
  // Round 265 (UX-3's round 109, board 22a): the year at the habitat as a strip under its closed row. The month's days as a
  // line, its nights as a dashed line, its rain as bars, and the twelve month letters under them in the months the
  // section uses. Drawn from the section's own monthly medians; no number of its own: the section holds the figures. A
  // month with no value is a gap, not a zero (rule 2).
  import { inMyMonths } from '$climate/my-months';

  type M = { tmax?: number | null; tmin?: number | null; precipMm?: number | null };
  let { months, shift = 0, words }: { months: M[]; shift?: 0 | 6; words: string } = $props();

  const LETTERS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
  const ok = (v: number | null | undefined): v is number => typeof v === 'number' && Number.isFinite(v);
  const ms = $derived(inMyMonths(months, shift));
  const temps = $derived(ms.flatMap((m) => [m.tmax, m.tmin]).filter(ok));
  const lo = $derived(temps.length ? Math.min(...temps) : 0);
  const hi = $derived(temps.length ? Math.max(...temps) : 1);
  const rainTop = $derived(Math.max(1, ...ms.map((m) => m.precipMm).filter(ok)));
  // 12 columns of 10 units; temperatures in the top 30 units, rain bars in the bottom 18 (overlapping a little).
  const x = (i: number) => i * 10 + 5;
  const ty = (t: number) => 4 + (1 - (t - lo) / (hi - lo || 1)) * 26;
  /** A path of runs between gaps: a month with no value breaks the line. */
  function path(vals: Array<number | null | undefined>): string {
    let d = '', on = false;
    vals.forEach((v, i) => {
      if (!ok(v)) return void (on = false);
      d += `${on ? 'L' : 'M'}${x(i)} ${ty(v).toFixed(1)} `;
      on = true;
    });
    return d.trim();
  }
  const days = $derived(path(ms.map((m) => m.tmax)));
  const nights = $derived(path(ms.map((m) => m.tmin)));
</script>

<span class="ystrip">
  <svg viewBox="0 0 120 48" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    {#each ms as m, i (i)}{#if ok(m.precipMm) && m.precipMm > 0}<rect class="rain" x={i * 10 + 2} y={48 - (m.precipMm / rainTop) * 18} width="6" height={(m.precipMm / rainTop) * 18} />{/if}{/each}
    <path class="days" d={days} vector-effect="non-scaling-stroke" />
    <path class="nights" d={nights} vector-effect="non-scaling-stroke" />
  </svg>
  <span class="letters" aria-hidden="true">{#each LETTERS as l, i (i)}<span>{l}</span>{/each}</span>
  <span class="ywords">{words}</span>
</span>

<style>
  .ystrip {
    display: block;
  }
  svg {
    display: block;
    width: 100%;
    height: 48px;
    overflow: visible;
  }
  .rain {
    fill: var(--m-rain);
    opacity: 0.45;
  }
  .days,
  .nights {
    fill: none;
    stroke: var(--m-heat);
    stroke-width: 2;
    stroke-linejoin: round;
  }
  .nights {
    stroke: var(--m-cold);
    stroke-dasharray: 4 3;
  }
  .letters {
    display: grid;
    grid-template-columns: repeat(12, 1fr);
    text-align: center;
    font-size: var(--fs-xs);
    line-height: 1.2;
    margin-top: 2px;
    opacity: 0.75;
  }
  .ywords {
    display: block;
    font-size: var(--fs-xs);
    opacity: 0.7;
    margin-top: 2px;
  }
</style>
