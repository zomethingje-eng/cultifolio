<script lang="ts">
  /**
   * The install bar's box (`InstallBar` says when). Drawn after the page's own content and stood over the room the layout keeps
   * for it at the page's top (`#install-room`), so it is seen where it was and Tab reaches it last (round 426; the outside
   * review: "Install" and "Not now" came before the headline, the search box and, after "Skip to content", the page).
   */
  let { install, snooze }: { install: () => void; snooze: () => void } = $props();
  let bar = $state<HTMLElement>();
  $effect(() => {
    const room = document.getElementById('install-room'), main = bar?.parentElement;
    if (!bar || !room || !main) return;
    const at = bar;
    main.style.position = 'relative';
    const place = () => {
      room.style.height = `${at.offsetHeight + (parseFloat(getComputedStyle(at).marginTop) || 0)}px`;
      const r = room.getBoundingClientRect(), m = main.getBoundingClientRect();
      Object.assign(at.style, { top: `${r.top - m.top}px`, left: `${r.left - m.left}px`, width: `${r.width}px` });
    };
    place();
    let frame = 0;
    const ro = new ResizeObserver(() => { frame ||= requestAnimationFrame(() => { frame = 0; place(); }); }); // r214e: written in the next frame
    for (const el of [main, at, room]) ro.observe(el);
    return () => { ro.disconnect(); cancelAnimationFrame(frame); main.style.position = ''; };
  });
</script>

<div class="install" bind:this={bar} role="region" aria-label="Add to your home screen">
  <img src="/icon-192.png" alt="" width="36" height="36" />
  <div class="tx">
    <b>Cultifolio on your home screen.</b>
    <span>Opens like an app, works on the bench without a signal.</span>
  </div>
  <button class="btn pri" type="button" onclick={install}>Install</button>
  <button class="btn" type="button" onclick={snooze}>Not now</button>
</div>

<style>
  /* Between two thin rules, flush with the page: no card (round eighty-seven's look; the review of stage 2's pages, 8). */
  .install { position: absolute; display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin: 14px 0 0; padding: 10px 0; background: none; border: 0; border-top: 1px solid var(--rule); border-bottom: 1px solid var(--rule); border-radius: 0; box-shadow: none; font-size: var(--fs-md); }
  .install img { border-radius: var(--r); flex: none; }
  .tx { flex: 1 1 240px; min-width: 0; line-height: 1.45; }
  .tx b { display: block; }
  .tx span { color: var(--ink2); }
  @media print { :global(#install-room) { display: none; } }
</style>
