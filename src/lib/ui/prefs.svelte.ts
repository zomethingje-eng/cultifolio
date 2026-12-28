/**
 * Preferences kept on this device that are not the site or the temperature units (the length units are here: round
 * fifty-eight). The first: whether pages about your own plants
 * may show the reference's photograph of the species (fetched from iNaturalist or the GBIF cache, which then learn which
 * species this address grows). Off unless the grower turns it on: a private page makes no third-party request by
 * default (round twelve, A1). Public species pages are unaffected; they show the photograph the visitor came to see.
 */
import { browser } from '$app/environment';
import { units } from '$lib/ui/units.svelte';
import { readSetting, writeSetting } from '$lib/ui/stored';
import { PAGE_IN_DEMO } from '$lib/db/demo';

const KEY = 'cultifolio.prefs';
interface Prefs {
  referencePhotos: boolean;
  /** The "Kept on this device" line on Today, hidden at the grower's request (round forty-nine, 3). */
  hideKeeping?: boolean;
  /** Lengths (measurements, pot sizes) in millimetres or inches; null follows the temperature units until the grower sets it (round fifty-eight; the grower review). */
  lengthUnits?: LengthUnits | null;
  /**
   * The "/" key's jump to the search, turned off (round 219; the review hand-off's 84.25): a single-key shortcut must be
   * one a reader can turn off (WCAG 2.1.4), since speech input that types a "/" took the reader's place on the page.
   */
  noSlash?: boolean;
  /** "Keep a log without reminders" on Today, where no watering rhythm is set (round 365): the question put away. */
  logOnly?: boolean;
  /** My plants' rows and Today lead with the plant's number, for a grower who reads by it (round 378); off, the name leads and the number stands at the row's end. */
  numberFirst?: boolean;
  /** Your plants' rows and Today by their botanical names, not the index's everyday ones (round 394); the grower's own name for a plant still leads. Off: the everyday name first, as round 378 set. */
  botanicalFirst?: boolean;
}
export type LengthUnits = 'mm' | 'in';
const DEFAULTS: Prefs = { referencePhotos: false };

class PrefStore {
  current = $state<Prefs>({ ...DEFAULTS });
  /** Whether this device has ever saved preferences: a restore applies a backup's only where it has not. */
  stored = $state(false);
  loaded = $state(false);
  load() {
    if (this.loaded || !browser) return;
    try {
      const s = readSetting(KEY, 'device');
      const v = s ? (JSON.parse(s) as Partial<Prefs>) : null;
      const lu = v?.lengthUnits;
      this.current = { ...DEFAULTS, referencePhotos: v?.referencePhotos === true, hideKeeping: v?.hideKeeping === true, noSlash: v?.noSlash === true, logOnly: v?.logOnly === true, numberFirst: v?.numberFirst === true, botanicalFirst: v?.botanicalFirst === true, lengthUnits: lu === 'mm' || lu === 'in' ? lu : null };
      this.stored = !!s;
    } catch {
      this.current = { ...DEFAULTS };
    }
    this.loaded = true;
    // Two tabs, one switch: turned off in Settings in one tab, the other stops fetching too, without a reload (round seventeen, 9).
    if (!this.listening) {
      this.listening = true;
      window.addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) { this.loaded = false; this.load(); } });
    }
  }
  /** Read again, for a page the browser kept whole and shows again on Back (round 436): the length units among them. */
  again() {
    if (!this.loaded) return;
    this.loaded = false;
    this.load();
  }
  private listening = false;
  set(p: Partial<Prefs>) {
    this.current = { ...this.current, ...p };
    // In the sample collection, for its tab only (round sixty-one; the grower review, 14); a private window keeps it for the page.
    if (writeSetting(KEY, 'device', JSON.stringify(this.current))) this.stored = true;
  }
  get logOnly(): boolean {
    return this.loaded && !!this.current.logOnly;
  }
  set logOnly(v: boolean) {
    this.set({ logOnly: v });
  }
  get numberFirst(): boolean {
    return this.loaded && !!this.current.numberFirst;
  }
  set numberFirst(v: boolean) {
    this.set({ numberFirst: v });
  }
  get botanicalFirst(): boolean {
    return this.loaded && !!this.current.botanicalFirst;
  }
  get hideKeeping(): boolean {
    return this.loaded && !!this.current.hideKeeping;
  }
  set hideKeeping(v: boolean) {
    this.set({ hideKeeping: v });
  }
  /** Whether "/" takes the cursor to the search: on unless turned off in Settings. */
  get slashSearch(): boolean {
    this.load();
    return !this.current.noSlash;
  }
  /** Millimetres or inches as the grower chose them, else as the temperature units go: inches with °F (round fifty-eight; the grower review). */
  get lengthUnits(): LengthUnits {
    return this.current.lengthUnits ?? (units.current === 'us' ? 'in' : 'mm');
  }
  /** Whether the lengths follow the temperature units: the grower has not chosen. */
  get lengthUnitsFollow(): boolean {
    return this.current.lengthUnits == null;
  }
  /**
   * True only once loaded and switched on: before the store loads, no request goes out. In the example collection it is on
   * (round 119; MYPLANTS 27 c): its plants have no photographs of their own, and nothing in it is the visitor's.
   */
  get referencePhotos(): boolean {
    return this.loaded && (this.current.referencePhotos || PAGE_IN_DEMO);
  }
}

export const prefs = new PrefStore();
