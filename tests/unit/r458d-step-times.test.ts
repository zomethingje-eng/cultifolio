/**
 * Round 458: a failed try says where its time went (tests/e2e/helpers/now-reporter.ts). Without it "waiting for #loc-name" could be a press
 * that was lost or a page that had taken the whole minute before it. On 35211846: no such function.
 */
import { describe, expect, it } from 'vitest';
import type { TestStep } from '@playwright/test/reporter';
import { timesOf } from '../e2e/helpers/now-reporter';

const T0 = new Date('2027-01-01T11:30:00Z');
const step = (title: string, at: number, duration: number, category = 'pw:api', steps: TestStep[] = []) => ({ title, category, duration, startTime: new Date(T0.getTime() + at), steps }) as unknown as TestStep;

describe('r458d: where a failed try spent its time', () => {
  it('1. the long steps and the last four, each with its start and its length, in order', () => {
    const steps = [step('before hooks', 0, 100, 'hook', [step('browser.newContext', 0, 20)]), step('page.goto(/places)', 100, 48_200), step('locator.waitFor(a)', 48_300, 30), step('b', 48_400, 10), step('c', 48_500, 10), step('page.click(New space)', 48_600, 90), step('page.fill(#loc-name)', 48_700, -1)];
    expect(timesOf({ steps, startTime: T0, duration: 60_000 } as never)).toEqual(['0.1 s: 48.2 s, page.goto(/places)', '48.4 s: 0.0 s, b', '48.5 s: 0.0 s, c', '48.6 s: 0.1 s, page.click(New space)', '48.7 s: not ended, page.fill(#loc-name)']);
  });
  it('2. steps inside a hook or a named step are read too', () => {
    expect(timesOf({ steps: [step('a part', 0, 900, 'test.step', [step('page.goto(/)', 0, 800)])], startTime: T0, duration: 900 } as never)).toEqual(['0.0 s: 0.8 s, page.goto(/)']);
  });
});
