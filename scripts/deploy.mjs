// Round eighty-nine: the deploy, without running again what the predeploy just passed (scripts/deploy-stamp.mjs).
//
//   node scripts/deploy.mjs      svelte-check and the unit tests unless a predeploy passed them on this very code, then
//                                the build, wrangler deploy and the live check, as `npm run deploy` runs them
//
// `npm run deploy` stays as it was, and runs everything. Each step stops the deploy at its first failure and says which.
//
// Round 267 (the owner's decision of 14 December 2026): the gate is on GitHub. The deploy goes ahead only on a commit
// whose gate.yml (the browser suite, strict) and checks.yml (svelte-check, the unit tests) passed, from a tree that is
// that commit (scripts/github-gate.mjs); it then leaves out svelte-check and the unit tests, which checks.yml ran.
//   node scripts/deploy.mjs --pc-gate   the fallback: the PC gate's stamp (node scripts/predeploy.mjs --tier=app or
//                                       launch) on this very code, as before; the gate again if the repo goes private
import { spawnSync } from 'node:child_process';
import { treeMark, readStamp, deploySteps } from './deploy-stamp.mjs';
import { gateOfHead } from './github-gate.mjs';
import { versionsOf, lastDeployed, compare, keepDeployed } from './deploy-versions.mjs';

const root = process.cwd();
// Round 243: no nightly to read. Since 5 December 2026 (the owner's rule) the whole suite passes in every engine on the PC
// before every deploy, so round 174's nightly run on GitHub (and its note here) ran the same tests a second time.
// Round 197 (79.2): the storage, fold-rule and backup versions of the build it replaces and of this one.
const versions = versionsOf(root);
for (const line of compare(lastDeployed(root), versions).lines) console.log(line);
const pcGate = process.argv.includes('--pc-gate');
const stamp = readStamp(root);
let plan = deploySteps(stamp, treeMark(root));
if (pcGate) {
  // The browser suite is in the stamp only as the tier that wrote it: app or launch runs it whole, in every engine.
  if (plan.unit || !['app', 'launch'].includes(stamp?.tier ?? '')) {
    console.log('deploy: --pc-gate needs a passing node scripts/predeploy.mjs --tier=app (or launch) on this very code; nothing deployed');
    process.exit(1);
  }
  console.log(`deploy: the PC gate: ${plan.why}`);
} else {
  const gate = await gateOfHead(root);
  for (const l of gate.lines) console.log(`deploy: the gate: ${l}`);
  if (!gate.ok) {
    console.log('deploy: the gate has not passed on this commit; nothing deployed (node scripts/deploy.mjs --pc-gate is the fallback)');
    process.exit(1);
  }
  plan = { check: false, unit: false, why: 'checks.yml ran svelte-check and the unit tests on this commit' };
  console.log(`deploy: ${plan.why}`);
}
const steps = [
  ...(plan.check ? [['svelte-check', 'npm run check']] : []),
  ...(plan.unit ? [['the unit tests', 'npm run test']] : []),
  ['the build', 'npm run build'],
  ['wrangler deploy', 'npx wrangler deploy'],
  ['the live check', 'node scripts/live-check.mjs']
];
for (const [what, cmd] of steps) {
  console.log(`deploy: ${what} (${cmd})`);
  const r = spawnSync(cmd, { stdio: 'inherit', shell: true });
  if (r.error || (r.status ?? 1) !== 0) {
    console.log(`deploy: ${what} failed (exit ${r.status ?? 'none'})${what === 'the live check' ? '; the Worker is deployed' : '; nothing after it was run'}. Send back the lines above.`);
    process.exit(r.status || 1);
  }
}
const head = spawnSync('git', ['--no-optional-locks', 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).stdout?.trim() || null;
keepDeployed(root, versions, head);
console.log('deploy: done');
