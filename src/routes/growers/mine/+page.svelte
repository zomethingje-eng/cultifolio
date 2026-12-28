<script lang="ts">
  /**
   * My reports (round 191; the review hand-off's 65.12): every report this device's grower's key has posted, by state,
   * with the name it is signed with, Change and Withdraw. Read from the server with the key's token, on this device only:
   * nothing is listed for a device without a key, and a list that could not be read is said so, never "none" (rule 2).
   * Change opens the record's report where this device holds the record, or the report from memory by its draft (kept
   * with the collection since this round, so it syncs and is in the backup); else it says where it can be changed.
   */
  import PageHead from '$lib/ui/PageHead.svelte';
  import { collection } from '$lib/db/open';
  import { myReports, withdrawReport } from '$lib/growers/client';
  import { SLIP, sentBack } from '$lib/growers/slip';
  import { SEEN, answered, seenOf } from '$lib/growers/news';
  import { utcDay, shareTitle } from '$lib/growers/card';
  import { toast } from '$lib/ui/toast.svelte';
  import type { Report } from '$lib/growers/report';

  type Mine = { rid: string; key: string; state: string; photo: string | null; reason: string | null; posted: string; updated: string | null; report: Report | null };
  let list = $state<Mine[] | null | 'unread' | 'nokey'>(null);
  let confirm = $state<string | null>(null);
  /** The name the server holds, a new one waiting for the editor and the last one refused (round 244). */
  let held = $state<{ name: string; pending: string | null; refused: string | null } | null>(null);
  async function read() {
    if (!collection.grower?.key) { list = 'nokey'; return; }
    const r = await myReports().catch(() => null);
    const g = r?.status === 200 ? r.body.grower : undefined;
    held = g?.name ? { name: g.name, pending: g.pending ?? null, refused: g.refused ?? null } : null;
    list = r?.status === 200 && Array.isArray(r.body.reports) ? (r.body.reports as Mine[]).sort((a, b) => ((a.updated ?? a.posted) < (b.updated ?? b.posted) ? 1 : -1)) : 'unread';
    // Round 424: each state is said here, so the line of news on My plants and Growers does not say it again.
    if (Array.isArray(list) && list.length) {
      // Round 431: but for one sent back or taken down, which it says until it is put away there.
      const rec = collection.settingRecord(SEEN), said = seenOf(rec), next = answered(list, rec);
      if (next || list.some((m) => said[m.rid] !== m.state)) void collection.put('setting', SEEN, { ...(next ? { names: next.names, back: next.back } : {}), states: { ...said, ...next?.states, ...Object.fromEntries(list.map((m) => [m.rid, m.state])) } }).catch(() => { /* not kept: the line says it once more */ });
    }
  }
  let asked = false;
  $effect(() => { if (collection.ready && !asked) { asked = true; void read(); } });

  const STATE: Record<string, string> = { waiting: 'Waits for the editor; only you can see it', held: 'Waits for the editor: its words hold an address or a number', live: 'On the species page', down: 'Taken down by the editor', withdrawn: 'Withdrawn by you' };
  /** Round 436: of a live report, its photograph where readers do not see it: the two are looked at apart. */
  const PHOTO: Record<string, string> = { waiting: '; its photograph waits to be looked at', down: ', without its photograph, which the editor did not accept' };
  /** Where this device can change a report: the plant's or batch's form, or the one from memory by its draft. */
  function changeHref(m: Mine): string | null {
    for (const s of collection.settingsWith('report-')) {
      if (s.rid !== m.rid) continue;
      const id = s.id.slice('report-'.length);
      const kind = s.reportKind === 'loss' ? 'loss' : 'growing';
      if (id.startsWith('mem-')) { const sp = s.species as { slug?: string } | undefined; return sp?.slug && typeof s.draft === 'string' ? `/growers/write?species=${encodeURIComponent(sp.slug)}&draft=${encodeURIComponent(s.draft)}` : null; }
      if (collection.accession(id)) return `/plants/${encodeURIComponent(id)}/report?kind=${kind}`;
      if (collection.sowing(id)) return `/propagation/${encodeURIComponent(id)}/report?kind=${kind}`;
    }
    return null;
  }
  async function withdraw(rid: string) {
    const r = await withdrawReport(rid).catch(() => null);
    confirm = null;
    if (!r || r.status !== 200) { toast.show(r?.body.error ?? 'Not withdrawn: no connection.'); return; }
    toast.show('Withdrawn: its address now says so.');
    await read();
  }
