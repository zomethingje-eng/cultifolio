<script lang="ts">
  /** An <img> for one of your own photos, resolved from the vault to an object URL. */
  import { collection } from '$lib/db/open';
  /** Round 316b (reviewer reply 34): "not here" must not read as "still coming". `missing`: words drawn in the room when the
   *  vault answers that this device holds no copy of the photograph (a record that came by sync before its pixels, or from
   *  a backup made without them); `unreadable`: words when the vault holds a copy it cannot open (its read throws, where
   *  the room waited for good). Without them the room stays blank. `onmissing` is told either way, with which, and told
   *  null when the pixels are there, so a room that said "not here" is named again once sync brings them. */
  let { id, size = 'thumb', alt = '', missing, unreadable, onmissing, ...rest }: { id: string; size?: 'thumb' | 'full'; alt?: string; missing?: string; unreadable?: string; onmissing?: (why: 'none' | 'unreadable' | null) => void; [k: string]: unknown } = $props();
  let src = $state<string | null>(null);
  let gone = $state<null | 'none' | 'unreadable'>(null);
  $effect(() => {
    void collection.photoArrivals[id]; // round 316b: asked again when sync writes this photograph's pixels
    let live = true;
    src = null;
    gone = null;
    collection.photoUrls(id).then(
      (u) => {
        if (!live) return;
        src = u ? u[size] : null;
        if (!u) { gone = 'none'; onmissing?.('none'); } else onmissing?.(null);
      },
      () => { if (live) { gone = 'unreadable'; onmissing?.('unreadable'); } }
    );
    return () => {
      live = false;
    };
  });
</script>

{#if src}<img {src} {alt} {...rest} />{:else if (gone === 'none' && missing) || (gone === 'unreadable' && unreadable)}<span class="ph-wait ph-gone" data-photo-gone={gone}>{gone === 'none' ? missing : unreadable}</span>{:else}<span class="ph-wait" aria-hidden="true"></span>{/if}

<style>
  .ph-wait { display: block; width: 100%; height: 100%; min-height: 40px; background: var(--rule); }
  .ph-gone { display: flex; align-items: center; justify-content: center; padding: 12px; text-align: center; font-family: var(--ui); font-size: var(--fs-xs); color: var(--ink3); background: var(--sunk); }
</style>
