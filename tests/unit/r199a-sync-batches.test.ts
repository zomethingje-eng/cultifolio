/**
 * r199a: a session of edits is one batch (round 199; the review hand-off's 79.5).
 *
 * 1. After a local change the device waits until the oldest change waiting is a minute old, never less than 2.5 s; a run
 *    already due sooner (a pull on focus, Sync now) is kept and takes the changes with it; a run due later (a retry's
 *    wait) is brought forward to the minute.
 * 2. A listing says how many batches the vault stores, every one walked, not only those after `since` or `after`.
 * 3. The line near the ceiling comes before the ceiling, and /about/formats says what the device does and when /sync warns.
 *
 * On 8ad255b + 13fedb8: 1 FAILED (no pushDelay: each change was pushed 2.5 s after it, so ten edits five seconds apart were
 * ten batches); 2 FAILED (the listing said nothing of the vault's size); 3 FAILED (no VAULT_NEAR_FULL; the page said
 * nothing of the minute or of 40,000).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { pushDelay, PUSH_HOLD_MS, PUSH_SOON_MS, VAULT_NEAR_FULL } from '$lib/sync/limits';
import { listBatches, batchKey } from '$lib/server/sync';
import { fakeR2 } from './helpers/fake-sync';

describe('1. the hold', () => {
  const t0 = 1_790_000_000_000;
  it('the first change waits a minute; later ones keep the same run', () => {
    expect(PUSH_HOLD_MS).toBe(60_000);
    expect(pushDelay(t0, t0, null)).toBe(60_000);
    // 20 s later, a second change: the run due at the minute stands
    expect(pushDelay(t0, t0 + 20_000, t0 + 60_000)).toBeNull();
    // with no run due (one ran and failed, say), it is set for what is left of the minute
    expect(pushDelay(t0, t0 + 20_000, null)).toBe(40_000);
  });
  it('a run due sooner is kept; one due later is brought forward; never less than 2.5 s', () => {
    expect(pushDelay(t0, t0 + 5_000, t0 + 6_000)).toBeNull(); // a pull on focus a second away takes the changes
    expect(pushDelay(t0, t0 + 5_000, t0 + 5 * 60_000)).toBe(55_000); // a retry five minutes off waits no longer than the minute
    expect(pushDelay(t0, t0 + 90_000, null)).toBe(PUSH_SOON_MS);
  });
  it('ten edits five seconds apart are one run, at the minute', () => {
    let dueAt: number | null = null;
    let runs = 0;
    const held = t0;
    for (let i = 0; i < 10; i++) {
      const now = t0 + i * 5_000;
      if (dueAt != null && dueAt <= now) { runs++; dueAt = null; }
      const ms = pushDelay(held, now, dueAt);
      if (ms != null) dueAt = now + ms;
    }
    expect(dueAt).toBe(t0 + 60_000);
    expect(runs).toBe(0);
  });
});

describe('2. the listing counts what the vault stores', () => {
  it('every batch, not only those listed after since', async () => {
    const r2 = fakeR2();
    for (let i = 0; i < 7; i++) await r2.put(batchKey('V', `${1_789_520_000_000 + i}-0000-abcdefabcdef-${String(i).padStart(12, '0')}`), 'x');
    const all = await listBatches(r2 as never, 'V', null, 500);
    expect(all.batches).toHaveLength(7);
    expect(all.stored).toBe(7);
    const later = await listBatches(r2 as never, 'V', Date.now() + 3_600_000, 500);
    expect(later.batches).toHaveLength(0);
    expect(later.stored).toBe(7);
    const paged = await listBatches(r2 as never, 'V', null, 3);
    expect(paged.more).toBe(true);
    expect(paged.stored).toBe(7);
  });
});

describe('3. the line near the ceiling, and the page', () => {
  it('40,000 is under the 50,000 a listing walks; /about/formats says the minute and the warning', () => {
    expect(VAULT_NEAR_FULL).toBe(40_000);
    expect(VAULT_NEAR_FULL).toBeLessThan(50_000);
    const page = readFileSync(new URL('../../src/routes/about/formats/+page.svelte', import.meta.url), 'utf8').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
    expect(page).toContain('one listing can walk, 50,000, is 503');
    expect(page).toContain('/sync says so past 40,000');
    expect(page).toContain('once the oldest of them is a minute old, or when the page is hidden, so a session of edits is one batch');
  });
});
