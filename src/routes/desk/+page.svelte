<script lang="ts">
  /**
   * The editor's desk (round 140; GROWERS round 35 d): a page for the owner alone. Opened with the editor's passphrase,
   * asked once and kept on this device (`cultifolio.desk`), compared on the Worker with the hash the owner set there.
   * Waiting: first reports, photographs and held reports, each with Accept and Take down…. Flagged: what was flagged, by
   * how many, with Keep and Take down…. Growers: found by name; hold, block, trust photographs, mark Recognised, and undo
   * each. Problems (round 145): what readers reported with a species page, each marked checked with what was found.
   * Every act goes to the desk's log with its day and its reason.
   *
   * Round 169 (the review hand-off's round 61): opened with a generated editor's key, not a passphrase
   * (`scripts/desk-key.ts`); a withdrawn or taken-down report is not in Waiting; a flag's reason is shown on its card, those
   * about a person or abusive first; a rename that reads as another accepted grower's name waits here; the day's wrong
   * keys are counted at the top; the page has a title and is sent noindex.
   */
  import { onMount } from 'svelte';
  import PageHead from '$lib/ui/PageHead.svelte';
  import { setCrumb } from '$lib/ui/crumb.svelte';
  import { desk, deskPassphrase, keepDeskPassphrase } from '$lib/growers/client';
  import { cardTitle, factsLine, mediumWords, causeWords, kindTag, utcDay } from '$lib/growers/card';
  import { units } from '$lib/ui/units.svelte';
  import { temp } from '$core/units';
  import type { Report } from '$lib/growers/report';

  $effect(() => {
    setCrumb([{ label: 'Settings', href: '/settings' }, { label: "The editor's desk" }]);
    return () => setCrumb([]);
  });

  const REASONS = ['not first-hand', 'selling something', 'about a person', 'abusive', 'not about this plant', 'a copyright complaint'] as const;
  type Row = { rid: string; gid: string; key: string; state: string; photo: string | null; held: string | null; flags: string[]; flagsOther: number; hidden: boolean; posted: string; updated: string | null; said?: Array<{ reason: string; day: string }>; grower: { id: string; name: string; state: string; recognised: string | null; sameName?: boolean } | null; doc: Report | null };
  type GrowerRow = { id: string; name: string; first: string; state: string; trustPhotos: boolean; recognised: string | null; pending?: string | null; sameName?: boolean };
  type Log = { at: string; act: string; rid?: string; gid?: string; reason?: string; pid?: string; from?: string; to?: string };
  /** Round 145 (GROWERS 44 b): a problem a reader reported with a species page; a lead, checked against its source. */
  type ProblemRow = { id: string; slug: string; part: string; what: string; where: string; at: string; state: 'new' | 'checked'; note?: string; checked?: string };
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
  let tab = $state<'waiting' | 'flagged' | 'problems' | 'growers' | 'log'>('waiting');
  let data = $state<{ tallies?: Record<string, { total: number; readers: number }>; problems: ProblemRow[]; waiting: Row[]; flagged: Row[]; growers: GrowerRow[]; names?: GrowerRow[]; wrongKeys?: number; log: Log[] } | null>(null);
  let q = $state('');
  let downFor = $state<string | null>(null);
  let downReason = $state<string>(REASONS[0]);
  const photos = $state<Record<string, string>>({});

  const ago = (iso: string) => {
    const h = Math.round((Date.now() - Date.parse(iso)) / 3_600_000);
    return h < 1 ? 'just now' : h < 48 ? `${h} h ago` : `${Math.round(h / 24)} d ago`;
  };
  const t = (c: number) => temp(c, units.current, 1);

  async function load(p = held) {
    if (!p) return;
    busy = true;
    const r = await desk<{ tallies?: Record<string, { total: number; readers: number }>; problems: ProblemRow[]; waiting: Row[]; flagged: Row[]; growers: GrowerRow[]; names?: GrowerRow[]; wrongKeys?: number; log: Log[]; error?: string }>({ op: 'list', q }, p).catch(() => ({ status: 0, body: { error: 'No connection: the desk could not be read.' } as never }));
    busy = false;
    if (r.status === 403) { msg = 'That is not the editor\'s key. A passphrase from before 3 December 2026 no longer opens the desk: make a key with scripts/desk-key.ts.'; keepDeskPassphrase(null); held = null; return; }
    if (r.status === 429) { msg = 'Too many wrong keys from this address in the last hour. The desk opens again within the hour.'; keepDeskPassphrase(null); held = null; return; }
    if (r.status !== 200) { msg = (r.body as { error?: string }).error ?? `The desk answered ${r.status}.`; return; }
    msg = '';
    held = p;
    keepDeskPassphrase(p);
    data = r.body;
    for (const row of [...data.waiting, ...data.flagged]) if (row.photo && !photos[row.rid]) void fetchDeskPhoto(row.rid);
  }
  async function fetchDeskPhoto(rid: string) {
    const r = await fetch('/api/growers/desk', { method: 'POST', headers: { 'content-type': 'application/json', 'x-editor-key': held ?? '' }, body: JSON.stringify({ op: 'photo', rid }) });
    if (r.ok) photos[rid] = URL.createObjectURL(await r.blob());
  }
  async function act(act: string, o: { rid?: string; gid?: string; reason?: string }) {
    busy = true;
    const r = await desk<{ ok?: boolean; error?: string; why?: string }>({ op: 'act', act, ...o }, held);
    busy = false;
    if (!r.body.ok) { msg = r.body.error ?? r.body.why ?? 'Not done.'; return; }
    downFor = null;
    await load();
  }
  function open(e: SubmitEvent) {
    e.preventDefault();
    if (pass.trim()) void load(pass.trim());
  }
  onMount(() => { held = deskPassphrase(); if (held) void load(held); });
