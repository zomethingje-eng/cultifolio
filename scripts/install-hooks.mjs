// Writes .git/hooks/pre-push, which runs scripts/pre-push.mjs (svelte-check and the unit tests) before every push from
// this clone or any of its worktrees (the owner's yes of 15 December 2026; D16). The hooks folder is shared by every
// worktree, so the hook runs the pre-push.mjs of the tree being pushed, or this tree's where that one has none (a branch
// made before the script was committed). Run once: node scripts/install-hooks.mjs. It prints what it wrote.
import { execFileSync } from 'node:child_process';
import { writeFileSync, chmodSync } from 'node:fs';
import { join, resolve } from 'node:path';

const common = resolve(execFileSync('git', ['rev-parse', '--git-common-dir'], { encoding: 'utf8' }).trim());
const here = resolve(execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim()).replace(/\\/g, '/');
const hook = join(common, 'hooks', 'pre-push');
const body = `#!/bin/sh
# Written by scripts/install-hooks.mjs: the checks before a push (svelte-check and the unit tests), skipped beside a gate.
top=$(git rev-parse --show-toplevel)
if [ -f "$top/scripts/pre-push.mjs" ]; then exec node "$top/scripts/pre-push.mjs"; fi
exec node "${here}/scripts/pre-push.mjs"
`;
writeFileSync(hook, body);
try { chmodSync(hook, 0o755); } catch { /* Windows: Git for Windows runs it as it is */ }
console.log(`install-hooks: wrote ${hook}:\n${body}`);
