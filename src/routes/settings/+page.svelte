<script lang="ts">
  /**
   * Settings: everything that is about you rather than about a plant. Units
   * and appearance are this device's; your location is this device's too (the
   * frost watch and the hemisphere of the months read it); numbering is a
   * synced setting of the vault, since two devices must mint the same numbers.
   * Nothing here is sent anywhere, but for the site's coordinates, rounded, when its forecast is asked for.
   */
  import { onMount } from 'svelte';
  import { OWN_MAX, OWN_NAME_MAX, freeSlot, ownNameProblem } from '$core/own-fields';
  import { headerTaken } from '$lib/import/csv';
  import { prefs } from '$lib/ui/prefs.svelte';
  import PageHead from '$lib/ui/PageHead.svelte';
  import { units } from '$lib/ui/units.svelte';
  import { site, SITE_NAME_MAX } from '$lib/ui/site.svelte';
  import { frost } from '$lib/ui/frost.svelte';
  import { theme } from '$lib/ui/theme.svelte';
  import { collection } from '$lib/db/open';
  import { sync } from '$lib/db/open';
  import { nextAccession, type NumberingScheme } from '$core/accession';
  import { temp, rain } from '$core/units';
  import ToggleGroup from '$lib/ui/ToggleGroup.svelte';
  import { lock, LOCK_AFTER, passError } from '$lib/ui/lock.svelte';
  import { getMeta } from '$lib/db/vault';
  import { example } from '$lib/ui/grow/example.svelte';
  import { PAGE_IN_DEMO } from '$lib/db/demo';
  import TownSearch from '$lib/ui/TownSearch.svelte';
  import DeskLine from '$lib/growers/DeskLine.svelte';
  import InstallButton from '$lib/ui/InstallButton.svelte';
  import StorageFacts from '$lib/ui/StorageFacts.svelte';
  import { LOCATION_WHY, placeWords } from '$lib/weather/place';

  onMount(async () => {
    site.load();
    theme.load();
    prefs.load();
    await collection.load();
    // The stored scheme fills only the fields the grower has not touched yet: a choice made while the collection opened
    // was reset under the grower, and the Prefix box removed mid-typing (round sixty; the harness review, 12).
    const s = collection.scheme;
    if (!touched.mode) mode = s.mode;
    if (!touched.prefix) prefix = s.prefix ?? '';
    if (!touched.width) width = String(s.width);
  });
  /** Which numbering fields the grower has changed by hand since the page opened. */
  const touched = { mode: false, prefix: false, width: false };

  /* ---- your location ---- */
  let lat = $state(''), lon = $state(''), siteName = $state('');
  /** What a press answered, and which control was pressed, so the answer stands beside it (round 396). */
  type SiteFrom = 'town' | 'coords' | 'row';
  let siteMsg = $state(''), siteFrom = $state<SiteFrom>('coords');
  const hemisphere = $derived(site.current && site.current.lat < 0 ? 'southern' : 'northern');
  let locating = $state(false);
  $effect(() => {
    if (site.loaded && site.current && lat === '' && lon === '') {
      lat = String(site.current.lat);
      lon = String(site.current.lon);
      siteName = site.current.name ?? '';
    }
  });
  const benches = $derived(collection.ready ? collection.locations.filter((l) => l.lat != null && l.lon != null) : []);
  function saveSite(from: SiteFrom, place?: string) {
    siteFrom = from;
    const la = Number(lat), lo = Number(lon);
    if (!lat.trim() || !lon.trim() || Number.isNaN(la) || Number.isNaN(lo) || Math.abs(la) > 90 || Math.abs(lo) > 180) {
      siteMsg = 'Latitude is −90 to 90 and longitude −180 to 180; check the figures.';
      return;
    }
    site.set({ lat: +la.toFixed(4), lon: +lo.toFixed(4), name: siteName.trim() || undefined, ...(place ? { place } : {}) });
    siteName = site.current?.name ?? ''; // the name as kept, bounded (round eighty-five; A19)
    // The watch reads the new site now: the old site's nights are not this site's, and are not shown meanwhile (round fifty-eight).
    void frost.check(true);
    siteMsg = 'Saved on this device.';
  }
  function clearSite() {
    siteFrom = 'row';
    site.set(null);
    void frost.check(true);
    lat = lon = siteName = '';
    siteMsg = 'Cleared.';
  }
  function useBench(id: string) {
    const b = benches.find((x) => x.id === id);
    if (!b || b.lat == null || b.lon == null) return;
    lat = String(b.lat);
    lon = String(b.lon);
    siteName = b.name;
    saveSite('row');
  }
  function locate() {
    siteFrom = 'row';
    if (!navigator.geolocation) {
      siteMsg = 'This browser has no location service; type a town or coordinates instead.';
      return;
    }
    locating = true;
    navigator.geolocation.getCurrentPosition(
      (p) => {
        lat = p.coords.latitude.toFixed(3);
        lon = p.coords.longitude.toFixed(3);
        locating = false;
        if (site.current?.place) siteName = ''; // the town chosen before is not where this is
        saveSite('row');
      },
      (e) => {
        locating = false;
        siteMsg = e.message;
      },
      { timeout: 10000 }
    );
  }

  /* ---- the app lock (round eighty-seven, t3; plan F12) ---- */
  /** When this device last wrote a backup file: the lock is set only with a way back (sync on, or a backup within a day). */
  let lastBackup = $state<string | null>(null);
  let backupRead = $state(false);
  onMount(() => { void getMeta<string>('lastBackup').then((v) => (lastBackup = v ?? null), () => (lastBackup = null)).finally(() => (backupRead = true)); });
  const backedUpToday = $derived(!!lastBackup && Date.now() - Date.parse(lastBackup) < 86_400_000);
  const wayBack = $derived(sync.configured || backedUpToday);
  // Round 280 (the layout-shift audit, 1): whether there is a way back is known only once the last backup is read and
  // sync's key has been read (example.settled). Until then the line says it is reading, in a slot that holds the room of
  // its longest words, and the buttons wait: the line used to vanish under the passcode fields, and a press before the
  // read was refused.
  const wayKnown = $derived(backupRead && example.settled);
  const WAY_READING = 'Reading whether this device has a way back if the passcode is forgotten…';
  const WAY_HOLD = 'First turn on sync or make a backup: one of the two is the way back if the passcode is forgotten.';
  let lockPass = $state(''), lockPass2 = $state(''), lockOld = $state('');
  let lockAfter = $state(5);
  let lockMsg = $state('');
  let lockBusy = $state(false);
  let lockChanging = $state(false);
  const afterWords = (n: number) => (n === 0 ? 'At once' : `After ${n} minute${n === 1 ? '' : 's'}`);
  async function setLock() {
    if (lockBusy) return;
    lockMsg = '';
    if (lock.enabled && !(await lock.check(lockOld))) { lockMsg = 'The current passcode is not right.'; return; }
    const e = passError(lockPass);
    if (e) { lockMsg = e; return; }
    if (lockPass !== lockPass2) { lockMsg = 'The two passcodes are not the same.'; return; }
    if (!wayKnown) { lockMsg = 'Still reading whether this device has a way back: try again in a moment.'; return; }
    if (!wayBack) { lockMsg = 'Turn on sync, or make a backup, first: the sync key or a backup file opens the app if the passcode is forgotten.'; return; }
    lockBusy = true;
    try {
      await lock.set(lockPass, lockAfter);
      lockMsg = `Set on this device. It asks when the app opens in a new tab, and ${lockAfter === 0 ? 'whenever the app goes out of sight' : `after ${lockAfter} minute${lockAfter === 1 ? '' : 's'} out of sight`}.`;
      lockPass = lockPass2 = lockOld = '';
      lockChanging = false;
    } catch (err) {
      lockMsg = err instanceof Error ? err.message : String(err);
    } finally {
      lockBusy = false;
    }
  }
  async function removeLock() {
    lockMsg = '';
    if (!(await lock.check(lockOld))) { lockMsg = 'The current passcode is not right.'; return; }
    // Encrypted under the passcode: decrypted back to plain first, or no passcode would be left to open it (round ninety-nine).
    if (lock.sealed) {
      try { await lock.decrypt((p) => (lockMsg = `Decrypting: ${p.what} ${p.done} of ${p.of}…`)); } catch (err) { lockMsg = err instanceof Error ? err.message : String(err); return; }
    }
    lock.remove();
    lockOld = '';
    lockMsg = 'The lock is off on this device.';
  }

  /* ---- the collection encrypted on this device (round ninety-nine; docs/REVIEW-ROUND-99.md) ---- */
  let sealPass = $state('');
  let sealMsg = $state('');
  let sealBusy = $state(false);
  let sealSure = $state(false);
  async function encryptHere() {
    if (sealBusy) return;
    sealMsg = '';
    if (!wayKnown) { sealMsg = 'Still reading whether this device has a way back: try again in a moment.'; return; }
    if (!wayBack) { sealMsg = 'Turn on sync, or make a backup, first: with the passcode forgotten, the sync key opens it, and a backup file is the only other way back.'; return; }
    if (!sealSure) { sealMsg = 'Tick the box first.'; return; }
    sealBusy = true;
    try {
      await lock.encrypt(sealPass, (p) => (sealMsg = `Encrypting: ${p.what} ${p.done} of ${p.of}…`));
      sealPass = '';
      sealSure = false;
      sealMsg = 'The collection on this device is encrypted. Its key is in this tab while it is unlocked.';
    } catch (err) {
      sealMsg = err instanceof Error ? err.message : String(err);
    } finally {
      sealBusy = false;
    }
  }
  async function decryptHere() {
    if (sealBusy) return;
    sealMsg = '';
    if (!(await lock.check(sealPass))) { sealMsg = 'That is not the passcode.'; return; }
    sealBusy = true;
    try {
      await lock.decrypt((p) => (sealMsg = `Decrypting: ${p.what} ${p.done} of ${p.of}…`));
      sealPass = '';
      sealMsg = 'The collection on this device is no longer encrypted; the lock stays on.';
    } catch (err) {
      sealMsg = err instanceof Error ? err.message : String(err);
    } finally {
      sealBusy = false;
    }
  }
  $effect(() => { if (lock.enabled) lockAfter = lock.after; });

  /* ---- numbering ---- */
  let mode = $state<'year' | 'prefix'>('year');
  let prefix = $state('');
  let width = $state('4');
  let numMsg = $state('');
  /** Letters and digits, upper case: the same rule for the preview and the save, so what is previewed is what is minted. */
  const cleanPrefix = (p: string) => p.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  /** Two to six digits, whole: 2.5 digits is not a width, and the input's own min/max are advice the keyboard ignores. */
  const parseWidth = (v: string): number | null => (/^\s*[2-6]\s*$/.test(v) ? Number(v) : null);
  const preview = $derived.by(() => {
    const w = parseWidth(width) ?? 4;
    const s: NumberingScheme = mode === 'year' ? { mode, width: w } : { mode, prefix: cleanPrefix(prefix) || 'ABC', width: w };
    return collection.ready ? collection.nextAccessionNumber(s) : '';
  });
  async function saveScheme() {
    const w = parseWidth(width);
    if (w == null) {
      numMsg = 'Digits is a whole number from 2 to 6.';
      return;
    }
    const s: NumberingScheme = mode === 'year' ? { mode, width: w } : { mode, prefix: cleanPrefix(prefix), width: w };
    if (s.mode === 'prefix' && !s.prefix) {
      numMsg = 'A prefix needs at least one letter or digit.';
      return;
    }
    await collection.setScheme(s);
    numMsg = `Saved${sync.configured ? ' and synced' : ''}. Numbers already given are kept; the next plant is ${collection.nextAccessionNumber(s)}.`;
  }

  // Round 207 (85.2): the grower's own fields.
  let ownNew = $state('');
  let ownName = $state('');
  let ownEdit = $state<number | null>(null);
  let ownMsg = $state('');
  async function addOwn() {
    const why = ownNameProblem(ownNew, collection.ownFields, headerTaken);
    if (why) { ownMsg = why; return; }
    const slot = collection.ownSlotFor(ownNew);
    if (slot == null) { ownMsg = 'The free fields still hold the values of removed ones: name one of them again to bring its values back.'; return; }
    await collection.nameOwnField(slot, ownNew);
    ownMsg = `"${ownNew.trim()}" added: fill it in on a plant's Edit.`;
    ownNew = '';
  }
  async function saveOwn(slot: number) {
    const why = ownNameProblem(ownName, collection.ownFields, headerTaken, slot);
    if (why) { ownMsg = why; return; }
    await collection.nameOwnField(slot, ownName);
    ownEdit = null;
    ownMsg = 'Renamed; the plants keep their values.';
  }
  async function removeOwn(slot: number, name: string) {
    await collection.removeOwnField(slot);
    ownMsg = `"${name}" removed; the plants keep its values, unshown, and a field named "${name}" again brings them back.`;
  }
