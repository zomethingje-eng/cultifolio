<script lang="ts">
  /**
   * The state of a plant's or batch's grower's report, said on its page in words (round 142; GROWERS round 38), with
   * "Change it" and "Withdraw it". The report's address is kept with the record (`report-<id>`, a setting record); its
   * state is the server's, read when the page opens, so an editor's act shows the next time the app is opened. No
   * notification is ever sent.
   *
   * Round 189 (the review hand-off's 65.3, 65.7, 65.16): `href` is the report's address with no kind; "Change it" opens
   * the kind the report kept is, so a dead plant's growing report can be changed, and a new one is a loss report where
   * `loss`. A form left part-written says so ("a draft is kept · Go on with it"). The bare "none yet · Write one" row
   * is not shown while the loss offer asks the same thing.
   */
  import { collection } from '$lib/db/open';
  import { SLIP, sentBack } from './slip';
  import { SEEN, seenOf } from './news';
  import { myReports, withdrawReport } from './client';
  import { toast } from '$lib/ui/toast.svelte';
  import { lossAnswered } from './moments';

  let { id, href: base, loss = false }: { id: string; href: string; loss?: boolean } = $props();
  const kept = $derived(collection.settingRecord(`report-${id}`));
  /** The kind the posted report is, else the kind a new one would be. */
  const kindOf = $derived(kept?.reportKind === 'growing' || kept?.reportKind === 'loss' ? kept.reportKind : loss ? 'loss' : 'growing');
  const href = $derived(`${base}?kind=${kindOf}`);
  const draftKind = $derived((['loss', 'growing'] as const).find((k) => { const f = collection.settingRecord(`reportdraft-${id}-${k}`)?.form; return !!f && typeof f === 'object'; }) ?? null);
  const lossAsked = $derived(loss && !lossAnswered(kept));
  const rid = $derived(typeof kept?.rid === 'string' ? kept.rid : null);
  let at = $state<{ state: string; reason: string | null; photo: string | null } | null | 'unread'>(null);
  let confirm = $state(false);

  async function read() {
    if (!rid) return;
    const r = await myReports().catch(() => null);
    const x = r?.body.reports?.find((y) => y.rid === rid);
    at = x ? { state: x.state, reason: x.reason, photo: x.photo } : r ? null : 'unread';
  }
  // Read once the collection has given the report's address, and again whenever it changes (a new post, a change).
  $effect(() => { if (rid) void read(); });

  const words: Record<string, string> = {
    waiting: 'Your grower\'s report waits for the editor: only you can see it.',
    held: 'Your grower\'s report waits for the editor, as its words hold an address or a number.',
    live: 'Your grower\'s report is on the species page.',
    down: 'Your grower\'s report was taken down by the editor',
    withdrawn: 'You withdrew your grower\'s report.'
  };
  async function withdraw() {
    if (!rid) return;
    const r = await withdrawReport(rid).catch(() => null);
    confirm = false;
    if (!r || r.status !== 200) { toast.show(r?.body.error ?? 'Not withdrawn: no connection.'); return; }
    toast.show('Withdrawn: its address now says so.');
    // Design's reply 30: the line of news no longer says it is with the editor.
    void collection.put('setting', SEEN, { states: { ...seenOf(collection.settingRecord(SEEN)), [rid]: 'withdrawn' } }).catch(() => { /* the next visit's answer says it */ });
    await read();
  }
</script>

{#if rid && at && at !== 'unread'}
  <p class="small reportline" id="report-state">
    {words[at.state] ?? 'Your grower\'s report.'}{at.state === 'down' && at.reason ? `: ${at.reason}.` : ''}{at.state === 'live' && at.photo === 'waiting' ? ' Its photograph waits to be looked at.' : ''}
    {#if at.state !== 'withdrawn' && at.state !== 'down'}
      <a href={href}>Change it</a> ·
      {#if confirm}<button class="linkish" type="button" id="report-withdraw-yes" onclick={withdraw}>Withdraw it? Press again</button>{:else}<button class="linkish" type="button" id="report-withdraw" onclick={() => (confirm = true)}>Withdraw it</button>{/if}
    {:else if at.state === 'withdrawn'}
      <a href={href}>Write it again</a>
    {:else if sentBack(at.reason)}
      <!-- Round 193 (65.14): a slip the editor sent back is the author's to correct; posted again, it waits to be read. -->
      <a href={href} id="report-correct">{at.reason === SLIP ? 'Correct it' : 'Add to it'}</a>
    {/if}
  </p>
{:else if rid && at === 'unread'}
  <p class="small faint reportline">Your grower's report's state could not be read just now.</p>
{:else if !rid && collection.ready && draftKind}
  <p class="small reportline none" id="report-draft"><b>Grower's report:</b> a draft is kept · <a href="{base}?kind={draftKind}">Go on with it</a></p>
{:else if !rid && collection.ready && !lossAsked}
  <!-- Round 162 (the look hand-off's 56): the door, one visible row; the menu's entry stays. Nothing is sent until a report is written. -->
  <p class="small reportline none" id="report-none"><b>Grower's report:</b> none yet · <a href={href}>Write one</a></p>
{/if}

<style>
  .reportline { margin: 8px 0; padding: 8px 12px; border-left: 3px solid var(--accent); background: var(--accent-soft); border-radius: 0 var(--r-sm) var(--r-sm) 0; }
  .reportline.none { border-left-color: var(--rule); background: none; }
</style>
