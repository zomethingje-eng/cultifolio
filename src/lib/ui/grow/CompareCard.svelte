<script lang="ts">
  /**
   * "On <space>, against its habitat" (round 130; MYPLANTS 31, item 5): SPECIES 20's lens for this plant's space, on the
   * plant's page, open. The space's kind chooses the view, as on the species page (`$climate/lens-spaces`); its own or
   * inherited temperature and light are set against the habitat's figures, a small chart beside, then the fixed closing
   * line and the species page. A missing input is its prompt, never a figure. Nothing leaves the device: the habitat's
   * figures are the species page's, already read for this page, and the space's are the collection's.
   *
   * Round 359: the temperature's sentence is `$core/beside`'s, as on the species page and in the line after a plant is
   * added: the coldest at the plant beside the average coldest night of the year, a room at night beside the coldest
   * month's average nightly low. It was set beside the cold floor and the coolest month's average night.
   */
  import { tempN, tempUnit, deltaT, type Units } from '$core/units';
  import { viewOfPath, windowsillLines, lightsLines, molADay, type SpaceLine } from '$climate/lens-spaces';
  import { coldBeside, lightBeside, BESIDE_CLOSING, type BesideHabitat } from '$core/beside';
  import { dayLengths } from '$climate/day-length';
  import { inMyMonths } from '$climate/my-months';
  import { atHabitat } from '$core/runs';
  type M = { tmax: number; tmin: number; dli?: number };
  /**
   * Round 394: the chart is drawn in the reader's months, as the species page's year is, and says whose they are. `shift`:
   * 6 where the habitat's year is moved for the reader, else 0; `south`: the habitat's side of the equator while the
   * reader's is not known, null once it is.
   */
  let { months, habitat, lat, space, units, speciesHref, shift = 0, south = null }: {
    shift?: 0 | 6; south?: boolean | null;
    months: M[]; habitat: BesideHabitat; lat: number | null;
    space: { id: string; name: string; kinds: Array<string | null>; lampAt?: number; floorC: number | null; floorHeld: boolean; floorRoom: boolean; ppfd: number | null; lightHours: number | null };
    units: Units; speciesHref: string;
  } = $props();

  /** The chart's months, the reader's first; the sentences read the habitat's own, beside its own day lengths. */
  const drawn = $derived(inMyMonths(months, shift));
  const whose = $derived(shift ? 'January to December for you · July to June at the habitat' : south != null ? `January to December ${atHabitat({ south })}` : 'January to December');
  const fmtT = (c: number) => `${tempN(c, units, 1)}\u00a0${tempUnit(units)}`;
  const fmtD = (c: number) => deltaT(c, units);
  // Round 272 (UX-5 amendment 8): the hours alone make a lamp, as on the species page (lens-bus's lampOf).
  const lamp = $derived(space.lightHours);
  /** Its view by its kind; a space of no kind is read by what it sets: a temperature as under glass, a light as a sill. */
  const view = $derived(viewOfPath(space.kinds, lamp, space.lampAt ?? 0) ?? (space.floorC != null ? 'greenhouse' : 'windowsill'));
  const lines = $derived.by((): SpaceLine[] => {
    const f = { temp: fmtT, dtemp: fmtD };
    const cold = coldBeside({ name: space.name, yours: space, habitat, units, on: 'plant' });
    const colds: SpaceLine[] = cold ? [{ k: 'cold', text: cold.text }] : [];
    // A reading with no hours is shown, with what the day's figure lacks (round 359): it was asked for and not said.
    const reading = space.ppfd != null && space.lightHours == null ? lightBeside({ name: space.name, yours: space, habitat }) : null;
    // Under its own lamp, the temperature's line too where the space has a floor (round 175; 66.3): the lamp's line dropped the held temperature.
    if (view === 'lights') return [...lightsLines({ ppfd: space.ppfd, hours: space.lightHours, habitat: months, days: dayLengths(lat ?? 0), ...f }).filter((l) => l.k === 'lamp'), ...colds];
    if (view === 'windowsill') return [...windowsillLines({ ppfd: space.ppfd, hours: space.lightHours, nightC: null, yearLowC: null, habitat: months, ...f }), ...(reading ? [{ k: 'light', text: reading.text }] : []), ...colds];
    // Greenhouse, and Outdoors: what the space is set to hold or bottom out at.
    return colds;
  });
  const ask = $derived(
    view === 'windowsill' || view === 'lights'
      ? (space.ppfd == null || space.lightHours == null ? space.ppfd != null ? { what: 'Set its hours of light', why: 'to compare its light' } : { what: 'Set its light', why: 'and its hours, in µmol/m²/s or lux, to compare its light' } : null)
      : space.floorC == null ? { what: 'Set its temperature', why: 'the coldest it gets or the heater holds, to compare it' } : null
  );
  // The coldest it gets first, the easy figure, whether or not the light is set (round 181; the review hand-off's 75.3): it was
  // asked only once the light was, so a windowsill with nothing set asked only for µmol or lux.
  const askNight = $derived(view === 'windowsill' && space.floorC == null ? { what: 'Set its coldest temperature', why: 'to compare it' } : null);

  // The small chart: the habitat's days and nights through its year, and the space's own temperature or light across it.
  const W = 260, H = 70, P = 4;
  const nights = $derived(drawn.map((m) => m.tmin)), days = $derived(drawn.map((m) => m.tmax));
  const own = $derived(view === 'windowsill' || view === 'lights' ? null : space.floorC);
  const mol = $derived(space.ppfd != null && space.lightHours != null ? molADay(space.ppfd, space.lightHours) : null);
  const dli = $derived(drawn.every((m) => m.dli != null) ? drawn.map((m) => m.dli!) : null);
  const series = $derived(own != null || !dli ? { a: days, b: nights, line: own, unit: tempUnit(units) } : { a: dli, b: null as number[] | null, line: mol, unit: 'mol/m²/day' });
  const lo = $derived(Math.min(...series.a, ...(series.b ?? []), ...(series.line != null ? [series.line] : [])));
  const hi = $derived(Math.max(...series.a, ...(series.b ?? []), ...(series.line != null ? [series.line] : [])));
  const yy = (v: number) => P + ((hi - v) / (hi - lo || 1)) * (H - 2 * P);
  const xx = (k: number) => P + (k * (W - 2 * P)) / 11;
  /**
   * The key under the chart and the months along it (round 183; the review hand-off's 76.9 and 76.11): nothing said which
   * line was days, nights or the space. Days in the heat colour, nights dashed in the cold one, light in the light colour,
   * the space's figure in the ink, as on the species page; no axis figures, since the sentences beside it carry them.
   */
  const MI = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
  /** The lowest and the highest of a drawn line, in words (round 410: the light's curve had no figure at all). */
  const spanOf = (v: number[]) => { const f = (x: number) => (series.b ? tempN(x, units) : x.toFixed(0)); const [a, b] = [f(Math.min(...v)), f(Math.max(...v))]; return `${a === b ? a : `${a} to ${b}`}\u00a0${series.unit}`; };
  const lineWord = $derived(series.line == null ? null : own != null ? `this space, ${space.floorHeld ? 'held at' : space.floorRoom ? 'the room at night' : 'coldest'} ${fmtT(own)}` : `this space, ${series.line.toFixed(1)}\u00a0mol/m²/day`);
  const path = (v: number[]) => v.map((y, k) => `${k ? 'L' : 'M'}${xx(k).toFixed(1)},${yy(y).toFixed(1)}`).join('');