</script>

<svelte:head><title>Settings · Cultifolio</title></svelte:head>

<PageHead title="Settings" places={false} sub="Units, appearance and your location stay on this device; numbering is part of your collection and syncs with it." />

<!-- One heading per subject, one option per line with its hint under it; the Today option has its own heading, not the
     photographs' (round fifty-eight; the grower review). -->
<h2 class="sec" id="units">Units</h2>
<div class="cult">
  <div class="body">
    <div class="opt">
      <p class="optlab" id="units-temp">Temperature and rain</p>
      <!-- The one toggle group, named by the line above it (round fifty-eight; the accessibility review). -->
      <ToggleGroup labelledby="units-temp" options={[{ value: 'metric', label: '°C and mm' }, { value: 'us', label: '°F and inches' }]} value={units.current} onchange={(v) => units.set(v)} />
      <p class="hint">A cold floor reads {temp(6.5, units.current, 1)}, a year's rain {rain(72, units.current)}; the sources stay in what they measured. The °C / °F button on a species page switches this too.</p><!-- the switch is its own button now (round fifty-eight; the accessibility review) -->
    </div>
    <!-- Lengths on their own switch, following the temperature until the grower chooses (round fifty-eight; the grower review). -->
    <div class="opt">
      <p class="optlab" id="units-len">Lengths (measurements, pot sizes)</p>
      <!-- Following is a third value of the choice, not a state beside it (round fifty-eight; the accessibility review). -->
      <!-- Three equal parts that may take two lines each: "Follow temperature" was cut at 320 px (round fifty-nine). -->
      <ToggleGroup class="lenseg" labelledby="units-len" options={[{ value: 'mm', label: 'Millimetres' }, { value: 'in', label: 'Inches' }, { value: 'follow', label: 'Follow °C\u00a0/\u00a0°F' }]} value={prefs.current.lengthUnits ?? 'follow'} onchange={(v) => prefs.set({ lengthUnits: v === 'follow' ? null : v })} />
      <p class="hint">{prefs.lengthUnitsFollow ? `Following the temperature: lengths are in ${prefs.lengthUnits === 'in' ? 'inches' : 'millimetres'} now, inches with °F and millimetres with °C.` : `Lengths are in ${prefs.lengthUnits === 'in' ? 'inches' : 'millimetres'} whatever the temperature units.`}</p>
    </div>
  </div>
