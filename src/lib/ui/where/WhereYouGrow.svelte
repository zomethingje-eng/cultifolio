<script lang="ts">
  /**
   * "Where you grow" (round 272; UX-5 5.1, amendment 8; board 28's first frames): one sheet, opened from the species page's
   * "Set it beside where you grow", from each of Growing it's "Add a …" links and from the year panel's prompts, at the kind the link names.
   * Its first view lists the reader's location and spaces to pick, then the four kinds; a kind's view asks the least its
   * comparison needs (where-save.ts), saves an ordinary space (or the location in Settings), closes, and the year section
   * opens with that place under "Compare with". A toast says what was saved, with Undo. Nothing has a guessed default and
   * nothing here says what the plant needs: the comparison's own lines do the rest, in the live card's words.
   *
   * Round 359: asked from "Set it beside where you grow" (`st.box`), what is saved or picked is answered in that box
   * (`besideSaved`) and the page stays where it is. A windowsill with no thermometer takes the room at night, labelled so.
   */
  import { tick } from 'svelte';
  import Sheet from '$lib/ui/kit/Sheet.svelte';
  import { site as siteStore, type Site } from '$lib/ui/site.svelte';
  import { units } from '$lib/ui/units.svelte';
  import { collection, sync } from '$lib/db/open';
  import { toast } from '$lib/ui/toast.svelte';
  import { tempUnit } from '$core/units';
  import { LOCATION_WHY, PLACE_MIN, PLACE_MAX, shortPlace, type Place } from '$lib/weather/place';
  import { LENS_VIEWS, type LensView } from '$climate/lens-spaces';
  import { readSpaces, viewOf, showOnCharts, besideSaved, type SpaceIn, type WhereView } from '$lib/ui/ref/lens-bus.svelte';
  import { WHERE_KINDS, emptyForm, readForm, readTemp, gardenRecord, savedGardenWords, spaceName, spaceRecord, savedWords, savedPlaceWords, type WhereKind } from './where-save';

  let { st }: { st: { open: boolean; kind: WhereKind | null; n: number; box: boolean } } = $props();

  let kind = $state<WhereKind | null>(null);
  let f = $state(emptyForm());
  let msg = $state('');
  let busy = $state(false);
  let locating = $state(false);
  /** Where focus goes once a place is shown on the year's charts; null: back to the opening control. */
  let landed: (() => HTMLElement | null) | null = null;
  let pendingToast: (() => void) | null = null;

  // Each opening starts at the kind its link names, with nothing typed.
  $effect(() => {
    void st.n;
    kind = st.kind; f = emptyForm(); msg = ''; landed = null;
  });
  siteStore.load();

  const EMPTY = 'A figure you leave empty is left out of the comparison. Nothing is assumed in its place.';
  const ready = $derived(!!collection?.ready);
  const synced = $derived(!!sync?.configured);
  const spaces = $derived<SpaceIn[]>(ready ? readSpaces() : []);
  const mine = $derived(spaces.map((x) => ({ x, v: viewOf(x) })).filter((s): s is { x: SpaceIn; v: LensView } => s.v === 'greenhouse' || s.v === 'windowsill' || s.v === 'lights'));
  const label = (v: LensView) => LENS_VIEWS.find((x) => x.k === v)?.label ?? v;
  const pathName = (x: SpaceIn) => collection.locationPath(x.l.id).map((l) => l.name).join(' › ');
  const tu = $derived(tempUnit(units.current));
  const space = $derived(kind && kind !== 'outdoors' ? readForm(kind, f, units.current) : null);
  const name = $derived(kind ? spaceName(kind, f.glass, ready ? collection.locations.map((l) => l.name) : []) : '');
  const title = $derived(kind == null ? 'Where you grow' : kind === 'outdoors' ? 'Outdoors' : kind === 'greenhouse' ? 'A greenhouse or cold frame' : kind === 'windowsill' ? 'A windowsill' : 'Under lights');

  /** The year section opened, the place chosen under "Compare with", focus on that choice. */
  function shown(v: LensView, id: string | null) {
    if (st.box) {
      besideSaved.view = v as WhereView;
      besideSaved.spaceId = id;
      besideSaved.n++;
      landed = () => document.querySelector<HTMLElement>(`#set-beside [data-kind="${v}"]`);
      st.open = false;
      return;
    }
    const fold = document.querySelector<HTMLDetailsElement>('details[data-fold="s-climate"]');
    if (fold && !fold.open) fold.open = true;
    showOnCharts(v, id);
    landed = () => {
      const sel = document.querySelector<HTMLElement>('#year-panel .lenssel select');
      if (sel && sel.offsetParent) return sel;
      return document.querySelector<HTMLElement>('#lens-row button[aria-pressed="true"]');
    };
    st.open = false;
  }
  function closed() {
    const t = pendingToast;
    pendingToast = null;
    // After focus has moved, so the toast's way back is the place it moved to.
    if (t) queueMicrotask(t);
  }

  // Outdoors: the location, as Settings and Growing it set it.
  const frostCheck = () => void import('$lib/ui/frost.svelte').then((m) => m.frost.check(true)).catch(() => {}); // the frost watch asks again on Today's next open
  function setSite(s: Site, place: string) {
    const was = siteStore.current ? { ...siteStore.current } : null;
    siteStore.set(s);
    frostCheck();
    pendingToast = () => toast.show(savedPlaceWords(place), 8000, { label: 'Undo', run: () => { siteStore.set(was); frostCheck(); } });
    shown('outdoors', null);
  }
  const coords = (la: number, lo: number) => `${la.toFixed(2)}, ${lo.toFixed(2)}`;
  function locate() {
    if (!navigator.geolocation) { msg = 'This browser has no location service. Find a town instead.'; return; }
    locating = true; msg = '';
    navigator.geolocation.getCurrentPosition(
      (p) => { locating = false; const la = +p.coords.latitude.toFixed(3), lo = +p.coords.longitude.toFixed(3); setSite({ lat: la, lon: lo }, coords(la, lo)); },
      (e) => { locating = false; msg = e.message; },
      { timeout: 10000 }
    );
  }

  async function save() {
    if (!kind || kind === 'outdoors' || !space?.ready || busy) return;
    const k = kind, r = space, n = name, form = { ...f };
    busy = true; msg = '';
    try {
      const rec = await collection.addLocation(spaceRecord(k, form, r, n));
      pendingToast = () => toast.show(savedWords(n, k, form, r, units.current), 8000, { label: 'Undo', run: () => void collection.removeLocation(rec.id) });
      shown(k, rec.id);
    } catch (e) {
      msg = `Not saved: ${(collection.lastWriteError ?? (e instanceof Error ? e.message : String(e))).replace(/\.$/, '')}.`;
    } finally { busy = false; }
  }
  /** Round 395: outdoors, the reader's own coldest night, asked only from the box that sets it beside the habitat's. */
  const cold = $derived(readTemp(f.temp, units.current));
  async function saveCold(e: SubmitEvent) {
    e.preventDefault();
    if (cold.v == null || busy) return;
    const n = name, c = cold.v, u = units.current;
    busy = true; msg = '';
    try {
      const rec = await collection.addLocation(gardenRecord(n, c));
      pendingToast = () => toast.show(savedGardenWords(n, c, u), 8000, { label: 'Undo', run: () => void collection.removeLocation(rec.id) });
      shown('outdoors', rec.id);
    } catch (err) {
      msg = `Not saved: ${(collection.lastWriteError ?? (err instanceof Error ? err.message : String(err))).replace(/\.$/, '')}.`;
    } finally { busy = false; }
  }
  /**
   * A place found by name: TownSearch's own ask (`/api/place`, OpenStreetMap's Nominatim from the server, on a press), in
   * the same words. Written here rather than imported: shared with Today and Settings, TownSearch became a chunk of its
   * own listed in every page's entry, past the species page's first-download ceiling.
   */
  let townQ = $state('');
  let finding = $state(false);
  let places = $state<Place[] | null>(null);
  let credit = $state('');
  async function find(e: SubmitEvent) {
    e.preventDefault();
    if (finding) return;
    const words = townQ.trim();
    if (words.length < PLACE_MIN) { msg = 'Type a town or a place first.'; return; }
    finding = true; msg = ''; places = null;
    try {
      const r = await fetch(`/api/place?q=${encodeURIComponent(words)}`);
      const j = (await r.json().catch(() => null)) as { places?: Place[]; credit?: string; error?: string } | null;
      if (!r.ok || !j?.places) msg = j?.error ? `${j.error[0].toUpperCase()}${j.error.slice(1)}.` : 'The place search did not answer. Try again, or use your location.';
      else { places = j.places; credit = j.credit ?? ''; if (!j.places.length) msg = `No place found for “${words}”.`; }
    } catch {
      msg = 'The place search did not answer. Try again, or use your location.';
    }
    finding = false;
  }
  const back = async () => { kind = null; msg = ''; await tick(); document.querySelector<HTMLElement>('#where-kinds button')?.focus(); };
