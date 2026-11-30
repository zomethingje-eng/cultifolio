<script lang="ts">
  /**
   * "Report a problem" on a grower's report (round 141; GROWERS round 35 c): a reason from the list, "other" with 60
   * characters. It goes to the editor's desk. A grower with an accepted report flags with their key, and three such flags
   * hide a report until the editor looks; anyone else's reach the desk and hide nothing.
   */
  import { flagReport } from './client';

  let { rid }: { rid: string } = $props();
  const REASONS = ['not first-hand', 'selling something', 'about a person', 'abusive', 'wrong plant', 'other'] as const;
  let open = $state(false);
  let reason = $state<string>('not first-hand');
  let note = $state('');
  let msg = $state('');
  let sent = $state(false);
  let busy = $state(false);
  async function send(e: SubmitEvent) {
    e.preventDefault();
    if (reason === 'other' && !note.trim()) { msg = 'Say in a few words what is wrong.'; return; }
    busy = true;
    const r = await flagReport(rid, reason, note.trim()).catch(() => null);
    busy = false;
    if (!r) { msg = 'Not sent: no connection. Nothing was sent.'; return; }
    if (r.status !== 200) { msg = r.body.error ?? `Not sent: the server answered ${r.status}.`; return; }
    sent = true;
  }
</script>

<div class="problem" id="report-problem">
  {#if sent}
    <p class="small" role="status">Sent to the editor, who reads it against the report. Thank you.</p>
  {:else if !open}
    <button class="linkish small" type="button" onclick={() => (open = true)}>Report a problem with this report</button>
  {:else}
    <form onsubmit={send} class="pform">
      <fieldset><legend class="eyebrow">What is wrong</legend>
        {#each REASONS as r (r)}<label class="pr"><input type="radio" name="reason-{rid}" value={r} bind:group={reason} /> {r}</label>{/each}
      </fieldset>
      {#if reason === 'other'}<label class="field"><span>In a few words</span><input id="problem-note" type="text" maxlength="60" bind:value={note} /></label>{/if}
      {#if msg}<p class="bad small" role="alert">{msg}</p>{/if}
      <div class="actions"><button class="btn" type="button" onclick={() => (open = false)}>Cancel</button><button class="btn pri" type="submit" disabled={busy}>Send to the editor</button></div>
    </form>
  {/if}
</div>

<style>
  .problem { margin: 12px 0; }
  .pform { display: grid; gap: 8px; max-width: 30rem; }
  fieldset { border: 0; padding: 0; margin: 0; display: grid; gap: 4px; }
  .pr { display: flex; gap: 8px; align-items: center; min-height: 32px; }
  .actions { display: flex; gap: 8px; flex-wrap: wrap; }
  .linkish { border: 0; background: none; padding: 0; font: inherit; color: var(--link, var(--accent)); cursor: pointer; text-decoration: underline; text-underline-offset: 3px; min-height: 32px; }
</style>