</div>

{#snippet siteSaid(at: SiteFrom)}{#if siteMsg && siteFrom === at}<p class="small" id="site-said" role={at === 'town' ? undefined : 'status'} style="margin: 8px 0 0">{siteMsg}</p>{/if}{/snippet}
<!-- Reachable at /settings#site from the first-visit setup; h2.sec carries the scroll margin for the sticky top bar (round fifty-eight; the grower review). -->
<h2 class="sec" id="site">Your location</h2>
<div class="cult">
  <div class="body">
    <p class="small" style="margin: 0 0 10px">Where you grow: the frost watch reads its forecast here, the months in the notes follow its hemisphere, and the Outdoors comparison on every species page sets its year beside the habitat&rsquo;s.{#if !site.current && benches.length}{' '}Until it is set, the hemisphere below, or else the first space with coordinates, decides the months; the frost watch here and on the front page needs the location itself, and a space with coordinates is watched on its own page regardless.{/if}</p>
    <!-- Round 396 (the outside review's B 10 and C 25): the town first and the coordinates folded; what was saved is said
         beside the button pressed, with the region, the country and the hemisphere. -->
    <TownSearch id="site-town" onpick={(p) => { lat = String(p.lat); lon = String(p.lon); siteName = p.short; saveSite('town', placeWords(p)); }}>
      {#snippet said()}{@render siteSaid('town')}{/snippet}
    </TownSearch>
    <div class="row sitebtns">
      <button class="btn" type="button" onclick={locate} disabled={locating}>{locating ? 'Locating…' : 'Use my location'}</button>
      {#if benches.length}
        <label class="inline"><span>or a space:</span><select onchange={(e) => useBench((e.currentTarget as HTMLSelectElement).value)}><option value="">choose</option>{#each benches as b (b.id)}<option value={b.id}>{b.name}</option>{/each}</select></label>
      {/if}
      {#if site.current}<button class="linkish" type="button" onclick={clearSite}>Clear</button>{/if}
    </div>
    {@render siteSaid('row')}
    {#if site.current}<p id="site-set" style="margin: 8px 0 0">Set: <b>{site.current.place ?? site.current.name ?? 'your location'}</b> ({hemisphere} hemisphere) <span class="small muted">{site.current.lat}, {site.current.lon}</span> · <a href="/today#frost">frost watch</a>.</p>{/if}
    <p class="small muted" id="site-why" style="margin: 8px 0 0">{LOCATION_WHY}</p>
    <!-- Placeholders that read as examples, muted, not as figures already set (round fifty-eight; the grower review). -->
    <details class="coords" id="site-coords">
      <summary class="hit">Coordinates and a name instead</summary>
      <div class="fields">
        <label><span>Name</span><input type="text" bind:value={siteName} placeholder="e.g. home, the greenhouse" maxlength={SITE_NAME_MAX} /></label>
        <label><span>Latitude (decimal degrees)</span><input id="site-lat" type="text" inputmode="decimal" bind:value={lat} placeholder="e.g. 51.5" /></label>
        <label><span>Longitude (decimal degrees)</span><input id="site-lon" type="text" inputmode="decimal" bind:value={lon} placeholder="e.g. -0.12" /></label>
      </div>
      <p class="hint">The name is only a label. North and east are positive, south and west negative.</p>
      <div class="row"><button class="btn pri" type="button" onclick={() => saveSite('coords')}>Save location</button></div>
      {@render siteSaid('coords')}
    </details>
    {#if site.current}
      <p class="small" id="pref-hemi" style="margin: 14px 0 0">Your months follow the <b>{hemisphere} hemisphere</b>, read from this location. To change it, choose another town or <button class="linkish" type="button" onclick={clearSite}>clear the location</button> and say which.</p>
    {:else}
    <!-- Round 225 (the review hand-off's 84.13): the hemisphere alone, for a grower who gives no location. Kept on this device. -->
    <fieldset class="opt hemi" id="pref-hemi">
      <legend class="small">Your hemisphere, with no location</legend>
      <label class="check"><input type="radio" name="hemi" checked={site.hemi === null} onchange={() => site.setHemi(null)} /><span>Not said</span></label>
      <label class="check"><input type="radio" name="hemi" checked={site.hemi === 'n'} onchange={() => site.setHemi('n')} /><span>I grow in the north</span></label>
      <label class="check"><input type="radio" name="hemi" checked={site.hemi === 's'} onchange={() => site.setHemi('s')} /><span>I grow in the south</span></label>
      <p class="hint">The months on species pages and your plants' pages follow it. While it is not said, the hemisphere of your first space with coordinates is read; with no such space, months stay the habitat's own and the page names its hemisphere. A location, once set, is read instead. Kept on this device.</p>
    </fieldset>
    {/if}
  </div>
</div>

<h2 class="sec" id="appearance">Appearance</h2>
<div class="cult">
  <div class="body">
    <!-- round fifty-eight; the accessibility review: the one toggle group -->
    <ToggleGroup label="Appearance" options={[{ value: 'system', label: 'Follow the system' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]} value={theme.current} onchange={(t) => theme.set(t)} />
  </div>
</div>

<h2 class="sec" id="today">Today</h2>
<div class="cult">
  <div class="body">
    <div class="opt">
      <label class="check"><input id="pref-keeping" type="checkbox" aria-describedby="pref-keeping-hint" checked={!prefs.current.hideKeeping} onchange={(e) => prefs.set({ hideKeeping: !e.currentTarget.checked })} /><span>Show where the collection stands</span></label>
      <p class="hint indent" id="pref-keeping-hint">A line on Today with the last backup, the last sync, and records waiting.</p>
    </div>
  </div>
</div>

<!-- Round 394: the everyday name leads since round 378; a grower who reads by the botanical name says so here. -->
<h2 class="sec" id="names">Plant names</h2>
<div class="cult">
  <div class="body">
    <div class="opt">
      <label class="check"><input id="pref-botanical" type="checkbox" aria-describedby="pref-botanical-hint" checked={prefs.botanicalFirst} onchange={(e) => prefs.set({ botanicalFirst: e.currentTarget.checked })} /><span>Botanical names first</span></label>
      <p class="hint indent" id="pref-botanical-hint">On My plants and Today, each plant leads with its botanical name in place of the everyday one. A name you gave a plant yourself still leads. Kept on this device.</p>
    </div>
  </div>
</div>

<!-- Round 219 (the review hand-off's 84.25): a single-key shortcut a reader can turn off (WCAG 2.1.4). -->
<h2 class="sec" id="keys">Keyboard</h2>
<div class="cult">
  <div class="body">
    <div class="opt">
      <label class="check"><input id="pref-slash" type="checkbox" aria-describedby="pref-slash-hint" checked={prefs.slashSearch} onchange={(e) => prefs.set({ noSlash: !e.currentTarget.checked })} /><span>Press / to search</span></label>
      <p class="hint indent" id="pref-slash-hint">The / key, pressed outside a field, puts the cursor in the search box. Turn it off if you use speech input or another tool that types it. Kept on this device.</p>
    </div>
  </div>
</div>

<h2 class="sec" id="privacy">Photographs</h2>
<div class="cult">
  <div class="body">
    <div class="opt">
      <label class="check"><input id="pref-refphotos" type="checkbox" aria-describedby="pref-refphotos-hint" checked={prefs.current.referencePhotos} onchange={(e) => prefs.set({ referencePhotos: e.currentTarget.checked })} /><span>Show the reference photograph on my own pages</span></label>
      <p class="hint indent" id="pref-refphotos-hint">The species' photograph on my plants, my batches and my tiles when a plant has no photograph of its own. Off, your own pages ask no outside host for anything. On, the photograph comes from this site's own copies (img.cultifolio.com), so this site sees your internet address ask for that species' picture; no outside host is asked. Beside that, Cultifolio's server is asked only for the hash groups your species fall in, as your plant pages already ask, never a species' name. Species pages you open are unaffected either way.</p>
    </div>
  </div>
</div>

<h2 class="sec" id="numbering">Numbering</h2>
<div class="cult">
  <div class="body">
    <p class="small" style="margin: 0 0 10px">How new plants are numbered; a number is never reused, and numbers already given are kept. With the year scheme a plant's year is the year acquired, or the year added where that is not known (a plant acquired on 31 December 2026 and filed on 2 January is a 2026 plant), and a batch's is the year it was started.</p>
    <!-- Year needs nothing typed, so the tap is the save; Prefix waits for its letters and Save (round forty-nine, 3). The one toggle group (round fifty-eight; the accessibility review). -->
    <!-- Waits for the collection, whose scheme it shows: a choice made before it opened was overwritten by it (round sixty; the harness review, 12). -->
    <ToggleGroup label="Numbering scheme" disabled={!collection.ready} options={[{ value: 'year', label: 'Year: 2026-0001' }, { value: 'prefix', label: 'Prefix: ABC-0001' }]} bind:value={mode} onchange={(v) => { touched.mode = true; if (v === 'year' && collection.ready) void saveScheme(); }} />
    <div class="fields" style="margin-top: 10px">
      {#if mode === 'prefix'}<label><span>Prefix</span><input type="text" bind:value={prefix} oninput={() => (touched.prefix = true)} disabled={!collection.ready} placeholder="your initials or the collection's" maxlength="8" /></label>{/if}
      <label><span>Digits</span><input type="number" min="2" max="6" step="1" inputmode="numeric" bind:value={width} oninput={() => (touched.width = true)} disabled={!collection.ready} /></label>
    </div>
    <div class="row">
      <button class="btn pri" type="button" onclick={saveScheme} disabled={!collection.ready}>Save numbering</button>
      {#if preview}<span class="small muted">next plant: <span class="accno">{preview}</span></span>{/if}
    </div>
    {#if numMsg}<p class="small muted" role="status" style="margin: 8px 0 0">{numMsg}</p>{/if}
  </div>
</div>

<!-- Round 207 (85.2): up to five fields of the grower's own, named here, synced and in the backup with the plants. -->
<h2 class="sec" id="own-fields">Your own fields</h2>
<div class="cult">
  <div class="body">
    <p class="small" style="margin: 0 0 10px">Up to {OWN_MAX} fields of your own, such as a bench code or a grade: each is shown on the plant and on its Edit, searched and sorted on My plants, and a column of its own in plants.csv, which the import reads back by its name. Renamed, a field keeps its values; removed, the plants keep them, unshown, and naming the field again brings them back.</p>
    <!-- Drawn from the first paint, its list empty and its field and button disabled until the collection opens: drawn only
         once it opened, the block pushed everything under it down 109 px, and a press on "Set the passcode" that began before
         and ended after it landed on the form, not the button, in Safari's engine (round 220; merge8's gate). -->
    <ul class="ownlist" id="own-list">
      {#each collection.ready ? collection.ownFields : [] as o (o.key)}
        <li>
          {#if ownEdit === o.slot}
            <input type="text" aria-label="New name for {o.name}" maxlength={OWN_NAME_MAX} bind:value={ownName} />
            <button class="btn" type="button" onclick={() => saveOwn(o.slot)}>Save</button>
            <button class="btn" type="button" onclick={() => { ownEdit = null; ownMsg = ''; }}>Cancel</button>
          {:else}
            <b>{o.name}</b>
            <button class="linkish" type="button" onclick={() => { ownEdit = o.slot; ownName = o.name; ownMsg = ''; }}>Rename</button>
            <button class="linkish" type="button" onclick={() => removeOwn(o.slot, o.name)}>Remove</button>
          {/if}
        </li>
      {/each}
    </ul>
    {#if !collection.ready || freeSlot(collection.ownFields) != null}
      <div class="row">
        <label class="inline"><span>New field</span><input id="own-new" type="text" maxlength={OWN_NAME_MAX} bind:value={ownNew} placeholder="e.g. Bench code" disabled={!collection.ready} /></label>
        <button class="btn pri" type="button" id="own-add" onclick={addOwn} disabled={!collection.ready}>Add field</button>
      </div>
    {:else}<p class="small muted">All {OWN_MAX} are named; remove one to add another.</p>{/if}
    {#if ownMsg}<p class="small" role="status" id="own-msg" style="margin: 8px 0 0">{ownMsg}</p>{/if}
  </div>
</div>

<h2 class="sec" id="labels">Labels</h2>
<div class="cult"><div class="body"><p class="small" style="margin: 0">The label stock and what goes on a label are chosen on the <a href="/labels">labels page</a> and remembered on this device.</p></div></div>

<h2 class="sec" id="lock">App lock</h2>
<div class="cult">
  <div class="body">
    {#if PAGE_IN_DEMO}
      <p class="small" style="margin: 0">The example collection has no lock; a passcode is set on your own collection.</p>
    {:else}
      <p class="small" style="margin: 0 0 10px" id="lock-what">A passcode this device asks for before it shows the app, for a device others use too. On its own it is a screen over the app: your collection is kept in this browser as it is, not encrypted (sync encrypts it for the server), unless you encrypt it under the passcode below. So on its own it keeps out a casual look, not someone who can read the browser's storage. The passcode stays on this device and is never synced. If it is forgotten, the sync key or a backup file of this collection opens the app and takes it off. <a href="/about/how#lock">What it protects</a>.</p>
      {#if lock.enabled && !lockChanging}
        <p class="small" style="margin: 0 0 8px" id="lock-on"><b>A passcode is set on this device.</b></p>
        <label class="inline"><span>Asks again</span><select id="lock-after" value={lock.after} onchange={(e) => lock.setAfter(Number(e.currentTarget.value))}>{#each LOCK_AFTER as n (n)}<option value={n}>{afterWords(n)}{n ? ' out of sight' : ' the app goes out of sight'}</option>{/each}</select></label>
        <div class="row">
          <button class="btn" type="button" id="lock-now" onclick={() => lock.lockNow()}>Lock now</button>
          <button class="btn" type="button" id="lock-change" onclick={() => { lockChanging = true; lockMsg = ''; }}>Change the passcode</button>
        </div>
        <div class="fields" style="margin-top: 12px"><label><span>Current passcode, to take the lock off</span><input id="lock-old-off" type="password" autocomplete="current-password" bind:value={lockOld} /></label></div>
        <div class="row"><button class="btn" type="button" id="lock-off" onclick={removeLock}>Take the lock off{lock.sealed ? ' and decrypt' : ''}</button></div>
        <h3 class="sub" id="sealed">Encrypt the collection on this device</h3>
        {#if lock.sealed}
          <p class="small" style="margin: 0 0 8px" id="seal-on"><b>The collection on this device is encrypted under the passcode.</b> Its records, photographs and papers are kept in this browser only as ciphertext, and the key to them is in a tab's memory only while it is unlocked. A backup file is not encrypted. <a href="/about/how#sealed">What it protects</a>.</p>
          <div class="fields"><label><span>Passcode, to decrypt it</span><input id="seal-pass" type="password" autocomplete="current-password" bind:value={sealPass} /></label></div>
          <div class="row"><button class="btn" type="button" id="seal-off" aria-disabled={sealBusy} onclick={decryptHere}>Decrypt it</button></div>
        {:else}
          <p class="small" style="margin: 0 0 8px" id="seal-what">With this on, the collection's records, photographs, papers and the sync key are kept in this browser only as ciphertext under a key the passcode opens, so someone with a copy of the browser's storage and without the passcode cannot read them. It needs a passcode of 8 characters or more; a shorter one is found from what is stored in minutes. If the passcode is forgotten, a sync key this device synced with opens it; without one, only a backup file brings the collection back, and what was added since it was made is lost. A backup file is not encrypted. Records kept before it was turned on may stay in the browser's own files until the browser tidies them. <a href="/about/how#sealed">What it protects</a>.</p>
          <p class="small wayslot"><span class="hold" aria-hidden="true">{WAY_HOLD}</span>{#if !wayKnown}<span id="seal-wayreading">{WAY_READING}</span>{:else if !wayBack}<span id="seal-wayback">First turn on <a href="/sync">sync</a> or <a href="/backup">make a backup</a>.</span>{:else}<span id="seal-wayok">{sync.configured ? 'Sync is on: its key is the way back if the passcode is forgotten.' : 'A backup was made today: it is the way back if the passcode is forgotten.'}</span>{/if}</p>
          <div class="fields"><label><span>Passcode</span><input id="seal-pass" type="password" autocomplete="current-password" bind:value={sealPass} /></label></div>
          <label class="check" style="margin-top: 8px; font-weight: 400"><input type="checkbox" id="seal-sure" bind:checked={sealSure} /> <span>I know a forgotten passcode, with no sync key, leaves only a backup file to come back with</span></label>
          <div class="row"><button class="btn" type="button" id="seal-on-btn" aria-disabled={sealBusy || !wayKnown || !wayBack} onclick={encryptHere}>Encrypt it</button></div>
        {/if}
        <p class="small muted" role="status" id="seal-msg" style="margin: 8px 0 0">{sealMsg}</p>
      {:else}
        <p class="small wayslot"><span class="hold" aria-hidden="true">{WAY_HOLD}</span>{#if !wayKnown}<span id="lock-wayreading">{WAY_READING}</span>{:else if !wayBack}<span id="lock-wayback">First turn on <a href="/sync">sync</a> or <a href="/backup">make a backup</a>: one of the two is the way back if the passcode is forgotten.</span>{:else}<span id="lock-wayok">{sync.configured ? 'Sync is on: its key is the way back if the passcode is forgotten.' : 'A backup was made today: it is the way back if the passcode is forgotten.'}</span>{/if}</p>
        <form onsubmit={(e) => { e.preventDefault(); void setLock(); }}>
          <div class="fields">
            {#if lock.enabled}<label><span>Current passcode</span><input id="lock-old" type="password" autocomplete="current-password" bind:value={lockOld} /></label>{/if}
            <label><span>{lock.enabled ? 'New passcode' : 'Passcode'} ({lock.sealed ? 8 : 4} characters or more)</span><input id="lock-pass1" type="password" autocomplete="new-password" bind:value={lockPass} /></label>
            <label><span>The same again</span><input id="lock-pass2" type="password" autocomplete="new-password" bind:value={lockPass2} /></label>
          </div>
          <label class="inline" style="margin-top: 10px"><span>Asks again</span><select id="lock-after-new" bind:value={lockAfter}>{#each LOCK_AFTER as n (n)}<option value={n}>{afterWords(n)}{n ? ' out of sight' : ' the app goes out of sight'}</option>{/each}</select></label>
          <div class="row"><button class="btn pri" type="submit" id="lock-set" aria-disabled={lockBusy || !wayKnown || !wayBack}>{lock.enabled ? 'Change the passcode' : 'Set the passcode'}</button>{#if lockChanging}<button class="btn" type="button" onclick={() => { lockChanging = false; lockMsg = ''; }}>Cancel</button>{/if}</div>
        </form>
      {/if}
      <p class="small muted" role="status" id="lock-msg-set" style="margin: 8px 0 0">{lockMsg}</p>
    {/if}
  </div>
</div>

<h2 class="sec" id="data">Your data</h2>
<div class="cult">
  <div class="body">
    <p class="small" style="margin: 0 0 10px">Your collection stays in this browser unless you turn on sync{#if sync.configured}; it is on, so it is also in an encrypted vault only your key opens{/if}. The server keeps short-lived rate counters by internet address. With sync on it keeps your encrypted vault, whose sizes and timing it can see and whose contents it cannot (<a href="/about/formats#sync">what the server can see</a>). If you post a report, press Helpful, or send a flag or a problem, it keeps that too (<a href="/about/privacy">Privacy</a>). There are no accounts and no analytics.</p>
    <div class="row">
      <a class="btn" href="/backup">Back up or restore</a>
      <a class="btn" href="/sync">Sync between devices</a>
      <a class="btn" href="/about/formats">The file formats</a>
      <a class="btn" href="/about/privacy">What the site knows about you</a>
      <DeskLine link />
      {#if collection.grower?.key}<a class="btn" href="/growers/mine" id="settings-my-reports">My reports</a>{/if}
      <InstallButton cls="btn" />
    </div>
    <!-- Round 177 (70.11): where the collection is saved, what the site uses of the browser's allowance, and what the browser says of keeping it. -->
    <StorageFacts />
  </div>
</div>

<style>
  /* Round 280: the way-back line holds the room of its longest words in one grid cell, so its answer moves nothing. */
  .wayslot { display: grid; margin: 0 0 8px; }
  .wayslot > span { grid-area: 1 / 1; }
  .wayslot > .hold { visibility: hidden; }
  .cult .body { padding: 14px 17px 15px; font-family: var(--ui); }
  .fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 10px; }
  .fields label, .inline { display: flex; flex-direction: column; gap: 4px; font-size: var(--fs-sm); color: var(--ink2); }
  .inline { flex-direction: row; align-items: center; gap: 6px; }
  .ownlist { list-style: none; margin: 0 0 10px; padding: 0; display: grid; gap: 6px; }
  .ownlist li { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; min-height: var(--tap); }
  .sub { margin: 18px 0 8px; padding-top: 14px; border-top: 1px solid var(--rule); font-size: var(--fs-md); color: var(--ink); }
  .fields input, .inline select { font: inherit; font-size: var(--fs-md); padding: 8px 10px; min-height: 44px; box-sizing: border-box; border: 1px solid var(--field-edge); border-radius: var(--r); background: var(--card); color: var(--ink); }
  .row { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; margin-top: 12px; }
  .body :global(.seg > button) { min-height: 44px; }
  /* Every choice here as equal columns whose words may wrap, not the length one alone (round eighty-six; outside review B's
     3: at 200% text "°F and inches" was cut at the group's edge, with no page-wide overflow to show it). Reaches into the
     toggle group's own markup (round fifty-eight; the accessibility review). */
  .body :global(.seg) { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); width: min(100%, 440px); border-radius: var(--r); }
  .body :global(.seg > button) { white-space: normal; overflow-wrap: anywhere; justify-content: center; text-align: center; padding: 6px 8px; line-height: 1.25; }
  /* One option per line, its name above and its hint under it (round fifty-eight; the grower review). */
  .coords { margin: 12px 0 0; }
  .coords summary { cursor: pointer; }
  .coords .fields { margin-top: 10px; }
  .sitebtns { margin-top: 10px; }
  fieldset.hemi { border: 0; padding: 0; margin: 14px 0 0; }
  fieldset.hemi legend { padding: 0; font-weight: 600; color: var(--ink); }
  .opt + .opt { margin-top: 18px; padding-top: 14px; border-top: 1px solid var(--rule); }
  .optlab { margin: 0 0 8px; font-size: var(--fs-md); font-weight: 600; color: var(--ink); }
  .hint { margin: 6px 0 0; font-size: var(--fs-md); line-height: 1.5; color: var(--ink3); }
  .hint.indent { padding-left: 32px; }
  .check { display: flex; align-items: center; gap: 10px; min-height: 44px; font-size: var(--fs-md); font-weight: 600; color: var(--ink); cursor: pointer; }
  .check input { width: 20px; height: 20px; margin: 0 2px; flex: none; accent-color: var(--accent); }
  .fields input::placeholder { color: var(--ink3); opacity: 0.8; font-style: italic; }
  .linkish { padding: 0 4px; font-size: var(--fs-md); color: var(--ink3); }
  .muted { color: var(--ink3); }
</style>
