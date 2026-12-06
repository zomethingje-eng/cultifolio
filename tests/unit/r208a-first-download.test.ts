/**
 * Round 208 (docs/REVIEW-ROUND-208.md; the review hand-off's 78, step two, and 78.6 on the coordinator's terms). Proves:
 *
 * 1. $lib/db/open (by its own path: under vitest `$lib/db/open` is tests/stubs/open-static.ts) fills its bindings with the
 *    modules' own exports, the same objects a static import gives, once; a second call is the same load.
 * 2. A species page fetches its maps and gallery at idle only on a screen wider than a phone's and without Save-Data.
 * 3. The print's line says what was left out and gives the page's address.
 * 4. The build fails when a reader's page is sent more than the budget with its first download, or reaches the store
 *    statically; the collection's own pages are not weighed; a page within the budget passes (scripts/check-bundle.mjs,
 *    run on a made-up build, as r62h runs it). It finds the store's chunks also when the sync engine is a shared chunk
 *    with no entry of its own, as it is once the collection's pages import it statically ($lib/db/preload; merge6's gate,
 *    smoke-4 in Firefox; on cf68a3e this case FAILED: "no chunk loads … on demand").
 *
 * 5. The service worker's install still fetches the root layout and the collection's code: the layout's node, which now has
 *    a universal load (+layout.ts, imported first in its generated source), is read by its component's route, so it
 *    matches the offline routes (merge6's gate: r172b 3 timed out offline in Chromium; on 6752374 this FAILED).
 *
 * On 8f13643: 1 FAILED (no such module); 2 FAILED (no fetchesAtIdle); 3 FAILED (no such module); 4 FAILED (the gate
 * weighed nothing: the 300 kB page and the page reaching the store both passed).
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import * as open from '../../src/lib/db/open';
import { collection } from '$lib/db/collection.svelte';
import { sync } from '$lib/sync/engine.svelte';
import * as vault from '$lib/db/vault';
import * as seal from '$lib/db/seal';
import { fetchesAtIdle } from '$lib/ui/ref/after-lead';
import { mapLine, photosLine } from '$lib/ui/ref/print-gaps';
import { routeFromSource, offlineBuild } from '../../scripts/offline-files.mjs';

describe('r208a 1: the collection code, loaded once on demand', () => {
  it('fills the bindings with the modules themselves, once', async () => {
    expect(open.storeOpen()).toBe(false);
    const first = open.openStore();
    expect(open.openStore()).toBe(first); // one load, however many ask
    await first;
    expect(open.storeOpen()).toBe(true);
    expect(open.collection).toBe(collection);
    expect(open.sync).toBe(sync);
    expect(open.vault.getMeta).toBe(vault.getMeta);
    expect(open.seal.haveKey).toBe(seal.haveKey);
  });
});

describe('r208a 2: the idle step, on a wide screen without Save-Data', () => {
  const win = (wide: boolean, saveData?: boolean) => ({ matchMedia: (q: string) => ({ matches: q === '(min-width: 701px)' && wide }) as MediaQueryList, navigator: (saveData === undefined ? {} : { connection: { saveData } }) as Navigator });
  it('on a desktop, yes; on a phone, no; with Save-Data, no', () => {
    expect(fetchesAtIdle(win(true))).toBe(true);
    expect(fetchesAtIdle(win(true, false))).toBe(true);
    expect(fetchesAtIdle(win(false))).toBe(false);
    expect(fetchesAtIdle(win(true, true))).toBe(false);
  });
  it('a browser that cannot say keeps the step', () => {
    expect(fetchesAtIdle({ matchMedia: () => { throw new Error('no'); }, navigator: {} as Navigator })).toBe(true);
  });
});

describe("r208a 3: the print's line", () => {
  it('says what was left out, and where it is', () => {
    const at = 'https://cultifolio.com/species/welwitschia-mirabilis';
    expect(mapLine(at)).toBe(`This map was not drawn on this device before printing. It is on the page at ${at}`);
    expect(photosLine(1, at)).toBe(`One photograph here was not loaded on this device before printing. It is on the page at ${at}`);
    expect(photosLine(4, at)).toBe(`4 photographs here were not loaded on this device before printing. They are on the page at ${at}`);
  });
});

describe("r208a 4: the build's check of a first download", () => {
  const SCRIPT = path.resolve('scripts/check-bundle.mjs');
  let dir = '';
  const write = (p: string, data: string | Buffer) => { fs.mkdirSync(path.dirname(path.join(dir, p)), { recursive: true }); fs.writeFileSync(path.join(dir, p), data); };
  const run = () => { const r = spawnSync(process.execPath, [SCRIPT, '--record'], { cwd: dir, encoding: 'utf8' }); return { code: r.status, out: `${r.stdout}${r.stderr}` }; };
  /** A made-up build: Kit's entries, the layout, and the pages named, each with its node's chunk and what it imports. */
  const build = (pages: Array<{ route: string; kb: number; imports?: string[] }>, extra: Record<string, { file: string; src?: string }> = {}) => {
    const m: Record<string, unknown> = {
      'node_modules/@sveltejs/kit/src/runtime/client/entry.js': { file: '_app/immutable/entry/start.x.js', isEntry: true },
      '.svelte-kit/generated/client-optimized/app.js': { file: '_app/immutable/entry/app.x.js', isEntry: true },
      '.svelte-kit/generated/client-optimized/nodes/0.js': { file: 'n0.js', isEntry: true, imports: ['_open.js'] },
      // $lib/db/open, which loads the collection's code on demand: the engine (its own entry) and the store's chunk
      '_open.js': { file: 'open.js', name: 'open', dynamicImports: ['src/lib/sync/engine.svelte.ts', '_store.js'] },
      'src/lib/sync/engine.svelte.ts': { file: 'engine.js', name: 'engine.svelte', src: 'src/lib/sync/engine.svelte.ts', isDynamicEntry: true },
      '_store.js': { file: 'store.js', name: 'collection.svelte' },
      ...extra
    };
    for (const f of ['_app/immutable/entry/start.x.js', '_app/immutable/entry/app.x.js', 'n0.js', 'open.js', 'engine.js', 'store.js']) write(`.svelte-kit/output/client/${f}`, 'export {};\n');
    for (const e of Object.values(extra)) write(`.svelte-kit/output/client/${e.file}`, 'export {};\n');
    pages.forEach((p, i) => {
      const n = i + 1;
      m[`.svelte-kit/generated/client-optimized/nodes/${n}.js`] = { file: `n${n}.js`, isEntry: true, imports: p.imports ?? [] };
      write(`.svelte-kit/output/client/n${n}.js`, randomBytes(p.kb * 1024)); // random bytes do not compress: kb on the wire
      write(`.svelte-kit/generated/client-optimized/nodes/${n}.js`, `export { default as component } from "../../../../src/routes/${p.route}";\n`);
    });
    write('.svelte-kit/output/client/.vite/manifest.json', JSON.stringify(m));
  };
  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r208a-'));
    write('src/routes/+layout.svelte', '<slot />\n');
    write('svelte.config.js', 'export default {};\n');
  });
  afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

  it('passes pages within the budget', () => {
    build([{ route: '+page.svelte', kb: 150 }, { route: 'genus/[slug]/+page.svelte', kb: 190 }]);
    const r = run();
    expect(r.out).toMatch(/2 reader pages' first downloads hold none of the collection's code, each within 200 kB/);
    expect(r.code).toBe(0);
  });
  it('fails a reader page sent more than the budget, and does not weigh the collection\'s own pages', () => {
    build([{ route: 'genus/[slug]/+page.svelte', kb: 300 }, { route: 'plants/+page.svelte', kb: 400 }]);
    const r = run();
    expect(r.code).toBe(1);
    expect(r.out).toMatch(/src\/routes\/genus\/\[slug\]\/\+page\.svelte sends 30\d kB of script with its first download, over its budget of 200 kB/);
    expect(r.out).not.toContain('plants/+page.svelte');
  });
  it('fails a reader page whose first download reaches the store', () => {
    build([{ route: '+page.svelte', kb: 10, imports: ['_store.js'] }]); // the store's chunk, imported statically
    const r = run();
    expect(r.code).toBe(1);
    expect(r.out).toContain('src/routes/+page.svelte loads the chunk collection.svelte with its first download');
  });
  // After merge6's gate: a collection page's layout imports the store statically ($lib/db/preload), and the engine is then
  // a shared chunk named for its module, with no entry of its own. On cf68a3e: FAILED ("no chunk loads … on demand").
  it('finds the store when the engine is a shared chunk, not an entry, and still fails a reader page reaching it', () => {
    build([{ route: '+page.svelte', kb: 10, imports: ['_engine.js'] }, { route: 'plants/+page.svelte', kb: 10, imports: ['_engine.js', '_store.js'] }], {
      '_open.js': { file: 'open.js', name: 'open', dynamicImports: ['_engine.js', '_store.js'] } as { file: string },
      '_engine.js': { file: 'engine2.js', name: 'engine.svelte' } as { file: string }
    });
    const r = run();
    expect(r.out).not.toContain('no chunk loads');
    expect(r.code).toBe(1);
    expect(r.out).toContain('src/routes/+page.svelte loads the chunk engine.svelte with its first download');
  });
});

