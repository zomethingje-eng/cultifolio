<script lang="ts">
  /**
   * The order a list is read in (round 149): Newest, Oldest, Most helpful (round 411: and on the list of reports, From records first), as links (`?sort=`), so a list sorts without
   * a script and its address can be shared. The order in force is marked; the page's other parameters are kept.
   */
  import { SORTS, type SortBy } from './sort';
  let { current, params = {}, id = 'sort-links', sorts = SORTS, usual = 'newest' }: { current: SortBy; /** Round 442: the order the page opens in, whose link names none. */ usual?: SortBy; sorts?: typeof SORTS; params?: Record<string, string | null>; id?: string } = $props();
  const href = (k: SortBy) => {
    const q = new URLSearchParams();
    for (const [a, b] of Object.entries(params)) if (b) q.set(a, b);
    if (k !== usual) q.set('sort', k);
    const s = q.toString();
    return s ? `?${s}` : '?';
  };
</script>

<nav class="sortlinks" aria-label="Order" {id}>
  <span class="small muted">Order</span>
  {#each sorts as s (s.k)}<a class="plain" href={href(s.k)} aria-current={s.k === current ? 'true' : undefined} class:on={s.k === current} data-sort={s.k}>{s.label}</a>{/each}
</nav>

<style>
  .sortlinks { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 14px; margin: 6px 0 12px; }
  .sortlinks a { display: inline-flex; align-items: center; min-height: var(--tap); color: var(--link, var(--accent)); text-decoration: none; }
  .sortlinks a:hover { text-decoration: underline; }
  .sortlinks a.on { color: var(--ink); font-weight: 600; box-shadow: inset 0 -2px 0 var(--ink); }
</style>
