<script lang="ts">
  /**
   * A plant's growing season on its page (round eighty-seven, t3; plan F7): what is set, or, since round 257 (OUTSIDE 103;
   * rule 3), the months the habitat's rain leaves dry, offered as months and said as the habitat's, never as what the plant
   * is. Nothing is written until the grower takes the offer or sets a season of their own; until then the plant is
   * watered by its space's rules. Once set, Today does not count the plant as due in its rest months, and says it is
   * resting and why, as what the grower did.
   */
  import { collection } from '$lib/db/open';
  import { seasonOf, suggestSeason, seasonAsk, ruleWords, noOfferWords, seasonSetWords, restAndDry, type Season, type SeasonFrom } from '$core/season';
  import { runs, type Year } from '$core/sheet';
  import type { Accession } from '$lib/db/types';
  import { toast } from '$lib/ui/toast.svelte';
  import { units } from '$lib/ui/units.svelte';
  import HemiChoice from '$lib/ui/HemiChoice.svelte';
  import { tick } from 'svelte';

  /** `year`: the species page's reading of the habitat (`growingYear`), null when there is none; `readerLat`: where the months are read for; `why`: why there is no reading, when there is none (for the sentence). */
  let { plant, year, readerLat, why = null }: { plant: Accession; year: Year | null; readerLat: number | null; why?: string | null } = $props();
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const set = $derived(seasonOf(plant));
  /** Its space's dry months and where they are set (round 181; 75.5): set beside the rest months, stated, never advised. */
  const cond = $derived(plant.locationId && collection.placeOf(plant.locationId) ? collection.conditions(plant.locationId) : null);
  const dryBy = $derived(cond?.dryMonths?.length ? cond.from.dryMonths ?? null : null);
  const suggestion = $derived(suggestSeason(year, readerLat));
  /** The offer waits on the reader's hemisphere (round 380): the habitat's months said, and the question asked. */
  const ask = $derived(seasonAsk(year, readerLat));
  /** The question goes with its answer: focus goes to the offer it made. */
  const answered = () => void tick().then(() => document.getElementById('season-confirm')?.focus());
  const both = $derived(set && set.season !== 'none' ? restAndDry(set.rest, cond?.dryMonths) : null);
  const bothSuggested = $derived(!set && suggestion && suggestion.season !== 'none' ? restAndDry(suggestion.rest, cond?.dryMonths) : null);
  let editing = $state(false);
  let busy = $state(false);
  let f = $state<{ season: Season; rest: number[] }>({ season: 'winter', rest: [] });
  /** The three months of the reader's summer or winter, for a season set with no suggestion to start from: a starting point the form shows, not a reading. None is ticked while the hemisphere is not said (round 380). */
  const quarter = (s: Season) => (readerLat == null ? [] : (readerLat < 0) === (s === 'winter') ? [12, 1, 2] : [6, 7, 8]);
  function open() {
    if (set) f = { season: set.season, rest: [...set.rest] };
    else if (suggestion) f = { season: suggestion.season, rest: [...suggestion.rest] };
    else f = { season: 'winter', rest: quarter('winter') };
    editing = true;
  }
  function pick(s: Season) {
    f.season = s;
    if (s === 'none') return;
    f.rest = suggestion && suggestion.season === s ? [...suggestion.rest] : quarter(s);
  }
  async function write(season: Season | null, rest: number[], from: SeasonFrom | null) {
    if (busy) return;
    busy = true;
    try {
      await collection.put('accession', plant.id, { season, restMonths: season && season !== 'none' ? [...rest].sort((a, b) => a - b) : null, seasonFrom: from });
      editing = false;
      toast.show(season ? 'Growing season saved.' : 'Growing season cleared; the plant follows its space.');
    } catch (e) {
      toast.show(`Not saved: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      busy = false;
    }
  }
  const confirm = () => suggestion && write(suggestion.season, suggestion.rest, suggestion.rule);
  /** The form's own: the suggestion's rule only when what is saved is the suggestion as it was read. */
  function save() {
    if (f.season !== 'none' && (!f.rest.length || f.rest.length >= 12)) return;
    const same = suggestion && suggestion.season === f.season && suggestion.rest.join() === [...f.rest].sort((a, b) => a - b).join();
    void write(f.season, f.rest, same ? suggestion!.rule : 'grower');
  }
  const restBad = $derived(f.season !== 'none' && (!f.rest.length || f.rest.length >= 12));
  /** Why nothing is offered, in the habitat's terms: under 120 mm and spread rain here, the plant page's reason otherwise (round 257). */
  const noOffer = $derived(noOfferWords(year, units.current));
  /** The fold's line (round 136): the season as set, said as the grower's (round 257), or not set. */
  const stateLine = $derived(set ? (set.from === 'grower' ? seasonSetWords(set).replace(/^A /, '').replace(/^No rest/, 'no rest') : set.season === 'none' ? 'no rest months' : `resting ${set.rest.length ? runs(set.rest) : 'in no month'}`) : 'not set');
</script>

<!-- One line with its state (round 136; MYPLANTS 31 item 7): what is set, the suggestion to confirm, or "none yet"; opened by the reader. -->
<details class="season fold1" id="growing-season">
  <summary class="secrule"><h2>Growing season</h2><div class="line"></div><span class="n" id="season-state">{stateLine}</span></summary>
  {#if !editing}
    {#if set}
      <p id="season-set"><b>{seasonSetWords(set)}</b>{set.from === 'grower' ? ', as you set it' : ''}. {#if set.season !== 'none'}Today does not count it as due in those months, and says it is resting.{#if both}{' '}<span id="season-dry">{dryBy ?? 'Its space'} is kept dry {both.dry}, so Today counts it as due by its rhythm only {both.due}.</span>{/if}{:else}Today counts it as due by its rhythm all year, outside any months its space is kept dry.{/if} <button class="linkish" type="button" id="season-change" onclick={open}>Change</button></p>
    {:else if suggestion}
      <p id="season-suggested"><b>Not set.</b> {ruleWords(suggestion)}</p>
      <p class="small muted">That is the habitat's rain, not this plant. If you rest it outside those months, {runs(suggestion.rest)}, Today does not count it as due then.{#if bothSuggested}{' '}<span id="season-dry-ask">{dryBy ?? 'Its space'} is kept dry {bothSuggested.dry}, so Today would count it as due by its rhythm only {bothSuggested.due}.</span>{/if}</p>
      <p class="acts"><button class="btn small" type="button" id="season-confirm" onclick={confirm} aria-disabled={busy}>Rest it {runs(suggestion.rest)}</button> <button class="btn small" type="button" id="season-other" onclick={open}>Set my own</button></p>
    {:else if ask}
      <p id="season-ask"><b>Not set.</b> {ask} <HemiChoice id="season-hemi" lead={false} onpick={answered} /></p>
      <p class="small muted">That is the habitat's rain, not this plant. Until a season is set Today counts it as due by its rhythm in every month its space is not kept dry.</p>
      <p class="acts"><button class="btn small" type="button" id="season-open" onclick={open}>Set my own</button></p>
    {:else}
      <p id="season-none"><b>Not set.</b> {noOffer ?? (why ? `${why[0].toUpperCase()}${why.slice(1)}.` : '')}</p>
      <p class="small muted">Set a season yourself if this plant has one. Until then Today counts it as due by its rhythm in every month its space is not kept dry.</p>
      <p class="acts"><button class="btn small" type="button" id="season-open" onclick={open}>Set my own</button></p>
    {/if}
  {:else}
    <form class="seasonform" onsubmit={(e) => { e.preventDefault(); save(); }}>
      <fieldset class="kinds"><legend>It grows</legend>
        <label><input type="radio" name="season" checked={f.season === 'winter'} onchange={() => pick('winter')} /> In winter (a winter-grower)</label>
        <label><input type="radio" name="season" checked={f.season === 'summer'} onchange={() => pick('summer')} /> In summer (a summer-grower)</label>
        <label><input type="radio" name="season" checked={f.season === 'none'} onchange={() => pick('none')} /> All year, no rest</label>
      </fieldset>
      {#if f.season !== 'none'}
        <fieldset class="months"><legend>Rests in</legend>
          {#each MON as m, i (i)}<label class="mo"><input type="checkbox" checked={f.rest.includes(i + 1)} onchange={(e) => { const on = e.currentTarget.checked; f.rest = on ? [...new Set([...f.rest, i + 1])] : f.rest.filter((x) => x !== i + 1); }} />{m}</label>{/each}
        </fieldset>
        {#if restBad}<p class="small bad" id="season-bad">Tick from one to eleven months.</p>{/if}
      {/if}
      <p class="acts"><button class="btn pri small" type="submit" id="season-save" aria-disabled={busy || restBad}>Save</button> <button class="btn small" type="button" onclick={() => (editing = false)}>Cancel</button>{#if set}{' '}<button class="linkish" type="button" id="season-clear" onclick={() => write(null, [], null)}>Clear it, follow its space</button>{/if}</p>
    </form>
  {/if}
</details>

<style>
  .season p { margin: 6px 0 0; font-size: var(--fs-md); line-height: 1.5; }
  .acts { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  .acts .btn { min-height: var(--tap); }
  .linkish { min-height: var(--tap); }
  .muted { color: var(--ink3); }
  .bad { color: var(--bad); }
  fieldset { border: 0; padding: 0; margin: 8px 0 0; }
  legend { font-size: var(--fs-sm); font-weight: 600; color: var(--ink2); padding: 0; }
  .kinds label { display: flex; align-items: center; gap: 8px; min-height: var(--tap); font-size: var(--fs-md); }
  .months { display: flex; flex-wrap: wrap; gap: 0 4px; }
  .months legend { width: 100%; }
  .mo { display: inline-flex; align-items: center; gap: 4px; min-height: var(--tap); min-width: 4.2em; font-size: var(--fs-md); }
</style>
