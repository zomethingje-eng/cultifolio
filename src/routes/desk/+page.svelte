<script lang="ts">
  /**
   * The editor's desk (round 140; GROWERS round 35 d): a page for the owner alone. Opened with the editor's passphrase,
   * asked once and kept on this device (`cultifolio.desk`), compared on the Worker with the hash the owner set there.
   * Waiting: first reports, photographs and held reports, each with Accept and Take down…. Flagged: what was flagged, by
   * how many, with Keep and Take down…. Growers: found by name; hold, block, trust photographs, mark Known to the editor, and undo
   * each. Problems (round 145): what readers reported with a species page, each marked checked with what was found.
   * Every act goes to the desk's log with its day and its reason.
   *
   * Round 169 (the review hand-off's round 61): opened with a generated editor's key, not a passphrase
   * (`scripts/desk-key.ts`); a withdrawn or taken-down report is not in Waiting; a flag's reason is shown on its card, those
   * about a person or abusive first; a rename that reads as another accepted grower's name waits here; the day's wrong
   * keys are counted at the top; the page has a title and is sent noindex.
   *
   * Round 193 (the review hand-off's 65.6, 65.13, 65.14): each list a page of 50, its documents read for that page alone;
   * "Since you last looked", what went live or changed unread since the editor marked it read, a changed report with its
   * earlier text, and the renames since; an accepted grower's every new name waits here; a name that reads as a guide's
   * author is marked; a card says whether the report is from a record or from memory, with its log's span; "Take down
   * all of this grower's", which Block offers; "a slip, please correct" as a reason its author may answer; after three
   * of a grower's photographs accepted, an offer to trust the next; an act changes its card without reading the desk
   * again; keys: j and k for the next and the previous card, a to accept (or keep) the one in hand.
   *
   * Round 436 (outside reviews): a report accepted while its photograph waits keeps its card, which becomes the
   * photograph's, and Waiting counts it: the card went and the desk said "Nothing waits", with the photograph still unseen.
   * A photograph's buttons are drawn only where one waits, and taking the photograph down leaves the report where it is.
   */
  import { PHOTO_SOURCE_WORDS, problemPhotoLink, handListLine, type ProblemPhoto } from '$lib/growers/problem-photo';
  import { onMount } from 'svelte';
  import PageHead from '$lib/ui/PageHead.svelte';
  import { desk, deskPassphrase, keepDeskPassphrase } from '$lib/growers/client';
  import { cardTitle, factsLine, mediumWords, causeWords, wordParts, ownWords, settingWords, kindTag, utcDay, basisChip, evidenceLine } from '$lib/growers/card';
  import { TRUST_OFFER_AFTER } from '$lib/growers/limits';
  import { tick } from 'svelte';
  import { units } from '$lib/ui/units.svelte';
  import { temp } from '$core/units';
  import type { Report } from '$lib/growers/report';


  import { DOWN_REASONS as REASONS } from '$lib/growers/down-reasons';
  type GrowerRow = { id: string; name: string; first: string; state: string; trustPhotos: boolean; photosOk?: number; recognised: string | null; pending?: string | null; sameName?: boolean; pendingSame?: boolean; guideName?: boolean };
  type Row = { rid: string; gid: string; key: string; state: string; photo: string | null; held: string | null; flags: string[]; flagsOther: number; hidden: boolean; posted: string; updated: string | null; said?: Array<{ reason: string; day: string }>; grower: GrowerRow | null; doc: Report | null; was?: { at: string; report: Report | null } | null };
  type Log = { at: string; act: string; rid?: string; gid?: string; reason?: string; pid?: string; from?: string; to?: string; n?: number };
  type Paged = { page: number; pages: number; total: number };
  type Desk = { tallies?: Record<string, { total: number; readers: number }>; problems: ProblemRow[]; waiting: Row[]; waitingPage?: Paged; flagged: Row[]; flaggedPage?: Paged; since?: Row[]; sincePage?: Paged; renames?: Log[]; seen?: string | null; growers: GrowerRow[]; growersTotal?: number; names?: GrowerRow[]; wrongKeys?: number; log: Log[]; sweepFail?: { day: string; error: string } | null };
  /** Round 145 (GROWERS 44 b): a problem a reader reported with a species page; a lead, checked against its source. */
  type ProblemRow = { id: string; slug: string; part: string; what: string; where: string; at: string; state: 'new' | 'checked'; note?: string; checked?: string; photo?: ProblemPhoto };
  const PART_WORDS: Record<string, string> = { name: 'the name', climate: 'the climate', map: 'the map', photograph: 'a photograph', literature: 'the literature', other: 'something else' };
  let checkFor = $state<string | null>(null);
  let checkNote = $state('');
  async function checked(id: string) {
    if (!checkNote.trim()) { msg = 'Say what was found.'; return; }
    busy = true;
    const r = await desk<{ ok?: boolean; error?: string }>({ op: 'problem-checked', id, note: checkNote.trim() }, held);
    busy = false;
    if (!r.body.ok) { msg = r.body.error ?? 'Not done.'; return; }
    checkFor = null; checkNote = ''; msg = '';
    await load();
  }

  let pass = $state('');
  let held = $state<string | null>(null);
  let msg = $state('');
  let busy = $state(false);
  let tab = $state<'waiting' | 'since' | 'flagged' | 'problems' | 'growers' | 'log'>('waiting');
  let data = $state<Desk | null>(null);
  const pages = $state({ wpage: 1, fpage: 1, spage: 1 });
  /** Round 193: Take down all of this grower's, from Growers or from Block: the grower, and whether Block comes with it. */
  let allFor = $state<{ gid: string; block: boolean } | null>(null);
  let allReason = $state<string>(REASONS[0]);
  /** Round 193 (65.14): the card in hand, moved by j and k, accepted by a. */
  let cur = $state(0);
  let q = $state('');
  let downFor = $state<string | null>(null);
  let downReason = $state<string>(REASONS[0]);
  const photos = $state<Record<string, string>>({});

  const ago = (iso: string) => {
    const h = Math.round((Date.now() - Date.parse(iso)) / 3_600_000);
    return h < 1 ? 'just now' : h < 48 ? `${h}\u00a0h ago` : `${Math.round(h / 24)} d ago`;
  };
  const t = (c: number) => temp(c, units.current, 1);

  async function load(p = held) {
    if (!p) return;
    busy = true;
    const r = await desk<Desk & { error?: string }>({ op: 'list', q, ...pages }, p);
    busy = false;
    if (r.status === 0) { msg = 'No connection: the desk could not be read.'; return; }
    if (r.status === 403) { msg = 'That is not the editor\'s key. A passphrase from before 3 December 2026 no longer opens the desk: make a key with scripts/desk-key.ts.'; keepDeskPassphrase(null); held = null; return; }
    if (r.status === 429) { msg = 'Too many wrong keys from this address in the last hour. The desk opens again within the hour.'; keepDeskPassphrase(null); held = null; return; }
    if (r.status !== 200) { msg = (r.body as { error?: string }).error ?? `The desk answered ${r.status}.`; return; }
    msg = '';
    held = p;
    keepDeskPassphrase(p);
    data = r.body;
    cur = Math.min(cur, Math.max(0, rowsNow().length - 1));
    for (const row of [...data.waiting, ...data.flagged, ...(data.since ?? [])]) if (row.photo && !photos[row.rid]) void fetchDeskPhoto(row.rid);
  }
  /** The report cards of the tab in hand, in order. */
  const rowsNow = (): Row[] => (!data ? [] : tab === 'waiting' ? data.waiting : tab === 'flagged' ? data.flagged : tab === 'since' ? (data.since ?? []) : []);
  /** Round 193 (65.14): an act on a report takes its card off the list in hand, without reading the desk again. */
  function drop(rid: string) {
    if (!data) return;
    for (const [list, pg] of [['waiting', 'waitingPage'], ['flagged', 'flaggedPage'], ['since', 'sincePage']] as const) {
      const xs = data[list] ?? [];
      if (!xs.some((x) => x.rid === rid)) continue;
      data[list] = xs.filter((x) => x.rid !== rid);
      const pp = data[pg];
      if (pp) pp.total = Math.max(0, pp.total - 1);
    }
    cur = Math.min(cur, Math.max(0, rowsNow().length - 1));
    void tick().then(focusCur);
  }
  /** Round 436: a report accepted whose photograph waits: its card stays under Waiting, as the photograph's. */
  function toPhoto(rid: string) {
    if (!data) return;
    data.waiting = data.waiting.map((x) => (x.rid === rid ? { ...x, state: 'live', held: null, grower: x.grower && x.grower.state === 'new' ? { ...x.grower, state: 'accepted' } : x.grower } : x));
    void tick().then(focusCur);
  }
  const photoWaits = (row: Row) => row.state === 'live' && row.photo === 'waiting';
  function focusCur() { const r = rowsNow()[cur]; if (r) document.getElementById(`desk-${r.rid}`)?.focus(); }
  function onKey(e: KeyboardEvent) {
    if (!data || e.ctrlKey || e.metaKey || e.altKey || busy) return;
    const el = e.target as HTMLElement | null;
    if (el && (el.isContentEditable || /^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(el.tagName))) return;
    const rows = rowsNow();
    if (!rows.length) return;
    if (e.key === 'j' || e.key === 'k') { cur = Math.min(rows.length - 1, Math.max(0, cur + (e.key === 'j' ? 1 : -1))); focusCur(); e.preventDefault(); }
    else if (e.key === 'a') {
      const r = rows[cur];
      if (!r) return;
      e.preventDefault();
      if (tab === 'flagged') void act('keep', { rid: r.rid });
      else if (tab === 'waiting') void act(photoWaits(r) ? 'photo-accept' : 'accept', { rid: r.rid });
    }
  }
  async function markSeen() {
    busy = true;
    const r = await desk<{ ok?: boolean; error?: string }>({ op: 'seen' }, held);
    busy = false;
    if (!r.body.ok) { msg = r.body.error ?? 'Not done.'; return; }
    pages.spage = 1;
    await load();
  }
  function goPage(which: 'wpage' | 'fpage' | 'spage', n: number) { pages[which] = n; cur = 0; void load(); }
  async function fetchDeskPhoto(rid: string) {
    const r = await fetch('/api/growers/desk', { method: 'POST', headers: { 'content-type': 'application/json', 'x-editor-key': held ?? '' }, body: JSON.stringify({ op: 'photo', rid }) }).catch(() => null);
    if (r?.ok) photos[rid] = URL.createObjectURL(await r.blob());
    else if (!r) msg = 'No connection: the photograph could not be read.';
  }
  async function act(act: string, o: { rid?: string; gid?: string; reason?: string }) {
    busy = true;
    const r = await desk<{ ok?: boolean; error?: string; why?: string }>({ op: 'act', act, ...o }, held);
    busy = false;
    if (!r.body.ok) { msg = r.body.error ?? r.body.why ?? 'Not done.'; return; }
    downFor = null; allFor = null; msg = '';
    // Round 193 (65.14): an act on one report changes its own card; the grower's acts and taking down all read the desk again.
    if (o.rid && act === 'accept' && data?.waiting.find((x) => x.rid === o.rid)?.photo === 'waiting') { toPhoto(o.rid); return; }
    if (o.rid && ['accept', 'take-down', 'keep', 'photo-accept', 'photo-down', 'restore'].includes(act)) { drop(o.rid); return; }
    await load();
  }
  /** The reports down first, then the block, the form kept until both are done: Block closed the form and drew "blocked" while the reports were still live (the whole Chromium run, round 195). */
  async function takeDownAll(gid: string, block: boolean) {
    busy = true;
    const a = await desk<{ ok?: boolean; error?: string; why?: string }>({ op: 'act', act: 'take-down-all', gid, reason: allReason }, held);
    const b = a.body.ok && block ? await desk<{ ok?: boolean; error?: string; why?: string }>({ op: 'act', act: 'block', gid }, held) : a;
    busy = false;
    const bad = !a.body.ok ? a : !b.body.ok ? b : null;
    if (bad) { msg = bad.body.error ?? bad.body.why ?? 'Not done.'; if (a.body.ok) await load(); return; }
    allFor = null; msg = '';
    await load();
  }
  function open(e: SubmitEvent) {
    e.preventDefault();
    if (pass.trim()) void load(pass.trim());
  }
  onMount(() => { held = deskPassphrase(); if (held) void load(held); });
