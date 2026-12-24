<script lang="ts">
  import { daysSince } from '$core/dates';
  import { readerLat } from '$lib/ui/site.svelte';
  import { plantLabel, leadName } from '$lib/ui/plant-label';
  import { everyday } from '$lib/ui/grow/everyday.svelte';
  import { ruleRain } from '$core/units';
  import { units } from '$lib/ui/units.svelte';

  /**
   * What needs you, on the front page of a grower's collection: the frost watch when a site is remembered and the
   * forecast turns, sowings still in the tray, plants not photographed in a year. Each line is a link, and a line
   * that has nothing to say is not shown; a forecast that did not answer says so rather than nothing.
   */
  import { collection } from '$lib/db/open';
  import { accNo, sowNo, PROP_METHODS, kindOf, type Accession } from '$lib/db/types';
  import { onMount, tick } from 'svelte';
  import { frost } from '$lib/ui/frost.svelte';
  import { sheetsOr, isUnreached, type Sheet, type Unreached } from '$lib/ui/index.svelte';
  import { unreachedClause } from '$lib/ui/reach-words';
  import { growingYear } from '$core/sheet';
  import { outsideGrow } from '$core/runs';
  import { speciesSlug } from '$core/names';
  import { localDate } from '$core/dates';
  import { toast } from '$lib/ui/toast.svelte';
  import { wateredHere } from '$lib/ui/watered.svelte';
  import { vault } from '$lib/db/open';
  import { backupReminder } from '$lib/ui/backup-reminder.svelte';
  import { backupLine, askAgain, firstLineDue } from '$lib/ui/backup-since';
  import { sync } from '$lib/db/open';
  import { prefs } from '$lib/ui/prefs.svelte';
  import { PAGE_IN_DEMO } from '$lib/db/demo';
  import { photoDue, photoDueDays } from '$lib/ui/photo-due';
  import { today as day } from '$lib/ui/day.svelte';
  /** Where the lines are shown: the front page carries them all; the Today tab shows the frost and the watering in full above, so those two lines are left to it (round fifty-three, 3). */
  let { where = 'home' }: { where?: 'home' | 'today' } = $props();
  const hasSite = $derived(frost.hasSite);
  onMount(() => { void frost.check(); });
  // The line that asks for a site goes to Today since round 107, where the reason is said before the browser asks and a
  // town can be typed; it asked for the location here in one tap, with no reason (round forty-nine, 3).
  /** When this device last wrote a backup file, for the line below (round forty-nine, 3). */
  let lastBackup = $state<string | null>(null);
  onMount(() => { void vault.getMeta<string>('lastBackup').then((v) => (lastBackup = v ?? null)); });
  const sowings = $derived(collection.ready ? collection.sowings.filter((s) => s.status === 'active').sort((a, b) => a.sown.localeCompare(b.sown) || a.id.localeCompare(b.id)) : []); // two batches sown the same day: the one made first is the older (round twenty-five, 16)
  const growing = $derived(collection.ready ? collection.accessions.filter((a) => a.status === 'growing') : []);
  // A plant recorded this spring is not "without a photograph in twelve months" yet: the line counts records six months
  // old or more, by the acquisition date on purpose (round forty-nine, 3; kept in round fifty-four). The rule is the plants
  // list's own, so the chip this line opens lists the same plants (round sixty-one; the grower review, 11). Cut on the
  // shared day store's corrected day, as the list is, never the raw device clock (round sixty-two; outside review B4).
  const photoDays = $derived(photoDueDays(day.current));
  const unphotographed = $derived(growing.filter((a) => photoDue(a, collection, photoDays)));
  // The two facts the plants list and the place pages already flag, said once here: not watered for three weeks (by the
  // log, from the day the record was made when nothing is logged), and missed at the last audit or not seen for ninety
  // days. Facts from the log, not a schedule (round twenty-four, 11).
  const dry = $derived(collection.ready ? collection.due : []); // the collection's own figure, shared with the plants list (round twenty-five, R1-1)
  /**
   * Of the plants not watered, those whose habitat is in its dry season now, by the species sheet's growing year
   * (the rain rule, shifted to the grower's hemisphere): a fact about the habitat, said beside the fact about the
   * record, since a cactus unwatered through its rest is not a plant forgotten (round forty-nine, 3; round twenty-seven).
   * Species only (a hybrid has no one habitat); read from the sheets the page already fetches for its tiles.
   */
  let sheets = $state<Map<string, Sheet> | null>(null);
  let sheetsSettled = $state(false); // the button waits for the sheets, as the Today tab's do: its count must not change under a reading eye (round fifty-five, 5)
  /**
   * The sheets gave no answer: no plant on the line is set apart for its habitat's rest, and the line says so, never "none
   * resting" (round sixty-two; rule 2, the grower review, 1). Kept as why, so a refusal is said as one (round sixty-seven;
   * triage-66 S8, IND-7).
   */
  let sheetsWhy = $state<Unreached | null>(null);
  const sheetsFailed = $derived(!!sheetsWhy);
  $effect(() => {
    const slugs = [...new Set(dry.filter((a) => kindOf(a) === 'species').map((a) => speciesSlug(a.taxonName)))];
    if (!slugs.length) { sheets = null; sheetsSettled = true; sheetsWhy = null; return; }
    sheetsSettled = false;
    void sheetsOr(slugs).then((m) => { if (isUnreached(m)) sheetsWhy = m; else { sheets = m; sheetsWhy = null; } }, () => { sheetsWhy = { failed: true, kind: 'unreachable', status: null, reason: null, retryAfter: null, at: Date.now() }; }).finally(() => { sheetsSettled = true; });
  });
  /** Each resting plant with the rule that rests it: the rain rule's season, or under 120 mm a year the temperature rule's cooler six months, worded apart as the Today tab words them (round fifty-nine). */
  /** `asks`: the plants whose answer turns on a hemisphere nobody has said (round 380): not set apart, and the line says so. */
  const restRead = $derived.by(() => {
    const out = { by: new Map<string, 'rain' | 'cool'>(), asks: new Set<string>() };
    if (!sheets) return out;
    const month = Number(day.current.slice(5, 7)); // the corrected day's month (round sixty-two; outside review B4)
    const lat = readerLat(collection.locations); // the site, else the first place with coordinates, as the species page reads it (round sixty; the self-review's 10)
    for (const a of dry) {
      const sh = sheets.get(speciesSlug(a.taxonName));
      if (!sh || sh.climate.status !== 'ok') continue;
      const year = growingYear(sh.climate.months, sh.habitatLat);
      if (!year || year.none || year.grow === 'even' || year.frozen) continue;
      const outside = outsideGrow(year, lat, month);
      if (outside == null) out.asks.add(a.id);
      else if (outside) out.by.set(a.id, year.fog ? 'cool' : 'rain');
    }
    return out;
  });
  const restingBy = $derived(restRead.by);
  const resting = $derived(dry.filter((a) => restingBy.has(a.id)));
  /**
   * One tap waters every plant on the dry line, dated today, as a place's "Water all" does. The line stays where it was,
   * saying what was done, with its own Undo in the line: the toast's Undo sat where the next tap landed, and the line
   * that vanished moved the page under the finger (round fifty-eight; as the Today tab's stops do since round fifty-five).
   */
  let watering = $state(false);
  let undoing = $state(false);
  const HOME = 'home';
  const done = $derived(wateredHere.get(HOME));
  let lineHeight = 0;
  async function waterDry(e: MouseEvent) {
    if (watering || !sheetsSettled) return; // one tap, one set of lines (round fifty-two, 3); the button says aria-disabled meanwhile, keeping focus (round sixty)
    watering = true;
    try {
      lineHeight = (e.currentTarget as HTMLElement).closest('.line')?.getBoundingClientRect().height ?? 0;
      const plants = [...toWater];
      const ids = await collection.addEventsIds(plants.map((a) => ({ acc: a.id, d: localDate(), t: 'water' as const, note: 'from Today: every plant on the not-watered line' })));
      wateredHere.add(HOME, ids, plants.map((a) => ({ id: a.id, no: accNo(a), name: plantLabel(a) })), lineHeight);
      toast.show(`Watered ${ids.length}.`);
    } finally {
      watering = false;
    }
  }
  /** The line's Undo: the entry is let go only once the lines are gone, so a failed Undo can be tried again. */
  async function undoDry() {
    const w = wateredHere.get(HOME);
    if (!w || undoing) return;
    undoing = true;
    try {
      await collection.removeEvents(w.ids);
      wateredHere.take(HOME);
      toast.show(`Undone: ${w.ids.length} watering line${w.ids.length === 1 ? '' : 's'} removed.`);
      // The Undo went with the done line: focus goes to the Water button that is back in its place, else to the line's link (round fifty-nine).
      await tick();
      // Each in turn: one querySelector over the list took the first in page order, whichever it was (round sixty; the outside review's A35).
      for (const sel of ['.today .waterbtn', '.today .withact.warn > a']) { const to = document.querySelector<HTMLElement>(sel); if (to) { to.focus(); break; } }
    } catch (err) {
      toast.show(`Not undone: ${err instanceof Error ? err.message : String(err)}. Try again.`);
    } finally {
      undoing = false;
    }
  }
  /** Where the collection stands outside this device: a backup's age, sync's state, and what is waiting (round forty-nine, 3; round twenty-seven). Said once, as a fact, not a nag: hidden once the grower has asked to. */
  const keeping = $derived.by(() => {
    if (!collection.ready || !growing.length) return null;
    // The example is backed up and synced nowhere, and is deleted on Leave: said so, in place of a backup's age it cannot
    // have (round sixty-seven; triage-66 V7; R45-3: "no backup yet, not synced" over plants that are not the visitor's).
    if (PAGE_IN_DEMO) return { text: 'The example collection is kept nowhere: it is deleted when you leave it.', tone: 'muted', again: false };
    // Each instant read on this device's calendar, against the shared day (`daysSince`; round eighty-four, A14: the UTC
    // date of a backup taken after 8 pm in Pittsburgh was tomorrow, and the line said "backup -1 d ago").
    // A mark that is no instant is said as that, never "today" (round eighty-five; outside review A19: a `lastBackup` of
    // "garbage" read "backup today"), and counts as no recent backup for the line's tone.
    const ago = (iso: string) => { const d = daysSince(iso, day.current); return d == null ? null : d === 0 ? 'today' : `${d} d ago`; };
    const backupAgo = lastBackup ? ago(lastBackup) : null;
    const backup = !lastBackup ? 'no backup yet' : backupAgo ? `backup ${backupAgo}` : 'a backup of a date this device cannot read';
    const syncAgo = sync.lastSync ? ago(sync.lastSync) : null;
    const synced = sync.configured ? (sync.lastSync ? (syncAgo ? `synced ${syncAgo}` : 'synced on a date this device cannot read') : 'sync set up, not yet synced') : 'not synced';
    const waiting = collection.incomplete ? `, ${collection.incomplete} record${collection.incomplete === 1 ? '' : 's'} waiting` : '';
    const stale = !lastBackup || (daysSince(lastBackup, day.current) ?? Infinity) > 30;
    // With what changed since the backup, once read (round 177; the review hand-off's 70.1, mocks/7): "Last backup 12
    // November: 37 changes and 4 photographs since." Without sync, a backup older than 30 days with changes since warns,
    // and brings the line back if it was hidden.
    const since = backupReminder.since;
    if (since && !sync.configured) {
      const holds = { plants: collection.accessions.length, batches: collection.sowings.length };
      if (!firstLineDue(since, holds)) return null; // round 365: from three plants or a day
      const again = askAgain({ last: since.last, changes: since.changes, photos: since.photos, synced: false, now: Date.now() });
      return { text: `${backupLine(since, day.current, holds)}${waiting ? ` Kept on this device${waiting}.` : ''}`, tone: again || (!since.last && stale) ? 'warn' : 'muted', again };
    }
    return { text: `Kept on this device: ${backup}, ${synced}${waiting}.`, tone: stale && !sync.configured ? 'warn' : 'muted', again: false };
  });
  const unseen = $derived(growing.filter((a) => collection.unseenWhy(a.id)));
  const frostLine = $derived(frost.line); // the sentence names its level itself ("Frost forecast: …"), so the level is not said twice (round twenty-five, 16)
  // A plant with no watering recorded is not a plant not watered for three weeks: it is a plant whose waterings were never
  // written down, counted from the day its record was made. The two are said apart (round fifty-three, 3; the second reviewer's condition).
  // A watering dated ahead of today is not due (round fifty-five, 5): `dry` has none, and the line does not count them.
  const unknown = $derived(dry.filter((a) => !collection.lastWatered(a.id)));
  const overdue = $derived(dry.length - unknown.length);
  /** What "Water these" waters: the dry plants not in their habitat's rest, as the Today tab's stop button does; the resting ones are said, not watered by the one tap (round fifty-five, 5; the first reviewer's finding 6). */
  const toWater = $derived(dry.filter((a) => !resting.includes(a)));
  const dryText = $derived.by(() => {
    const parts: string[] = [];
    if (overdue) parts.push(`${overdue} of ${growing.length} plants past their watering rhythm`);
    if (unknown.length) parts.push(`${unknown.length}${overdue ? '' : ` of ${growing.length}`} with no watering recorded yet, ${unknown.length === 1 ? 'its record' : 'their records'} as old as the rhythm or more`);
    // Worded by the rule that applied: a fog-belt habitat has no rainy season to be outside of (round fifty-nine).
    const rules = new Set(restingBy.values());
    // Never "dry season" or "rest" for the temperature rule, which reads a year of under 120 mm by its cooler months (round sixty; the words review).
    const its = resting.length === 1 ? 'its' : 'their';
    const cool = `in ${its} habitat's warmer six months (a year of under ${ruleRain(120, units.current)} of rain, read by temperature)`;
    const rain = `in ${its} habitat's dry season`;
    const where = rules.size === 2 ? `${rain} or ${cool}` : rules.has('cool') ? cool : rain;
    // The sheets gave no answer: said, so no line reads as "none of them resting" (round sixty-two; rule 2), and a refusal
    // as a refusal (round sixty-seven; triage-66 S8).
    const unread = sheetsWhy && !resting.length && dry.some((a) => kindOf(a) === 'species') ? `; resting months not checked: ${unreachedClause(sheetsWhy, 'the species pages')}` : '';
    const asks = restRead.asks.size && dry.some((a) => restRead.asks.has(a.id)) ? '; resting months not read: you have not said which hemisphere you grow in' : '';
    return parts.join(', and ') + (resting.length ? `; ${resting.length === dry.length ? (dry.length === 1 ? 'it is' : 'all of them are') : `${resting.length} of them ${resting.length === 1 ? 'is' : 'are'}`} ${where}` : '') + unread + asks + '.';
  });
  // Round 378 (Design's reply 14, 8): a plant is named by the name it leads with, its number after it; by its number where the list leads with that.
  const lead = (a: Accession) => leadName(a, everyday.of(a));
  const who = (a: Accession) => (prefs.numberFirst ? accNo(a) : `${lead(a)} (${accNo(a)})`);
  type Line = { href: string; tone: string; text: string; water?: boolean; keeping?: boolean };
  const lines = $derived(
    ([
      frostLine && where === 'home' ? { href: '/today#frost', tone: frostLine.tone, text: frostLine.text } : null,
      (dry.length || done) && where === 'home' ? { href: '/today#water', tone: 'warn', text: dry.length ? dryText : '', water: true } : null,
      unseen.length ? { href: '/places', tone: 'warn', text: `${unseen.length} plant${unseen.length === 1 ? '' : 's'} missed at the last stock check or not seen for ninety days${unseen.length <= 3 ? ': ' + unseen.map(who).join(', ') : ''}.` } : null,
      sowings.length ? { href: '/propagation', tone: 'ok', text: `${sowings.length} batch${sowings.length === 1 ? '' : 'es'} in progress, the oldest ${sowNo(sowings[0])} (${plantLabel(sowings[0])}) ${PROP_METHODS.find((x) => x.k === sowings[0].method)?.veg ? 'started' : 'sown'} ${sowings[0].sown}.` } : null,
      unphotographed.length && growing.length ? { href: '/plants?show=nophoto', tone: 'muted', text: `${unphotographed.length} plant${unphotographed.length === 1 ? '' : 's'} held six months or more without a photograph in the last twelve months${unphotographed.length <= 3 ? ': ' + unphotographed.map(who).join(', ') : ''}.` } : null,
      keeping && (!prefs.hideKeeping || keeping.again) ? { href: PAGE_IN_DEMO ? '' : sync.configured ? '/sync' : '/backup', tone: keeping.tone, text: keeping.text, keeping: true } : null
    ] as Array<Line | null>).filter((x): x is Line => !!x)
  );
