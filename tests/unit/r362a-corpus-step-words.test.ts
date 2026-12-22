/**
 * Round 362: the corpus step refuses a word it does not know, and does nothing. On 27479a85 `--help` began the default
 * plan, a backup and a rekey (stopped after a second, in a trial folder), so this FAILED: the backup was made.
 */
import { it, expect } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
// @ts-ignore a plain .mjs module
import { run } from '../../scripts/corpus-step.mjs';

it('r362a: a word it does not know runs nothing and leaves nothing', async () => {
  const root = mkdtempSync(join(tmpdir(), 'r362a-'));
  try {
    mkdirSync(join(root, 'static/s/v3'), { recursive: true });
    mkdirSync(join(root, 'scripts'));
    writeFileSync(join(root, 'static/s/v3/index.json'), '[]');
    writeFileSync(join(root, 'scripts/corpus-plan.txt'), 'backup\n');
    const before = readdirSync(root).sort();
    for (const word of ['--help', '-h', '--dry-run']) {
      let said = '';
      const ran: string[] = [];
      const code = await run({ root, argv: [word], log: (s: string) => { said += s; }, exec: async (c: string) => { ran.push(c); return 0; }, fetchCorpus: async () => null });
      expect(code, word).toBe(1);
      expect(said).toContain(`does not know ${word}, so it did nothing`);
      expect(ran).toEqual([]);
      expect(readdirSync(root).sort()).toEqual(before);
    }
  } finally { rmSync(root, { recursive: true, force: true }); }
});