</script>

<Sheet bind:open={st.open} id="where" {title} refocus={() => landed?.() ?? null} onclose={closed}>
  {#if kind == null}
    <p class="lead">Pick one. Each asks one or two figures, then shows this plant&rsquo;s habitat beside it.</p>
    {#if siteStore.current || mine.length}
      <p class="cap">Yours</p>
      <ul class="rows" id="where-yours">
        {#if siteStore.current}{@const c = siteStore.current}<li><button type="button" class="row" onclick={() => shown('outdoors', null)}><b>Your location</b><span>{c.name ?? coords(c.lat, c.lon)} · Outdoors</span><span class="chev" aria-hidden="true">›</span></button></li>{/if}
        {#each mine as s (s.x.l.id)}<li><button type="button" class="row" onclick={() => shown(s.v, s.x.l.id)}><b>{pathName(s.x)}</b><span>{label(s.v)}</span><span class="chev" aria-hidden="true">›</span></button></li>{/each}
      </ul>
      <p class="cap">Add another</p>
    {/if}
    <ul class="rows" id="where-kinds">
      {#each WHERE_KINDS as w (w.k)}<li><button type="button" class="row" data-kind={w.k} onclick={() => { kind = w.k; msg = ''; }}><b>{w.label}</b><span>{w.asks}</span><span class="chev" aria-hidden="true">›</span></button></li>{/each}
    </ul>
  {:else}
    <p class="crumb"><button type="button" class="linkish" onclick={back}>‹ Where you grow</button></p>
    {#if kind === 'outdoors'}
      <p class="prow"><button type="button" class="btn primary big" id="where-locate" onclick={locate} disabled={locating}>{locating ? 'Locating…' : 'Use my location'}</button></p>
      <form class="town" onsubmit={find}>
        <label class="cap" for="where-town-q">Or find a town</label>
        <span class="trow"><span class="field"><input id="where-town-q" type="text" bind:value={townQ} maxlength={PLACE_MAX} autocomplete="address-level2" placeholder="A town or place" /></span><button class="btn big" type="submit" aria-disabled={finding}>{finding ? 'Finding…' : 'Find'}</button></span>
      </form>
      {#if places?.length}
        <ul class="rows" id="where-town-list">
          {#each places as p (p.name + p.lat + p.lon)}<li><button type="button" class="row" onclick={() => setSite({ lat: p.lat, lon: p.lon, name: shortPlace(p) }, shortPlace(p))}><b>{shortPlace(p)}</b><span>{p.name} · {p.lat}, {p.lon}</span><span class="chev" aria-hidden="true">›</span></button></li>{/each}
        </ul>
        <p class="hint">{credit}.</p>
      {/if}
      <p class="hint">For this comparison, only the one-degree square around it is asked of this site. {LOCATION_WHY}</p>
      {#if st.box && ready}
        <form class="town" id="where-cold" onsubmit={saveCold}>
          <label class="cap" for="where-temp">Your coldest night outdoors, if you have measured it</label>
          <span class="trow"><span class="field"><input id="where-temp" type="text" inputmode="decimal" autocomplete="off" bind:value={f.temp} /></span><span>{tu}</span><button class="btn big" type="submit" disabled={cold.v == null} aria-disabled={busy}>{busy ? 'Saving…' : 'Save and compare'}</button></span>
        </form>
        {#if cold.bad}<p class="bad" role="status" id="where-bad">{cold.bad}</p>{/if}
        <p class="hint">Your location gives averages. This is the lowest your own thermometer has read outside. It is saved as a space named &ldquo;{name}&rdquo; and set beside the average coldest night where the plant grows wild. The frost watch uses it too.</p>
      {/if}
    {:else}
      <form id="where-form" onsubmit={(e) => { e.preventDefault(); void save(); }}>
        <p class="lead">One or two figures. Then this plant&rsquo;s habitat is shown beside them.</p>
        {#if kind === 'greenhouse'}
          <fieldset class="seg"><legend class="cap">Which</legend>
            <label><input type="radio" name="where-glass" value="greenhouse" bind:group={f.glass} /> Greenhouse</label>
            <label><input type="radio" name="where-glass" value="coldframe" bind:group={f.glass} /> Cold frame</label>
          </fieldset>
          <label class="field" class:empty={!f.temp.trim()}><span>Lowest temperature inside</span><span class="in"><input id="where-temp" type="text" inputmode="decimal" autocomplete="off" bind:value={f.temp} /> {tu}</span></label>
          <fieldset class="seg"><legend class="cap">That is</legend>
            <label><input type="radio" name="where-held" value="unheated" bind:group={f.held} /> Its coldest, unheated</label>
            <label><input type="radio" name="where-held" value="heater" bind:group={f.held} /> Held there by a heater</label>
          </fieldset>
          <p class="hint">{EMPTY}</p>
          <p class="hint" id="where-frost">An unheated one&rsquo;s lowest temperature is also used by the frost watch: a night forecast colder than it starts a &ldquo;Forecast colder than&nbsp;…&rdquo; bar under the top bar.</p>
        {:else if kind === 'windowsill'}
          <label class="field" class:empty={!f.temp.trim()}><span>{f.room ? 'Your room at night' : 'Coldest it gets at the plant'}</span><span class="in"><input id="where-temp" type="text" inputmode="decimal" autocomplete="off" bind:value={f.temp} /> {tu}</span></label>
          <p class="hint">{f.room ? 'How warm the room is at night, not the plant’s own spot.' : 'The lowest a thermometer by the pot has read.'}</p>
          <label class="tick"><input id="where-room" type="checkbox" bind:checked={f.room} /> <span>No thermometer there. Use the room at night instead, and label it so.</span></label>
          <div class="pair">
            <label class="field empty"><span>Light at the plant, if you have measured it</span><span class="in"><input id="where-ppfd" type="text" inputmode="decimal" autocomplete="off" bind:value={f.ppfd} /></span></label>
            <label class="field empty"><span>Its unit</span><span class="in"><select id="where-unit" bind:value={f.unit}><option value="lux">lux</option><option value="umol">µmol/m²/s</option></select></span></label>
            <label class="field empty"><span>Hours of light a day</span><span class="in"><input id="where-hours" type="text" inputmode="decimal" autocomplete="off" bind:value={f.hours} /> h</span></label>
          </div>
          <p class="hint">A phone light meter reads lux. Or enter µmol/m²/s. One reading is a moment and the habitat&rsquo;s figure is a whole day, so the two are compared only with the hours, the reading taken as held for them.{#if f.unit === 'lux' && !f.ppfd.trim()}{' '}Lux is converted by one factor, for sunlight.{/if}</p>
          {#if f.unit === 'lux' && f.ppfd.trim()}<p class="hint" id="where-lux">Lux is converted by one factor, for sunlight. Saved as µmol/m²/s: lux × 0.0185, Apogee Instruments&rsquo; factor for sunlight, daylight through glass taken as sunlight.</p>{/if}
          <p class="hint">{EMPTY}</p>
        {:else}
          <label class="field" class:empty={!f.hours.trim()}><span>Hours the lamp is on</span><span class="in"><input id="where-hours" type="text" inputmode="decimal" autocomplete="off" bind:value={f.hours} /> h</span></label>
          <label class="field empty"><span>Light at the plant, if you have measured it</span><span class="in"><input id="where-ppfd" type="text" inputmode="decimal" autocomplete="off" bind:value={f.ppfd} /> µmol/m²/s</span></label>
          <p class="hint">With the hours alone you get the habitat&rsquo;s day length and the lamp table. A reading adds your own lamp&rsquo;s line, in µmol/m²/s only: the site&rsquo;s factor from lux is for sunlight, not for a lamp.</p>
          <p class="hint">{EMPTY}</p>
        {/if}
        {#if space?.bad}<p class="bad" role="status" id="where-bad">{space.bad}</p>{/if}
        <p class="prow"><button type="submit" class="btn primary big" id="where-save" disabled={!space?.ready} aria-disabled={busy}>{busy ? 'Saving…' : 'Save and compare'}</button></p>
      </form>
    {/if}
    {#if msg}<p class="bad" role="status" id="where-msg">{msg}</p>{/if}
  {/if}
  {#snippet foot()}
    {#if kind && kind !== 'outdoors'}<p id="where-foot">Saved as a space named &ldquo;{name}&rdquo;, on this device{synced ? ' and, through sync, on your others' : ''}. Rename it under My plants › Spaces.</p>
    {:else if kind === 'outdoors'}<p id="where-foot">Kept on this device, with no account.{#if st.box}{' '}A space goes to your other devices only if you turn on sync.{/if}</p>
    {:else}<p id="where-foot">Kept on this device, with no account. A space goes to your other devices only if you turn on sync.</p>{/if}
  {/snippet}
</Sheet>

<style>
  .lead { margin: 0 0 12px; color: var(--ink2); }
  .cap { margin: 14px 0 6px; font-size: 0.6875rem; font-weight: 600; letter-spacing: 0.11em; text-transform: uppercase; color: var(--ink2); }
  .rows { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
  .row { position: relative; display: flex; flex-direction: column; align-items: flex-start; gap: 2px; padding-right: 40px !important; width: 100%; min-height: 56px; padding: 10px 14px; text-align: left; font: inherit; color: var(--ink); background: var(--card); border: 1px solid var(--rule); border-radius: 14px; cursor: pointer; }
  .row:hover { border-color: var(--ink2); }
  .row b { font-weight: 600; }
  .row .chev { position: absolute; right: 16px; top: 50%; transform: translateY(-50%); font-size: 1.3rem; color: var(--ink2); }
  .row span { font-size: 0.875rem; color: var(--ink2); }
  .crumb { margin: 0 0 8px; }
  .crumb .linkish { min-height: 44px; color: var(--accent); font-size: 0.875rem; }
  .prow { margin: 14px 0 0; }
  .big { min-height: 48px; padding: 0 20px; }
  .field { display: flex; flex-direction: column; gap: 4px; margin: 10px 0 0; color: var(--ink2); font-size: 0.9375rem; }
  .field .in { display: flex; align-items: center; gap: 8px; color: var(--ink); }
  .field input { width: 8em; max-width: 100%; min-height: 48px; box-sizing: border-box; padding: 0 12px; font: inherit; color: var(--ink); background: var(--card); border: 1.5px solid var(--ink); border-radius: 10px; }
  .field.empty input:not(:focus) { border-color: var(--rule); }
  .pair { display: flex; flex-wrap: wrap; gap: 0 16px; }
  .seg { border: 0; margin: 10px 0 0; padding: 0; display: flex; flex-wrap: wrap; gap: 4px 16px; }
  .seg legend { padding: 0; margin: 0 0 4px; }
  .seg label { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; }
  .tick { display: flex; align-items: center; gap: 12px; min-height: 44px; margin: 6px 0 0; }
  .tick input { flex: none; width: 20px; height: 20px; margin: 0; accent-color: var(--accent); }
  .field select { min-height: 48px; padding: 0 10px; font: inherit; color: var(--ink); background: var(--card); border: 1.5px solid var(--rule); border-radius: 10px; }
  .seg input { width: 20px; height: 20px; margin: 0; accent-color: var(--accent); }
  .town { margin: 0; }
  .trow { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
  .trow .field { margin: 0; flex: 1 1 12rem; }
  .trow .field input { width: 100%; }
  .hint { margin: 6px 0 0; font-size: 0.875rem; color: var(--ink2); }
  .bad { margin: 10px 0 0; color: var(--ink); }
</style>