</script>

{#if lines.length}
  <!-- A region named Today on the front page; on /today it sits under the page's own "Also today" heading, where a second
       region called Today was announced inside it (round sixty-three; the screen-reader reading, U4). -->
  <div class="today" role={where === 'home' ? 'region' : undefined} aria-label={where === 'home' ? 'Today' : undefined} data-sveltekit-preload-data="off">
    {#each lines as l (l.href)}
      {#if l.water}
        <div class="line {l.tone} withact" class:doneline={!!done} style:min-height={done?.height ? `${done.height}px` : undefined}>
          {#if done}
            <span class="donetext">Watered {done.ids.length} just now{#if l.text}; still: <a href={l.href}>{l.text}</a>{/if}</span><button class="btn small" type="button" onclick={undoDry} aria-disabled={undoing}>Undo</button>
          {:else}
            <!-- One plant to water is named, by the name it leads with (its number where the list leads with that; round 378), and to a screen reader by both: "Water this one" after "3 of 3 plants past their rhythm; 2 of them resting" did not say which (round sixty-two; the verification review's grower, smaller). -->
            <a href={l.href}>{l.text}</a>{#if toWater.length}<!-- While it waits, the reason is said beside it, not only on hover (round sixty-one; the accessibility review, 13). --><button class="btn small waterbtn" type="button" onclick={waterDry} aria-disabled={watering || !sheetsSettled} aria-describedby={!sheetsSettled ? 'today-water-why' : undefined} title="One watering line on each, dated today, leaving out the plants listed as resting by their habitat's seasons; Undo takes them back" aria-label={toWater.length === 1 ? (prefs.numberFirst ? `Water ${accNo(toWater[0])} ${plantLabel(toWater[0])}` : `Water ${lead(toWater[0])}, ${accNo(toWater[0])}`) : undefined}>{toWater.length === 1 ? `Water ${prefs.numberFirst ? accNo(toWater[0]) : lead(toWater[0])}` : `Water these ${toWater.length}`}</button><!-- Round 280: the reason after the button, so its going moves nothing. -->{#if !sheetsSettled}<span class="small muted waitwhy" id="today-water-why">Reading the species sheets first…</span>{/if}{/if}
          {/if}
        </div>
      {:else if l.keeping}
        <div class="line {l.tone} withact">{#if l.href}<a href={l.href}>{l.text}</a>{:else}<span>{l.text}</span>{/if}<button class="btn small" type="button" onclick={() => (prefs.hideKeeping = true)} title="Hide this line; Settings brings it back">Hide</button></div>
      {:else}
        <a class="line {l.tone}" href={l.href}>{l.text}</a>
      {/if}
    {/each}
    {#if !hasSite && where === 'home' && PAGE_IN_DEMO}<span class="small muted">The example collection has no location of its own, so the frost watch reads no forecast here; once you leave the example, set yours on Today or in Settings.</span>{:else if !hasSite && where === 'home'}<span class="small muted">Frost watch needs your location: <a href="/today#frost">set it on Today</a>, from your location or a town.</span>{/if}
  </div>
{:else if collection.ready && !hasSite && growing.length && where === 'home' && PAGE_IN_DEMO}
  <p class="small muted todaynote">The example collection has no location of its own, so the frost watch reads no forecast here; once you leave the example, set yours on Today or in Settings.</p>
{:else if collection.ready && !hasSite && growing.length && where === 'home'}
  <!-- To Today, where the reason is said before the browser asks and a town can be typed (round 107; the first
     hand-off's round 7): this line asked for the location with no reason. -->
  <p class="small muted todaynote">Frost watch needs your location. <a href="/today#frost">Set it on Today</a>, from your location or a town, and the forecast shows here when a cold night is forecast or a weather alert is in force.</p>
{/if}

<style>
  .today { display: flex; flex-direction: column; margin: 12px 0 4px; background: var(--card); border-radius: var(--r); box-shadow: var(--sh); overflow: hidden; }
  .line { display: block; padding: 10px 14px; font-size: var(--fs-md); color: var(--ink); border-left: 3px solid var(--rule); border-top: 1px solid var(--rule); }
  .line:first-child { border-top: 0; }
  .withact { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
  .withact a { color: inherit; flex: 1; min-width: 0; min-height: var(--tap); display: flex; align-items: center; }
  .withact a:hover { text-decoration: underline; }
  .withact .btn { flex: none; max-width: 55%; min-height: var(--tap); white-space: normal; overflow-wrap: anywhere; } /* a plant's name on it wraps (round 378) */
  .line:hover { text-decoration: none; background: var(--sunk); }
  .today > .small { padding: 8px 14px; border-top: 1px solid var(--rule); }
  .line.bad { border-left-color: var(--bad); }
  .line.warn { border-left-color: var(--warn, #b8692a); }
  .line.ok { border-left-color: var(--accent); }
  .line.doneline { border-left-color: var(--accent); }
  /* The round's look (the review of stage 2's pages, 8): each line between thin rules, flush with the page, no coloured bar
     down its left; a line that warns says so in the warm ink (6.2:1 on the paper, 9.7:1 in dark), a fault's in the
     fault's colour. */
  .today { border-top: 1px solid var(--rule); border-bottom: 1px solid var(--rule); border-radius: 0; }
  .line { border-left: 0; padding-left: 0; padding-right: 0; }
  .line.bad { color: var(--bad); }
  .line.warn { color: var(--warm-ink); }
  .today > .small { padding-left: 0; padding-right: 0; }
  .donetext { flex: 1; min-width: 0; }
  .waitwhy { flex: none; font-size: var(--fs-sm); }
  .donetext a { color: inherit; text-decoration: underline; }
  .muted { color: var(--ink3); }
  .todaynote { margin: 8px 0 0; }
  .linkish { color: inherit; }
  /* Tighter on a phone: the lines are a glance before the grower's own plants, not the page (round fifty, 4). */
  @media (max-width: 640px) {
    .today { margin: 8px 0 2px; }
    .line { padding: 8px 12px; font-size: var(--fs-md); line-height: 1.4; }
    .today > .small { padding: 6px 12px; font-size: var(--fs-sm); }
    .withact .btn { min-height: var(--tap); padding: 4px 12px; font-size: var(--fs-md); }
    .line, .today > .small { padding-left: 0; padding-right: 0; }
  }
</style>
