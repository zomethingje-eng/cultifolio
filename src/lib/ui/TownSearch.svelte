<script lang="ts">
  /**
   * A town for the frost watch's location, typed instead of the browser's location (round 107; the first hand-off's round 7).
   * Asked on a press (`/api/place`, which asks OpenStreetMap's Nominatim from the server), up to five places to choose
   * from, each with its coordinates; the one chosen is handed to `onpick`. A source that refused or did not answer, or a
   * call held back, is said as that; no place found is said as none found for those words.
   */
  import { tick, type Snippet } from 'svelte';
  import { PLACE_MIN, PLACE_MAX, isPostalCode, shortPlace, type Place } from '$lib/weather/place';
  let { onpick, id = 'town', said, inForm = false }: { /** Inside another form, where a form of its own may not stand (round 469: a space's). */ inForm?: boolean;  onpick: (p: Place & { short: string }) => void; id?: string; /** What the page answers to a town chosen (round 396: Settings, whose answer stood below the list): it takes the list's place. */ said?: Snippet } = $props();
  let saidEl = $state<HTMLElement>();
  async function pick(p: Place) {
    onpick({ ...p, short: shortPlace(p) });
    if (!said) return;
    places = null; q = '';
    await tick();
    saidEl?.focus(); // the button pressed is gone with the list
  }
  let q = $state('');
  let asked = $state(''); // the words the list answers, whatever is typed since
  let busy = $state(false);
  let places = $state<Place[] | null>(null);
  let credit = $state('');
  let msg = $state('');
  async function find(e: Event) {
    e.preventDefault();
    if (busy) return;
    const words = q.trim();
    if (words.length < PLACE_MIN) { msg = 'Type a town or a postal code first.'; return; }
    busy = true; msg = ''; places = null;
    try {
      const r = await fetch(`/api/place?q=${encodeURIComponent(words)}`);
      const j = (await r.json().catch(() => null)) as { places?: Place[]; credit?: string; error?: string; held?: boolean } | null;
      if (!r.ok || !j?.places) msg = j?.error ? `${j.error[0].toUpperCase()}${j.error.slice(1)}.` : 'The place search did not answer; try again, or use your location.';
      else { places = j.places; asked = words; credit = j.credit ?? ''; if (!j.places.length) msg = `No place found for “${words}”. Try the nearest town, or add the country.`; }
    } catch {
      msg = 'The place search did not answer; try again, or use your location.';
    }
    busy = false;
  }
</script>

{#snippet box()}
  <label for="{id}-q">A town or postal code</label>
  <span class="row"><input id="{id}-q" type="text" bind:value={q} maxlength={PLACE_MAX} autocomplete="address-level2" placeholder="e.g. Kew or 94110" onkeydown={(e) => { if (inForm && e.key === 'Enter') void find(e); }} /><button class="btn" type={inForm ? 'button' : 'submit'} onclick={(e) => { if (inForm) void find(e); }} disabled={busy}>{busy ? 'Finding…' : 'Find'}</button></span>
{/snippet}
{#if inForm}<div class="town">{@render box()}</div>{:else}<form class="town" onsubmit={find}>{@render box()}</form>{/if}
{#if msg}<p class="small muted" role="status" id="{id}-msg">{msg}</p>{/if}
{#if said}<div role="status" tabindex="-1" class="said" bind:this={saidEl}>{@render said()}</div>{/if}
{#if places?.length}
  <ul class="places" id="{id}-list">
    {#each places as p (p.name + p.lat + p.lon)}<li><button class="linkish" type="button" onclick={() => void pick(p)}>{p.name}</button> <span class="muted small">{p.lat}, {p.lon}</span></li>{/each}
  </ul>
  {#if isPostalCode(asked)}<p class="small muted">Not here? Add the country, as in “{asked}, Australia”.</p>{/if}
  <p class="small muted credit">{credit}.</p>
{/if}

<style>
  .town { display: flex; flex-direction: column; gap: 4px; margin: 8px 0 0; }
  .town label { font-size: var(--fs-sm); color: var(--ink2); }
  .row { display: flex; gap: 8px; flex-wrap: wrap; }
  .row input { flex: 1 1 12rem; min-width: 0; }
  .places { list-style: none; padding: 0; margin: 8px 0 0; display: grid; gap: 6px; }
  .places button { text-align: left; min-height: var(--tap); }
  .credit { margin: 6px 0 0; }
  .said:focus { outline: none; }
</style>
