<script lang="ts">
  /**
   * Helpful (round 143; GROWERS round 40): the one mark a reader can give a report, with no opposite. Anyone may press it,
   * with no key and no name; pressed, it is filled, and pressing again takes the mark back. Once per reader: the device
   * makes a random reader's id at the first press and keeps it in the collection's record (the setting `reader`), so a
   * reader on two synced devices counts once; it is neither the grower's key nor the vault's. A grower cannot mark their
   * own report. The count is a count of presses: one person could press from several browsers, and it says nothing of
   * whether a report is right. It is in no tile and never orders a list by default.
   */
  import { untrack } from 'svelte';
  import { collection } from '$lib/db/open';
  import { toast } from '$lib/ui/toast.svelte';

  // Round 149: a guide too (`guide`, its name), marked once per reader as a report is; kept in the reader's record as `guide:<name>`.
  let { rid = null, guide = null, count, growerId }: { rid?: string | null; guide?: string | null; count: number; growerId: string | null } = $props();
  const mark = $derived(guide ? `guide:${guide}` : rid!);
  const domId = $derived(guide ? `helpful-guide-${guide}` : `helpful-${rid}`);
  let n = $state(untrack(() => count));
  let busy = $state(false);
  const reader = $derived(collection.settingRecord('reader'));
  const marked = $derived(Array.isArray(reader?.marked) ? (reader!.marked as string[]) : []);
  const on = $derived(marked.includes(mark));
  let mine = $state(false);
  // The grower's key loaded on demand (round 218: ./client and its crypto out of the species page's first download).
  $effect(() => { void import('./client').then(({ growerKeys }) => growerKeys()).then((k) => { mine = !!k && !!growerId && k.id === growerId; }); });

  const newReader = () => [...crypto.getRandomValues(new Uint8Array(20))].map((b) => 'abcdefghjkmnpqrstvwxyz23456789'[b % 30]).join('');
  async function press() {
    if (busy || mine) return;
    busy = true;
    try {
      // The reader's id is the field `who`: a record's own `id` is its name in the log (`reader`), never a field.
      let id = typeof reader?.who === 'string' ? reader.who : null;
      if (!id) { id = newReader(); await collection.put('setting', 'reader', { who: id, marked: [] }); }
      // Round 173 (the review hand-off's 64.6): the reader's random id only, never the grower's id or token; this device
      // already keeps a grower from marking their own report (`mine`, above).
      const r = await fetch('/api/growers/helpful', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...(guide ? { guide } : { rid }), reader: id, on: !on }) });
      const b = (await r.json().catch(() => ({}))) as { ok?: boolean; helpful?: number; on?: boolean; error?: string };
      if (!r.ok || !b.ok) { toast.show(b.error ?? 'Not marked: the server did not answer.'); return; }
      n = b.helpful ?? n;
      await collection.put('setting', 'reader', { marked: b.on ? [...new Set([...marked, mark])] : marked.filter((x) => x !== mark) });
    } catch {
      toast.show('Not marked: no connection.');
    } finally {
      busy = false;
    }
  }
</script>

{#if !mine}
  <button type="button" class="helpful hit" class:on aria-pressed={on} disabled={busy} onclick={press} id={domId}>
    <svg aria-hidden="true" viewBox="0 0 16 16" width="14" height="14"><path d="M5 14H2.5A1.5 1.5 0 0 1 1 12.5V8a1.5 1.5 0 0 1 1.5-1.5H5m0 7.5V6.5l3-5.5a2 2 0 0 1 2 2V6h3.3a1.5 1.5 0 0 1 1.5 1.7l-.9 5A1.5 1.5 0 0 1 12.4 14H5Z" fill={on ? 'currentColor' : 'none'} stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" /></svg>
    Helpful{n > 0 ? ` · ${n}` : ''}<span class="sr">{on ? ', marked by you: press to take your mark back' : ''}</span>
  </button>
{:else if n > 0}
  <span class="helpful own small" id={domId}>Helpful · {n}</span>
{/if}

<style>
  .helpful { display: inline-flex; align-items: center; gap: 6px; min-height: 34px; padding: 0 12px; border: 1px solid var(--rule); border-radius: 999px; background: var(--card); color: var(--ink2); font: inherit; font-size: var(--fs-sm); font-weight: 600; cursor: pointer; }
  .helpful:hover { border-color: var(--accent); color: var(--accent); }
  .helpful.on { background: var(--accent); border-color: var(--accent); color: var(--on-accent); }
  .helpful.own { cursor: default; border-style: dashed; }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
</style>
