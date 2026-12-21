/**
 * Round 350: the Safari probe's /growers line (scripts/dev/safari-probe-words.mjs).
 *
 * The run of 20 December printed the ten opens as blanks ("none read"). The probe timed each open in a frame, and every
 * page refuses to be framed (X-Frame-Options DENY, frame-ancestors 'none'), so the frame never loaded /growers and each
 * open answered null after 20 s, which `join` printed as nothing. The probe now opens a window (not a frame, so the
 * header does not apply), or polls the top window where a pop-up is blocked, and prints every open as a figure or why
 * there is none.
 *
 * Proves: the 20 December answers (ten nulls) print as ten reasons, read 0 of 10; a window's figure, a polled range, a
 * blocked pop-up, a timeout and an error each print as themselves; the slowest and the count over 1,000 ms read only
 * figures.
 *
 * On main b1cd2a69: FAILED (no such module; the probe printed ", , , , , , , , , " and "none read").
 */
import { describe, it, expect } from 'vitest';
import { openSummary, openWords } from '../../scripts/dev/safari-probe-words.mjs';

describe('r350a: the probe prints every one of the ten', () => {
  it('the run of 20 December (ten nulls) prints ten reasons, not ten blanks', () => {
    const [ten, slow] = openSummary(Array(10).fill(null));
    expect(ten).toBe(`- the ten, in ms: ${Array(10).fill('none (null came back)').join(', ')}`);
    expect(ten).not.toMatch(/: ,|, ,/);
    expect(slow).toBe('- the slowest: none read; over the 1,000 ms ceiling: 0; read: 0 of 10');
  });
  it('a window, a polled range, a blocked pop-up, a timeout and an error, each as itself', () => {
    expect(openWords({ ms: 412, how: 'a window' })).toBe('412');
    expect(openWords({ ms: 930, after: 880, how: 'polled' })).toBe('880 to 930 (polled)');
    expect(openWords({ none: 'the window was not opened (a pop-up blocked)' })).toBe('none (the window was not opened (a pop-up blocked))');
    expect(openWords({ none: 'not open in 20 s (at /growers, complete, the collection not open)' })).toBe('none (not open in 20 s (at /growers, complete, the collection not open))');
    expect(openWords('error: POST /session/x/execute/async: 500')).toBe('error: POST /session/x/execute/async: 500');
    expect(openWords(undefined)).toBe('none (undefined came back)');
  });
  it('the slowest and the count over the ceiling read only the figures', () => {
    expect(openSummary([{ ms: 412, how: 'a window' }, { ms: 1204, how: 'a window' }, { none: 'x' }, 'error: y', { ms: 930, after: 880, how: 'polled' }])[1]).toBe('- the slowest: 1204 ms; over the 1,000 ms ceiling: 1; read: 3 of 5');
  });
});