</script>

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
  {#if data?.wrongKeys}<p class="small muted" id="desk-wrong-keys">Wrong keys tried at the desk today (UTC): {data.wrongKeys}. Each address is refused after five in an hour.</p>{/if}
  <div class="seg desktabs" role="tablist" aria-label="The desk">
    <button type="button" role="tab" id="desk-tab-waiting" aria-selected={tab === 'waiting'} class:on={tab === 'waiting'} onclick={() => (tab = 'waiting')}>Waiting · {data ? data.waiting.length + (data.names?.length ?? 0) : '…'}</button>
    <button type="button" role="tab" id="desk-tab-flagged" aria-selected={tab === 'flagged'} class:on={tab === 'flagged'} onclick={() => (tab = 'flagged')}>Flagged · {data?.flagged.length ?? '…'}</button>
    <button type="button" role="tab" id="desk-tab-problems" aria-selected={tab === 'problems'} class:on={tab === 'problems'} onclick={() => (tab = 'problems')}>Problems · {data?.problems.filter((x) => x.state === 'new').length ?? '…'}</button>
    <button type="button" role="tab" id="desk-tab-growers" aria-selected={tab === 'growers'} class:on={tab === 'growers'} onclick={() => (tab = 'growers')}>Growers</button>
    <button type="button" role="tab" id="desk-tab-log" aria-selected={tab === 'log'} class:on={tab === 'log'} onclick={() => (tab = 'log')}>Log</button>
  </div>

  {#snippet card(row: Row, flagged: boolean)}
    {@const r = row.doc}
    <article class="deskcard" class:loss={r?.kind === 'loss'} id="desk-{row.rid}">
      <div class="dhead">
        <span class="pill" class:b={row.state === 'held' || flagged} class:a={row.state !== 'held' && !flagged}>{row.state === 'held' ? `Held: ${row.held ?? 'its words'}` : flagged ? `Flagged · ${row.flags.length + row.flagsOther}` : row.state === 'live' && row.photo === 'waiting' ? 'Photograph' : r ? kindTag(r) : 'Report'}</span>
        <span class="faint small">{row.grower?.state === 'new' ? 'first report' : `from ${row.grower?.name ?? 'a grower'}`} · {ago(row.updated ?? row.posted)}</span>
      </div>
      {#if row.photo && photos[row.rid]}{@const objectUrl = photos[row.rid]}<img class="dphoto" src={objectUrl} alt="The photograph posted with this report" />{/if}
      {#if r}
        {@const ti = cardTitle(r)}
        <h3><i>{ti.name}</i>{ti.rest ? `, ${ti.rest}` : ''}</h3>
        <p class="small"><b>{row.grower?.name ?? 'A grower'}</b>{row.grower?.state === 'new' ? ' · new grower' : ''} · {r.setting} · {r.hemisphere}ern hemisphere</p>
        {#if row.grower?.sameName}<p class="small bad">This name reads as another accepted grower's.</p>{/if}
        {#if factsLine(r, t).length}<p class="small muted">{factsLine(r, t).join(' · ')}</p>{/if}
        {#if mediumWords(r)}<p class="small muted">Medium: {mediumWords(r)}</p>{/if}
        {#if causeWords(r)}<p class="small muted">Cause: {causeWords(r)}</p>{/if}
        {#if r.words}<p class="dwords">{r.words}</p>{/if}
        {#if r.photo?.caption}<p class="small muted">Photograph: {r.photo.caption}</p>{/if}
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
          {:else}<button class="btn pri" type="button" disabled={busy} onclick={() => act('photo-accept', { rid: row.rid })}>Accept the photograph</button>{/if}
          <button class="btn" type="button" onclick={() => { downFor = row.rid; downReason = REASONS[0]; }}>{row.state === 'live' && row.photo === 'waiting' && !flagged ? 'Take the photograph down…' : 'Take down…'}</button>
        </div>
        {#if row.grower?.state === 'new' && !flagged}<p class="faint small">Accepting lets this grower's later reports appear at once.</p>{/if}
      {/if}
    </article>
  {/snippet}

  {#if !data}<p class="faint">Reading the desk…</p>
  {:else if tab === 'waiting'}
    {#each data.names ?? [] as g (g.id)}
      <article class="deskcard" id="name-{g.id}">
        <div class="dhead"><span class="pill b">A new name</span><span class="faint small">grower since {g.first}</span></div>
        <p class="small"><b>{g.name}</b> asks to sign as <b class="plain">{g.pending}</b>, which reads as another accepted grower's name. Their cards keep "{g.name}" until you decide.</p>
        <div class="dbtns"><button class="btn" type="button" disabled={busy} onclick={() => act('name-accept', { gid: g.id })}>Accept the name</button><button class="btn pri" type="button" disabled={busy} onclick={() => act('name-refuse', { gid: g.id })}>Keep "{g.name}"</button></div>
      </article>
    {/each}
    {#each data.waiting as row (row.rid)}{@render card(row, false)}{:else}{#if !data.names?.length}<p class="empty">Nothing waits.</p>{/if}{/each}
  {:else if tab === 'flagged'}
    {#each data.flagged as row (row.rid)}{@render card(row, true)}{:else}<p class="empty">Nothing is flagged.</p>{/each}
  {:else if tab === 'problems'}
    <!-- Round 145: what readers reported with a page, not yet checked first. A lead: nothing here changes a figure; the
         editor checks it against the source and says what was found, which goes to the log (and, by hand, to
         corrections.json where something was wrong). -->
    {#each data.problems as p (p.id)}
      <article class="deskcard" id="problem-{p.id}">
        <div class="dhead"><span class="pill" class:b={p.state === 'new'} class:a={p.state !== 'new'}>{p.state === 'new' ? 'Not yet checked' : `Checked ${p.checked ? utcDay(p.checked) : ''}`}</span><span class="faint small">{PART_WORDS[p.part] ?? p.part} · {ago(p.at)}</span></div>
        <p class="small"><a href="/species/{p.slug}">/species/{p.slug}</a></p>
        <p class="dwords">{p.what}</p>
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
        <div><b>{g.name}</b>{#if g.pending} <span class="small bad">· asks to sign as "{g.pending}" (in Waiting)</span>{/if}{#if g.sameName} <span class="small bad">· the same name as another accepted grower</span>{/if} <span class="faint small">· {g.state} · since {g.first}{g.recognised ? ` · Recognised ${g.recognised}` : ''}{g.trustPhotos ? ' · photographs trusted' : ''}{data.tallies?.[g.id]?.total ? ` · marked helpful ${data.tallies[g.id].total} times by ${data.tallies[g.id].readers} reader${data.tallies[g.id].readers === 1 ? '' : 's'}` : ''}</span></div>
        <div class="gbtns">
          {#if g.state === 'held'}<button class="btn small" type="button" onclick={() => act('unhold', { gid: g.id })}>Undo hold</button>{:else if g.state !== 'blocked'}<button class="btn small" type="button" onclick={() => act('hold', { gid: g.id })}>Hold</button>{/if}
          {#if g.state === 'blocked'}<button class="btn small" type="button" onclick={() => act('unblock', { gid: g.id })}>Unblock</button>{:else}<button class="btn small" type="button" onclick={() => act('block', { gid: g.id })}>Block</button>{/if}
          <button class="btn small" type="button" onclick={() => act(g.trustPhotos ? 'untrust-photos' : 'trust-photos', { gid: g.id })}>{g.trustPhotos ? 'Stop trusting photographs' : 'Trust photographs'}</button>
          <button class="btn small" type="button" onclick={() => act(g.recognised ? 'unrecognise' : 'recognise', { gid: g.id })}>{g.recognised ? 'Remove Recognised' : 'Mark Recognised'}</button>
        </div>
      </div>
    {:else}<p class="empty">No grower {q ? 'by that name' : 'yet'}.</p>{/each}
  {:else}
    <ul class="desklog">{#each data.log as l (l.at + l.act + (l.rid ?? l.gid ?? ''))}<li><span class="mono small">{l.at.slice(0, 16).replace('T', ' ')}</span> {l.act}{l.rid ? ` · report ${l.rid}` : ''}{l.pid ? ` · problem ${l.pid}` : ''}{l.gid ? ` · grower ${l.gid}` : ''}{l.from != null ? ` · "${l.from}" to "${l.to}"` : ''}{l.reason ? ` · ${l.reason}` : ''}</li>{:else}<li class="faint">Nothing done yet.</li>{/each}</ul>
  {/if}
  <p class="small"><button class="linkish" type="button" onclick={() => { keepDeskPassphrase(null); held = null; data = null; }}>Forget the key on this device</button></p>
{/if}

<style>
  .deskopen { display: grid; gap: 10px; max-width: 28rem; }
  .desktabs { margin: 8px 0 16px; }
  .deskcard { border: 1px solid var(--rule); border-radius: var(--r-sm); padding: 14px 16px; margin: 0 0 14px; display: grid; gap: 8px; }
  .deskcard.loss { border-left: 4px solid var(--bad); }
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
  .linkish { border: 0; background: none; padding: 0; font: inherit; color: var(--link, var(--accent)); cursor: pointer; text-decoration: underline; text-underline-offset: 3px; min-height: 32px; }
</style>
