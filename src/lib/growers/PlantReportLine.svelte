<script lang="ts">
  /**
   * The state of a plant's or batch's grower's report, said on its page in words (round 142; GROWERS round 38), with
   * "Change it" and "Withdraw it". The report's address is kept with the record (`report-<id>`, a setting record); its
   * state is the server's, read when the page opens, so an editor's act shows the next time the app is opened. No
   * notification is ever sent.
   */
  import { collection } from '$lib/db/collection.svelte';
  import { myReports, withdrawReport } from './client';
  import { toast } from '$lib/ui/toast.svelte';

  let { id, href }: { id: string; href: string } = $props();
  const kept = $derived(collection.settingRecord(`report-${id}`));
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
    {/if}
  </p>
{:else if rid && at === 'unread'}
  <p class="small faint reportline">Your grower's report's state could not be read just now.</p>
{:else if !rid && collection.ready}
  <!-- Round 162 (the look hand-off's 56): the door, one visible row; the menu's entry stays. Nothing is sent until a report is written. -->
  <p class="small reportline none" id="report-none"><b>Grower's report:</b> none yet · <a href={href}>Write one</a></p>
{/if}

<style>
  .reportline { margin: 8px 0; padding: 8px 12px; border-left: 3px solid var(--accent); background: var(--accent-soft); border-radius: 0 var(--r-sm) var(--r-sm) 0; }
  .reportline.none { border-left-color: var(--rule); background: none; }
  .linkish { border: 0; background: none; padding: 0; font: inherit; color: var(--link, var(--accent)); cursor: pointer; text-decoration: underline; text-underline-offset: 3px; }
</style>