</script>

<section class="cmpcard" id="compare-card" aria-labelledby="compare-card-h">
  <div class="secrule"><h2 id="compare-card-h">On {space.name}, against its habitat</h2><div class="line"></div></div>
  <div class="cmpbody">
    <figure class="cmpfig">
      <svg viewBox="0 0 {W} {H + 14}" class="cmpchart" aria-hidden="true">
        <path d={path(series.a)} class={series.b ? 'ca' : 'ca light'} />
        {#if series.b}<path d={path(series.b)} class="cb" />{/if}
        {#if series.line != null}<line x1={P} x2={W - P} y1={yy(series.line)} y2={yy(series.line)} class="cl" />{/if}
        {#each MI as m, k (k)}<text x={xx(k)} y={H + 11} class="mi">{m}</text>{/each}
      </svg>
      <figcaption class="cmpkey" id="cmp-key">
        {#if series.b}<span><i class="k ka"></i>habitat days, {spanOf(series.a)}</span> <span><i class="k kb"></i>habitat nights, {spanOf(series.b)}</span>{:else}<span><i class="k ka light"></i>habitat light, {spanOf(series.a)}</span>{/if}
        {#if lineWord}<span><i class="k kl"></i>{lineWord}</span>{/if}
        <span class="muted" id="cmp-months">{whose}</span>
      </figcaption>
    </figure>
    <div class="cmptext">
      {#each lines as l (l.k)}<p id="cmp-{l.k}">{l.text}</p>{/each}
      {#if askNight}<p id="cmp-ask-night"><a class="tap" href="/places/{space.id}?edit=1">{askNight.what}</a> {askNight.why}.</p>{/if}
      {#if ask}<p id="cmp-ask"><a class="tap" href="/places/{space.id}?edit=1">{ask.what}</a> {ask.why}.</p>{/if}
      <p class="small muted" id="cmp-closing">{BESIDE_CLOSING} <a href="/species/{speciesHref}#hardiness">{habitat.yearLowC != null ? 'All three cold figures' : 'How cold it gets'}</a>. <a href="/species/{speciesHref}#year-panel">The species page</a> compares it month by month.</p>
    </div>
  </div>
</section>

<style>
  .cmpcard { margin: 18px 0 6px; }
  .cmpbody { display: flex; gap: 14px; align-items: flex-start; flex-wrap: wrap; }
  .cmpfig { margin: 0; flex: none; width: 260px; max-width: 100%; }
  .cmpchart { width: 100%; height: auto; display: block; }
  .mi { font: 9px var(--ui); fill: var(--ink3); text-anchor: middle; }
  .cmpkey { display: flex; flex-wrap: wrap; gap: 2px 12px; margin-top: 4px; font-size: var(--fs-sm); color: var(--ink2); }
  .cmpkey span { display: inline-flex; align-items: center; gap: 5px; }
  .k { display: inline-block; width: 16px; height: 0; border-top: 2px solid var(--ink); }
  .k.ka { border-top-color: var(--m-heat); }
  .k.ka.light { border-top-color: var(--m-light); }
  .k.kb { border-top: 2px dashed var(--m-cold); }
  .cmptext { flex: 1 1 220px; min-width: 0; }
  .cmptext p { margin: 0 0 6px; }
  .ca { fill: none; stroke: var(--m-heat); stroke-width: 1.6; }
  .ca.light { stroke: var(--m-light); }
  .cb { fill: none; stroke: var(--m-cold); stroke-width: 1.6; stroke-dasharray: 4 3; }
  .cl { stroke: var(--ink); stroke-width: 2; }
</style>