</script>

<svelte:head><title>My reports · Cultifolio</title><meta name="robots" content="noindex" /></svelte:head>
<p class="small"><a href="/growers">‹ Growers</a></p>
<PageHead title="My reports" sub="Every grower's report this device's key has posted, read from the server for you alone." />
{#if list === null}
  <p class="faint">Reading your reports…</p>
{:else if list === 'nokey'}
  <p class="empty" id="mine-nokey">This device holds no grower's key, so it has posted no report. A key is made with your first report, kept with your collection, in your backup and synced: a device that syncs with the one you posted from lists them here.</p>
{:else if list === 'unread'}
  <p class="empty" id="mine-unread">Your reports could not be read just now. They are asked again when you open this page.</p>
{:else if !list.length}
  <p class="empty" id="mine-none">No report posted with this key yet. <a href="/growers#growers-write" class="hit">Write one ›</a></p>
{:else}
  {#if held}
    <p class="small" id="mine-name">Signed <b>{held.name}</b>.{#if held.pending} <span id="mine-name-waits">Your new name, <b>{held.pending}</b>, waits for the editor.</span>{:else if held.refused && collection.grower?.name === held.refused} <span id="mine-name-refused">The editor did not take the name <b>{held.refused}</b>; your reports are signed as above.</span>{/if}</p>
  {:else if collection.grower?.name}<p class="small" id="mine-name">Signed <b>{collection.grower.name}</b>.</p>{/if}
  <ul class="mine" id="mine-list">
    {#each list as m (m.rid)}
      {@const ch = m.state === 'down' && !sentBack(m.reason) ? null : changeHref(m)}
      <li data-rid={m.rid}>
        <a class="mt" href="/growers/report/{m.rid}">{m.report ? shareTitle(m.report) : 'A report'}</a>
        <span class="small">{STATE[m.state] ?? m.state}{m.state === 'live' ? PHOTO[m.photo ?? ''] ?? '' : ''}{m.state === 'down' && m.reason ? `: ${m.reason}` : ''} · posted {utcDay(m.posted)}{m.updated ? ` · changed ${utcDay(m.updated)}` : ''}{m.report?.basis === 'memory' ? ' · from memory' : ''}</span>
        {#if m.state === 'down' && sentBack(m.reason) && ch}
          <span class="small acts"><a href={ch} id="mine-correct-{m.rid}">{m.reason === SLIP ? 'Correct it' : 'Add to it'}</a> <span class="faint">posted again, it waits to be read</span></span>
        {:else if m.state !== 'down'}
          <span class="small acts">
            {#if ch}<a href={ch}>{m.state === 'withdrawn' ? 'Write it again' : 'Change it'}</a>{:else}<span class="faint">Changed from the device that holds its record</span>{/if}
            {#if m.state !== 'withdrawn'} · {#if confirm === m.rid}<button class="linkish" type="button" onclick={() => withdraw(m.rid)}>Withdraw it? Press again</button>{:else}<button class="linkish" type="button" onclick={() => (confirm = m.rid)}>Withdraw it</button>{/if}{/if}
          </span>
        {/if}
      </li>
    {/each}
  </ul>
{/if}

<style>
  .mine { list-style: none; padding: 0; display: grid; gap: 12px; }
  .mine li { display: grid; gap: 2px; border-bottom: 1px solid var(--rule); padding-bottom: 10px; }
  .mt { font-weight: 600; }
</style>
