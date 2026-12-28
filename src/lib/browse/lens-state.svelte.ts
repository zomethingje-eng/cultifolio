/**
 * The collection lens as a page holds it (round eighty-seven, C8; $lib/browse/lens): read once the collection has
 * opened, from the reference's entries of the grower's species (by hash group), and shared by the lens's own section
 * (Lens.svelte) and the results it marks (BrowseView): which of the page's species are the grower's, and whether the
 * results show all, the grower's or the others. All of it in this tab; none of it in the address or any request.
 */
import { collection } from '$lib/db/open';
import { entriesOr, isUnreached } from '$lib/ui/index.svelte';
import { lensOf, slugsToAsk, type Lens, type LensOf, type LensEntry } from './lens';
import { itemOf } from './entry-item';
import type { BrowseView, ViewItem } from './view';
import type { IndexEntry } from '$dossier/index-entry';

export type LensShow = 'all' | 'mine' | 'not';

export class LensState {
  /** 'opening': the collection is not open yet; 'none': no plant growing; 'reading': a plant growing, the reference's
   * entries asked and not yet come (round 204: the lens's frame is drawn at once, so the results never move when they
   * come); 'unreached': the reference's entries did not come; 'refused': the browser's storage refused. */
  status = $state<'opening' | 'none' | 'reading' | 'ready' | 'unreached' | 'refused'>('opening');
  lens = $state<Lens | null>(null);
  /** Lenses of other places (a region's neighbours), by key, worked out from the same entries. */
  others = $state<Record<string, Lens>>({});
  on = $state(true);
  show = $state<LensShow>('all');
  private entries: Map<string, LensEntry> | null = null;
  private started = false;
  /** The list it was last read of: the page's own changes under it when a link goes to another region's (round 433). */
  private last = '';
  constructor(private of: () => LensOf, private more: () => Array<{ key: string; of: LensOf }> = () => []) {}

  /** The page's species the grower grows, by address, while the lens is on. */
  get mine(): ReadonlySet<string> | null {
    return this.on && this.lens ? new Set(this.lens.species.map((s) => s.slug)) : null;
  }
  /** Round 433: every species of this list the grower grows, A to Z, as its tiles and rows: the page of results' own where it holds one. */
  items(view: Pick<BrowseView, 'items' | 'lows'>): ViewItem[] {
    const of = this.of(), native = new Set(of.kind === 'region' ? of.native : []);
    return (this.lens?.species ?? []).map((s) => view.items.find((it) => it.slug === s.slug) ?? itemOf(this.entries!.get(s.slug) as IndexEntry, native, view.items[0], view.lows));
  }
  /** Reads the collection once it has opened, and again whenever its plants, or the list, change. */
  async read(): Promise<void> {
    const of = this.of(), more = this.more(), list = JSON.stringify(of);
    if (list !== this.last) {
      this.last = list;
      // Another list by a link on this one: the lens read is of the one before, so it is let go, and shows all.
      if (this.started) { this.started = false; this.lens = null; this.others = {}; this.show = 'all'; this.status = 'opening'; }
    }
    if (collection.failed) { this.status = 'refused'; return; }
    if (!collection.ready) { this.status = 'opening'; return; }
    const plants = collection.accessions;
    const slugs = slugsToAsk(plants);
    if (!plants.some((a) => a.status === 'growing')) { this.status = 'none'; this.lens = null; return; }
    if (this.status !== 'ready') this.status = 'reading';
    const got = slugs.length ? await entriesOr(slugs) : new Map();
    if (list !== this.last) return;
    if (isUnreached(got)) { this.status = 'unreached'; return; }
    this.entries = got as Map<string, LensEntry>;
    this.lens = lensOf(plants, this.entries, of);
    const o: Record<string, Lens> = {};
    for (const m of more) o[m.key] = lensOf(plants, this.entries, m.of);
    this.others = o;
    this.status = 'ready';
    this.started = true;
  }
  get ready(): boolean { return this.started && this.status === 'ready'; }
}
