/**
 * Wait until a condition holds, not for a fixed time (round 167): a fixed wait for work in flight passes on a quiet machine
 * and fails a correct build under the gate's load, and a gate run again costs about 1.6 hours. `until` asks every 5 ms
 * and gives up only after `ms` (5 s by default, far past any wait these tests had), with the condition's name, so a real
 * fault still fails, and says what never happened.
 */
export async function until(ok: () => boolean | Promise<boolean>, what: string, ms = 5000): Promise<void> {
  const end = Date.now() + ms;
  while (!(await ok())) {
    if (Date.now() > end) throw new Error(`never within ${ms} ms: ${what}`);
    await new Promise((r) => setTimeout(r, 5));
  }
}