</script>

<svelte:window onkeydown={onKey} />
<svelte:head><title>The editor's desk · Cultifolio</title><meta name="robots" content="noindex" /></svelte:head>

<PageHead title="The editor's desk" sub="What waits to be read, what was flagged, the problems readers reported, and the growers. For the editor alone." />

{#if !held}
  <form class="deskopen" onsubmit={open}>
    <label class="field"><span>The editor's key</span><input id="desk-pass" type="password" autocomplete="current-password" spellcheck="false" placeholder="DESK-…" bind:value={pass} /></label>
    <p class="faint small">The key made by scripts/desk-key.ts, from your password manager. Asked once on this device and kept here; it is never synced and never in a backup. The Worker holds only a hash of it.</p>
    {#if msg}<p class="bad small" role="alert">{msg}</p>{/if}
    <button class="btn pri" type="submit" disabled={busy}>Open the desk</button>
  </form>
{:else}
  {#if msg}<p class="bad small" role="alert">{msg}</p>{/if}
  {#if data?.sweepFail}<p class="small bad" id="desk-sweep-fail">The registry's daily sweep of the limits' counts failed on {data.sweepFail.day} ({data.sweepFail.error}); it is tried again with the next day's first post. Until it passes, addresses may be kept past the two days the about pages promise.</p>{/if}
  {#if data?.wrongKeys}<p class="small muted" id="desk-wrong-keys">Wrong keys tried at the desk today (UTC): {data.wrongKeys}. Each address is refused after five in an hour.</p>{/if}
  <div class="seg desktabs" role="tablist" aria-label="The desk">
    <button type="button" role="tab" id="desk-tab-waiting" aria-selected={tab === 'waiting'} class:on={tab === 'waiting'} onclick={() => { tab = 'waiting'; cur = 0; }}>Waiting · {data ? (data.waitingPage?.total ?? data.waiting.length) + (data.names?.length ?? 0) : '…'}</button>
    <button type="button" role="tab" id="desk-tab-since" aria-selected={tab === 'since'} class:on={tab === 'since'} onclick={() => { tab = 'since'; cur = 0; }}>Since you last looked · {data ? (data.sincePage?.total ?? 0) + (data.renames?.length ?? 0) : '…'}</button>
    <button type="button" role="tab" id="desk-tab-flagged" aria-selected={tab === 'flagged'} class:on={tab === 'flagged'} onclick={() => { tab = 'flagged'; cur = 0; }}>Flagged · {data ? (data.flaggedPage?.total ?? data.flagged.length) : '…'}</button>
    <button type="button" role="tab" id="desk-tab-problems" aria-selected={tab === 'problems'} class:on={tab === 'problems'} onclick={() => (tab = 'problems')}>Problems · {data?.problems.filter((x) => x.state === 'new').length ?? '…'}</button>
    <button type="button" role="tab" id="desk-tab-growers" aria-selected={tab === 'growers'} class:on={tab === 'growers'} onclick={() => (tab = 'growers')}>Growers</button>
    <button type="button" role="tab" id="desk-tab-log" aria-selected={tab === 'log'} class:on={tab === 'log'} onclick={() => { tab = 'log'; void load(); }}>Log</button>
  </div>

  {#snippet pager(which: 'wpage' | 'fpage' | 'spage', pp: Paged | undefined)}
    {#if pp && pp.pages > 1}<p class="dpager small" id="desk-pager-{which}">{#if pp.page > 1}<button class="btn small" type="button" disabled={busy} onclick={() => goPage(which, pp.page - 1)}>‹ Previous</button>{/if} <span>Page {pp.page} of {pp.pages} · {pp.total.toLocaleString('en-GB')} in all</span> {#if pp.page < pp.pages}<button class="btn small" type="button" disabled={busy} onclick={() => goPage(which, pp.page + 1)}>Next ›</button>{/if}</p>{/if}
  {/snippet}

  {#snippet card(row: Row, flagged: boolean, i: number)}
    {@const r = row.doc}
    <article class="deskcard" class:loss={r?.kind === 'loss'} class:cur={i === cur} id="desk-{row.rid}" tabindex="-1" onfocusin={() => (cur = i)}>
      <div class="dhead">
        <span class="pill" class:b={row.state === 'held' || flagged} class:a={row.state !== 'held' && !flagged}>{row.state === 'held' ? `Held: ${row.held ?? 'its words'}` : flagged ? `Flagged · ${row.flags.length + row.flagsOther}` : photoWaits(row) ? 'Photograph' : r ? kindTag(r) : 'Report'}</span>
        <span class="faint small">{row.grower?.state === 'new' ? 'first report' : `from ${row.grower?.name ?? 'a grower'}`} · {ago(row.updated ?? row.posted)}</span>
      </div>
      {#if row.photo && photos[row.rid]}{@const objectUrl = photos[row.rid]}<img class="dphoto" src={objectUrl} alt="The photograph posted with this report" />{/if}
      {#if r}
        {@const ti = cardTitle(r)}
        <h3><i>{ti.name}</i>{ti.rest ? `, ${ti.rest}` : ''}</h3>
        <p class="small"><b>{row.grower?.name ?? 'A grower'}</b>{row.grower?.state === 'new' ? ' · new grower' : ''} · {settingWords(r.setting)} · {r.hemisphere}ern hemisphere · <span class="dbasis">{basisChip(r)}</span></p>
        {#if evidenceLine(r)}<p class="small muted">Their record: {evidenceLine(r)}</p>{/if}
        {#if row.grower?.sameName}<p class="small bad">This name reads as another accepted grower's.</p>{/if}
        {#if row.grower?.guideName}<p class="small bad">This name reads as a guide's author.</p>{/if}
        {#if factsLine(r, t).length}<p class="small muted">{factsLine(r, t).join(' · ')}</p>{/if}
        {#if mediumWords(r)}<p class="small muted">Medium: {mediumWords(r)}</p>{/if}
        {#if causeWords(r)}<p class="small muted">Cause: {causeWords(r)}</p>{/if}
        {#each wordParts(r) as p}{#if p.ask}<p class="small muted">{p.ask}:</p>{/if}<p class="dwords">{p.text}</p>{/each}
        {#each ownWords(r) as p (p.ask)}<p class="small muted">{p.ask}: {p.text}</p>{/each}
        {#if r.photo?.caption}<p class="small muted">Photograph: {r.photo.caption}</p>{/if}
        {#if row.was?.report}{@const w = row.was.report}
          <div class="dwas"><p class="small"><b>Before the change</b> of {row.updated ? utcDay(row.updated) : ''}, as posted on {utcDay(row.was.at)}:</p>
            {#if factsLine(w, t).join(' · ') !== factsLine(r, t).join(' · ')}<p class="small muted">{factsLine(w, t).join(' · ')}</p>{/if}
            {#if w.words !== r.words || w.wrong !== r.wrong}{#each wordParts(w) as p}<p class="dwords">{p.text}</p>{:else}<p class="dwords">(no words)</p>{/each}{:else if w.waterWords === r.waterWords && w.lightWords === r.lightWords}<p class="small faint">The words are the same.</p>{/if}
            {#if w.waterWords !== r.waterWords || w.lightWords !== r.lightWords}{#each ownWords(w) as p (p.ask)}<p class="small muted">{p.ask}: {p.text}</p>{:else}<p class="small muted">(nothing said of the water or the light)</p>{/each}{/if}</div>
        {/if}
      {:else}<p class="small muted">The document could not be read.</p>{/if}
      {#if row.state === 'held' && row.held}<p class="small muted">Held because its words contain {row.held}.</p>{/if}
      {#if flagged && row.hidden}<p class="small muted">Hidden until you look: three growers with an accepted report flagged it.</p>{/if}
      {#if flagged && row.said?.length}
        <div class="said"><p class="small"><b>Why it was flagged</b>, as readers said it{row.said.length >= 20 ? ' (the last 20)' : ''}:</p>
          <ul class="small">{#each [...row.said].reverse() as x, i (i)}<li><span class="plain">{x.reason}</span> <span class="faint">· {x.day}</span></li>{/each}</ul></div>
      {/if}
      {#if downFor === row.rid}
        <div class="downform">
          <label class="field"><span>Why it is taken down <span class="faint">(its author is shown this)</span></span><select id="down-reason" bind:value={downReason}>{#each REASONS as x}<option value={x}>{x}</option>{/each}</select></label>
          <div class="actions"><button class="btn" type="button" onclick={() => (downFor = null)}>Cancel</button><button class="btn danger" type="button" disabled={busy} onclick={() => act('take-down', { rid: row.rid, reason: downReason })}>Take it down</button></div>
        </div>
      {:else}
        <div class="dbtns">
          {#if flagged}<button class="btn pri" type="button" disabled={busy} onclick={() => act('keep', { rid: row.rid })}>Keep</button>
          {:else if row.state !== 'live'}<button class="btn pri" type="button" disabled={busy} onclick={() => act('accept', { rid: row.rid })}>Accept</button>
          {:else if photoWaits(row)}<button class="btn pri" type="button" disabled={busy} onclick={() => act('photo-accept', { rid: row.rid })}>Accept the photograph</button>
            <button class="btn" type="button" disabled={busy} onclick={() => act('photo-down', { rid: row.rid })}>Take the photograph down</button>{/if}
          <button class="btn" type="button" onclick={() => { downFor = row.rid; downReason = REASONS[0]; }}>{photoWaits(row) && !flagged ? 'Take the report down…' : 'Take down…'}</button>
        </div>
        {#if row.grower?.state === 'new' && !flagged}<p class="faint small">Accepting lets this grower's later reports appear at once.</p>{/if}
        {#if row.photo === 'waiting' && row.grower && !row.grower.trustPhotos && (row.grower.photosOk ?? 0) >= TRUST_OFFER_AFTER}<p class="small" id="trust-offer-{row.rid}">{row.grower.photosOk} of this grower's photographs accepted. <button class="linkish" type="button" disabled={busy} onclick={() => act('trust-photos', { gid: row.gid })}>Trust the next ones</button></p>{/if}
      {/if}
    </article>
  {/snippet}

  {#if !data}<p class="faint">Reading the desk…</p>
  {:else if tab === 'waiting'}
    {#each data.names ?? [] as g (g.id)}
      <article class="deskcard" id="name-{g.id}">
        <div class="dhead"><span class="pill b">A new name</span><span class="faint small">grower since {g.first}</span></div>
        <p class="small"><b>{g.name}</b> asks to sign as <b class="plain">{g.pending}</b>{g.pendingSame ? ", which reads as another accepted grower's name" : g.guideName ? ", which reads as a guide's author" : ''}. An accepted grower's new name waits for you, since their reports appear unread. Their cards keep "{g.name}" until you decide.</p>
        <div class="dbtns"><button class="btn" type="button" disabled={busy} onclick={() => act('name-accept', { gid: g.id })}>Accept the name</button><button class="btn pri" type="button" disabled={busy} onclick={() => act('name-refuse', { gid: g.id })}>Keep "{g.name}"</button></div>
      </article>
    {/each}
    {#if data.waiting.length}<p class="faint small" id="desk-keys">Keys: j and k for the next and the previous card, a to accept the one in hand.</p>{/if}
    {#each data.waiting as row, i (row.rid)}{@render card(row, false, i)}{:else}{#if !data.names?.length}<p class="empty">Nothing waits.</p>{/if}{/each}
    {@render pager('wpage', data.waitingPage)}
  {:else if tab === 'since'}
    <!-- Round 193 (65.13): what went live or changed without being read, since the editor last marked this read. -->
    <p class="small muted" id="desk-seen">{data.seen ? `Since you marked this read on ${utcDay(data.seen)} at ${data.seen.slice(11, 16)} UTC` : 'Everything live, since you have not marked this read yet'}: an accepted grower's reports and changes, which appear unread.</p>
    {#each data.renames ?? [] as l (l.at + (l.gid ?? ''))}<p class="small" data-rename={l.gid}>Renamed: "{l.from}" to "{l.to}" · {utcDay(l.at)}</p>{/each}
    {#each data.since ?? [] as row, i (row.rid)}{@render card(row, false, i)}{:else}{#if !data.renames?.length}<p class="empty">Nothing new since you last looked.</p>{/if}{/each}
    {@render pager('spage', data.sincePage)}
    {#if (data.sincePage?.total ?? 0) + (data.renames?.length ?? 0) > 0}<p><button class="btn" type="button" id="desk-mark-seen" disabled={busy} onclick={markSeen}>Mark all as read</button></p>{/if}
  {:else if tab === 'flagged'}
    {#each data.flagged as row, i (row.rid)}{@render card(row, true, i)}{:else}<p class="empty">Nothing is flagged.</p>{/each}
    {@render pager('fpage', data.flaggedPage)}
  {:else if tab === 'problems'}
    <!-- Round 145: what readers reported with a page, not yet checked first. A lead: nothing here changes a figure; the
         editor checks it against the source and says what was found, which goes to the log (and, by hand, to
         corrections.json where something was wrong). -->
    {#each data.problems as p (p.id)}
      <article class="deskcard" id="problem-{p.id}">
        <div class="dhead"><span class="pill" class:b={p.state === 'new'} class:a={p.state !== 'new'}>{p.state === 'new' ? 'Not yet checked' : `Checked ${p.checked ? utcDay(p.checked) : ''}`}</span><span class="faint small">{PART_WORDS[p.part] ?? p.part} · {ago(p.at)}</span></div>
        <p class="small"><a href="/species/{p.slug}">/species/{p.slug}</a></p>
        <p class="dwords">{p.what}</p>
        {#if p.photo}
          <!-- Round 185: the photograph the reader picked from the page's list, its source and id as the hand list keys
               it; its source's page worked out from them by rule; the line to finish (why, day) and file if it holds. -->
          {@const ph = p.photo}{@const link = problemPhotoLink(ph)}
          <p class="small" id="problem-photo-{p.id}">The photograph, as the page listed it: {PHOTO_SOURCE_WORDS[ph.src]} <span class="mono">{ph.id}</span>{#if link}{' '}· <a href={link} rel="noopener noreferrer">its page at the source</a>{/if}</p>
          <p class="small muted">For the hand list, if it holds (add why and the day): <code class="handline">{handListLine(ph, p.slug)}</code></p>
        {/if}
        {#if p.where}<p class="small muted">Where they read otherwise, as they wrote it: <span class="plain">{p.where}</span></p>{/if}
        {#if p.state === 'checked'}<p class="small muted">Found: {p.note}</p>
        {:else if checkFor === p.id}
          <div class="downform"><label class="field"><span>What was found and done</span><input id="check-note" maxlength="300" bind:value={checkNote} placeholder="e.g. the source's error, reported to GBIF" /></label>
          <div class="actions"><button class="btn" type="button" onclick={() => (checkFor = null)}>Cancel</button><button class="btn pri" type="button" disabled={busy} onclick={() => checked(p.id)}>Mark checked</button></div></div>
        {:else}<div class="dbtns"><button class="btn pri" type="button" onclick={() => { checkFor = p.id; checkNote = ''; }}>Checked…</button></div>{/if}
      </article>
    {:else}<p class="empty">No problem reported.</p>{/each}
  {:else if tab === 'growers'}
    <form class="gsearch" onsubmit={(e) => { e.preventDefault(); void load(); }}><label class="field"><span>Find a grower by name</span><input id="desk-q" type="search" bind:value={q} /></label><button class="btn" type="submit">Find</button></form>
    {#each data.growers as g (g.id)}
      <div class="growerrow" id="grower-{g.id}">
        <div><b>{g.name}</b>{#if g.pending} <span class="small bad">· asks to sign as "{g.pending}" (in Waiting)</span>{/if}{#if g.sameName} <span class="small bad">· the same name as another accepted grower</span>{/if}{#if g.guideName} <span class="small bad">· the same name as a guide's author</span>{/if} <span class="faint small">· {g.state} · since {g.first}{g.recognised ? ` · Recognised ${g.recognised}` : ''}{g.trustPhotos ? ' · photographs trusted' : ''}{data.tallies?.[g.id]?.total ? ` · marked helpful ${data.tallies[g.id].total} times by ${data.tallies[g.id].readers} reader${data.tallies[g.id].readers === 1 ? '' : 's'}` : ''}</span></div>
        <div class="gbtns">
          {#if g.state === 'held'}<button class="btn small" type="button" onclick={() => act('unhold', { gid: g.id })}>Undo hold</button>{:else if g.state !== 'blocked'}<button class="btn small" type="button" onclick={() => act('hold', { gid: g.id })}>Hold</button>{/if}
          {#if g.state === 'blocked'}<button class="btn small" type="button" onclick={() => act('unblock', { gid: g.id })}>Unblock</button>{:else}<button class="btn small" type="button" id="block-{g.id}" onclick={() => { allFor = { gid: g.id, block: true }; allReason = REASONS[0]; }}>Block…</button>{/if}
          <button class="btn small" type="button" id="all-down-{g.id}" onclick={() => { allFor = { gid: g.id, block: false }; allReason = REASONS[0]; }}>Take down all…</button>
          <button class="btn small" type="button" onclick={() => act(g.trustPhotos ? 'untrust-photos' : 'trust-photos', { gid: g.id })}>{g.trustPhotos ? 'Stop trusting photographs' : 'Trust photographs'}</button>
          <button class="btn small" type="button" onclick={() => act(g.recognised ? 'unrecognise' : 'recognise', { gid: g.id })}>{g.recognised ? 'No longer known to the editor' : 'Mark as known to the editor'}</button>
        </div>
        {#if allFor?.gid === g.id}
          <!-- Round 193 (65.6): Block took the grower's posts and left their live reports up; it now offers to take them down. -->
          <div class="downform" id="all-form-{g.id}">
            <label class="field"><span>{allFor.block ? 'Block, and take down every report of theirs that waits or is live? ' : 'Take down every report of theirs that waits or is live, '}for this reason <span class="faint">(they are shown it)</span></span><select id="all-reason" bind:value={allReason}>{#each REASONS as x}<option value={x}>{x}</option>{/each}</select></label>
            <div class="actions"><button class="btn" type="button" onclick={() => (allFor = null)}>Cancel</button>
              {#if allFor.block}<button class="btn" type="button" id="block-only" disabled={busy} onclick={() => act('block', { gid: g.id })}>Block only</button>{/if}
              <button class="btn danger" type="button" id="all-down-go" disabled={busy} onclick={() => takeDownAll(g.id, allFor!.block)}>{allFor.block ? 'Block and take them down' : 'Take them all down'}</button></div>
          </div>
        {/if}
      </div>
    {:else}<p class="empty">No grower {q ? 'by that name' : 'yet'}.</p>{/each}
    {#if (data.growersTotal ?? 0) > data.growers.length}<p class="small faint" id="desk-growers-more">The first {data.growers.length} of {data.growersTotal?.toLocaleString('en-GB')}; find one by name.</p>{/if}
  {:else}
    <ul class="desklog">{#each data.log as l (l.at + l.act + (l.rid ?? l.gid ?? ''))}<li data-at={l.at}><span class="mono small">{l.at.slice(0, 16).replace('T', ' ')}</span> {l.act}{l.rid ? ` · report ${l.rid}` : ''}{l.pid ? ` · problem ${l.pid}` : ''}{l.gid ? ` · grower ${l.gid}` : ''}{l.from != null ? ` · "${l.from}" to "${l.to}"` : ''}{l.n != null ? ` · ${l.n} report${l.n === 1 ? '' : 's'}` : ''}{l.reason ? ` · ${l.reason}` : ''}</li>{:else}<li class="faint">Nothing done yet.</li>{/each}</ul>
  {/if}
  <p class="small"><button class="linkish" type="button" onclick={() => { keepDeskPassphrase(null); held = null; data = null; }}>Forget the key on this device</button></p>
{/if}

<style>
  .handline { display: block; overflow-wrap: anywhere; user-select: all; font-size: 12px; }
  .deskopen { display: grid; gap: 10px; max-width: 28rem; }
  .desktabs { margin: 8px 0 16px; }
  .deskcard { border: 1px solid var(--rule); border-radius: var(--r-sm); padding: 14px 16px; margin: 0 0 14px; display: grid; gap: 8px; }
  .deskcard.loss { border-left: 4px solid var(--bad); }
  .deskcard.cur { outline: 2px solid var(--accent); outline-offset: 2px; }
  .deskcard:focus { outline: 2px solid var(--accent); outline-offset: 2px; }
  .dwas { border-left: 3px dashed var(--rule); padding-left: 10px; display: grid; gap: 4px; }
  .dbasis { font-weight: 600; }
  .dpager { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
  .dhead { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 6px; align-items: center; }
  .deskcard h3 { margin: 0; font-size: var(--fs-md, 1.1rem); line-height: 1.3; }
  .deskcard p { margin: 0; }
  .dwords { white-space: pre-wrap; overflow-wrap: anywhere; border-left: 3px solid var(--rule); padding-left: 10px; }
  .dphoto { max-width: 100%; max-height: 22rem; border-radius: var(--r-sm); object-fit: contain; background: var(--sunk); }
  .dbtns, .gbtns, .actions { display: flex; flex-wrap: wrap; gap: 8px; }
  .said ul { margin: 4px 0 0; padding-left: 1.2em; }
  .said .plain, .deskcard .plain { overflow-wrap: anywhere; }
  .dbtns .btn { flex: 1 1 10rem; }
  .downform { display: grid; gap: 8px; }
  .growerrow { display: grid; gap: 6px; padding: 10px 0; border-bottom: 1px solid var(--rule); }
  .gsearch { display: flex; flex-wrap: wrap; align-items: end; gap: 8px; margin-bottom: 10px; }
  .desklog { padding-left: 1.1em; }
  .plain { overflow-wrap: anywhere; }
  .linkish { min-height: 32px; }
</style>