describe("r208a 5: the install fetches the layout and the collection's code", () => {
  it("reads a node with a universal load by its component's route", () => {
    expect(routeFromSource('import * as universal from "../../../../src/routes/+layout.ts";\nexport { universal };\nexport { default as component } from "../../../../src/routes/+layout.svelte";\n')).toBe('src/routes/+layout.svelte');
    expect(routeFromSource('export { default as component } from "../../../../src/routes/plants/+page.svelte";\n')).toBe('src/routes/plants/+page.svelte');
    expect(routeFromSource('import * as universal from "../../../../src/routes/about/+page.ts";\nexport { universal };\n')).toBe('src/routes/about/+page.ts');
  });
  it('walks the layout and what $lib/db/open loads on demand', () => {
    const m = {
      '.svelte-kit/generated/client-optimized/nodes/0.js': { file: 'n0.js', isEntry: true, imports: ['_open.js'] },
      '_open.js': { file: 'open.js', dynamicImports: ['src/lib/sync/engine.svelte.ts', '_store.js'] },
      'src/lib/sync/engine.svelte.ts': { file: 'engine.js', isDynamicEntry: true },
      '_store.js': { file: 'store.js' }
    };
    const src: Record<string, string> = { '.svelte-kit/generated/client-optimized/nodes/0.js': 'import * as universal from "../../../../src/routes/+layout.ts";\nexport { default as component } from "../../../../src/routes/+layout.svelte";\n' };
    const files = offlineBuild(m, (k: string) => (src[k] ? routeFromSource(src[k]) : null));
    expect(files).toEqual(expect.arrayContaining(['n0.js', 'open.js', 'engine.js', 'store.js']));
  });
});
