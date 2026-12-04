<script lang="ts">
  /**
   * "Watering in your calendar" on Today (round sixty; the product review's 9 and Part E 4.1 option B, the self-review's
   * experience item 6): the rhythms as a .ics file made on this device and downloaded, for the grower to import into a
   * calendar of their choosing. No server, no subscription address, nothing sent: the calendar app keeps the file.
   */
  import { collection } from '$lib/db/collection.svelte';
  import { localDate } from '$core/dates';
  import { calendarOf, type RhythmSource } from '$lib/export/rhythms';
  import { saveFile } from '$lib/export/save';
  import { DRY_HORIZON_DAYS, wholeDays } from '$lib/export/ics';
  import { accNo } from '$lib/db/types';
  import { tag36 } from '$core/tag';
  import { PAGE_IN_DEMO } from '$lib/db/demo';
  import { seasonOf } from '$core/season';
  let msg = $state('');
  /** Offered only for rhythms the grower set (round 175; 66.2): with none, there is nothing to put in a calendar. */
  const anyRhythm = $derived(collection.ready && collection.accessions.some((a) => a.status === 'growing' && collection.rhythm(a) != null));
  const growing = $derived(collection.ready ? collection.accessions.filter((a) => a.status === 'growing') : []);
  /**
   * The collection's tag for the calendar's UIDs: the earliest record's id, hashed, the same on every device the collection
   * syncs to and in every download, and naming nothing (round sixty-two; the outside review's A27). The log keeps no id of
   * the collection itself.
   */
  const collectionTag = () => {
    const ids = [...collection.accessions, ...collection.locations, ...collection.sowings].map((r) => r.id).sort();
    return ids.length ? tag36(ids[0]) : 'empty';
  };
  function sourceOf(): RhythmSource {
    const today = localDate();
    return {
      today,
      collection: collectionTag(),
      // A rhythm the calendar can write: a whole number of days from 1 to 365; any other figure that reached the record
      // (a backup, an import, a sync) is no rhythm, the plant's following its place's (round sixty-two; A27). Only rhythms
      // the grower set: a space or a plant with none makes no event (round 175; 66.2).
      plants: growing.map((a) => ({ id: a.id, no: accNo(a), name: a.taxonName + (a.cultivar ? ` ‘${a.cultivar}’` : ''), placeId: collection.placeOf(a.locationId) ?? null, ownDays: wholeDays(a.waterDays, 0) || null, ownRest: seasonOf(a)?.rest ?? null })),
      placeName: (id) => collection.locationName(id),
      rule: (id) => { const c = id ? collection.conditions(id) : null; return { every: wholeDays(c?.waterDays, 0) || null, dry: c?.dryMonths ?? [] }; },
      from: (id) => collection.lastWatered(id) ?? collection.madeOn('accession', id) ?? collection.accession(id)?.acquired ?? today
    };
  }
  function download() {
    const src = sourceOf();
    const { text, events: n, leftOut } = calendarOf(src);
    saveFile(new Blob([text], { type: 'text/calendar;charset=utf-8' }), `cultifolio-watering-${src.today}.ics`);
    // A place kept dry in every month has no day to water on, so no event: said by name, not left to be missed (round sixty-one; the grower review).
    const out = leftOut.length ? ` Left out, kept dry in every month: ${leftOut.join(', ')}.` : '';
    msg = `Made on this device: ${n} repeating event${n === 1 ? '' : 's'}.${out} Now open the file to add it to your calendar.`;
  }
</script>

<!-- Not in the example (round sixty-seven; triage-66 V7; R45-3): its file was fourteen real-looking repeating reminders,
     to 2028, of plants that are not the visitor's, whose only trace of "example" was in the UIDs. -->
{#if growing.length && anyRhythm && !PAGE_IN_DEMO}
  <details class="cal" id="calendar">
    <summary>Watering in your phone's calendar</summary>
    <p>A calendar file with one all-day event per space with a watering rhythm you set, and one per plant with a rhythm or rest months of its own, repeating at its rhythm from its next due day, each with a reminder at 9 in the morning (some calendars use their own instead). Months a space is kept dry, and a plant's own rest months, are left out: its repeats stop before them and start again on the first day after, the day Today lists its plants again, for the next {Math.round(DRY_HORIZON_DAYS / 365)} years; download it again after that, or when a rhythm changes. A space or plant with no rhythm set has no event. It is made here; the calendar you add it to keeps the space names and rhythms.</p>
    <!-- Said before the button: a calendar keeps an imported event as it was, so the new file's events land beside the old ones rather than replacing them (round sixty-one; the grower review). -->
    <p id="ics-again"><b>Downloading it again?</b> Delete the old Cultifolio watering events from your calendar first, or they stay beside the new ones.</p>
    <button class="btn" type="button" id="ics-download" onclick={download}>Download watering calendar (.ics)</button>
    <!-- In the page from the start, only its words change: a status created with its text is not announced by many screen readers (round sixty-one; the accessibility review, 11). -->
    <p class="muted" role="status">{msg}</p>
    <ul class="how">
      <li><b>iPhone:</b> open the downloaded file (in Files, or the download list in Safari), tap Add All, then choose a calendar.</li>
      <li><b>Android:</b> on a computer, open Google Calendar, then Settings, Import and export, and import the file; it reaches the phone with your calendar. Some phone calendars open the file directly.</li>
      <li><b>Computer:</b> double-click the file, or use your calendar's Import.</li>
    </ul>
  </details>
{/if}

<style>
  .cal { margin: 12px 0 0; padding: 4px 14px; background: var(--card); border-radius: var(--r); box-shadow: var(--sh); font-size: var(--fs-md); }
  .cal summary { cursor: pointer; min-height: var(--tap); display: flex; align-items: center; font-weight: 600; }
  .cal p { margin: 0 0 10px; }
  /* The button's words wrap: at 320 px with 200% text it was 489 px wide on one line (round sixty-one; the accessibility review, 7). */
  .cal .btn { min-height: var(--tap); margin-bottom: 8px; white-space: normal; height: auto; max-width: 100%; text-align: left; }
  .cal [role='status']:empty { margin: 0; }
  .how { margin: 4px 0 10px; padding-left: 18px; color: var(--ink2); }
  .how li + li { margin-top: 4px; }
  .muted { color: var(--ink3); }
</style>
