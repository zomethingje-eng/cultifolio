// What the service worker caches at install (round eighty; the phone review's 10, the desktop review's 16): only the build
// files the pages that work offline need, not every file of the build. Before, the install fetched all 170 or so files
// (the species pages' and about pages' scripts, the share image, the maps), about 170 requests per device on a site whose
// plan counts requests. Now it fetches the scripts, styles and fonts of the collection's pages, the front page, the offline
// page, the layout and the error page, and everything those import, on demand or not (an export's spreadsheet writer, the
// example's seed). Every other build file is still kept the first time a page asks for it (the worker's fetch handler),
// so a species page read online has its scripts offline after.
//
// The list is worked out at build time from Vite's manifest of the client build, and handed to the service worker's own
// build through `define` (Kit builds the worker after the client, with the main build's `define`). Without it (a dev
// server, a unit test, a build where the hand-over did not happen) the worker caches the whole build, as before.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/** The route files whose pages work offline: the layout, the error page, the front page and the collection's sections. */
export const OFFLINE_ROUTE = /(^|\/)src\/routes\/(\+layout\.svelte|\+error\.svelte|\+page\.svelte|(plants|places|propagation|labels|backup|sync|today|settings|offline)\/)/;

/**
 * The species page, whose stylesheets alone are cached at install (round eighty-three): a species page read by a link from
 * another species page is kept as its data and its scripts, and its own stylesheets were never fetched (the page it was
 * opened from carried them in its HTML), so with the network gone the offline page could not open it from that data and
 * said "No connection". Its scripts are still kept only as a page asks for them; its sheets are about 26 kB.
 */
export const STYLE_ROUTE = /(^|\/)src\/routes\/species\/\[slug\]\/\+page\.svelte$/;

/**
 * The build files (paths as the manifest names them, `_app/immutable/...`) that the offline pages need: Kit's two entries,
 * the nodes whose route file is an offline one, and everything each reaches through static and dynamic imports, with their
 * styles and assets. The app entry's own dynamic imports are every node of the site and are not followed from it.
 *
 * @param {Record<string, { file: string; imports?: string[]; dynamicImports?: string[]; css?: string[]; assets?: string[]; isEntry?: boolean }>} manifest
 * @param {(key: string) => string | null} routeOf the route file a node entry re-exports (its generated source), or null
 * @returns {string[]}
 */
export function offlineBuild(manifest, routeOf) {
  const out = new Set();
  const seen = new Set();
  const isApp = (key) => /client-optimized\/app\.js$/.test(key) || /(^|\/)generated\/client\/app\.js$/.test(key);
  // Another page's own component is not an on-demand import of an offline page, though the build lists it as one (round
  // eighty-seven, the owner's predeploy): the front page and the layout ask `import.meta.glob` whether the browse pages,
  // /changes and /about/data are in the build, and the build counts each glob as a dynamic import of that page. Followed,
  // the install fetched those five pages' components and what they import (the browse view, its trail, the about pages'
  // heads and counts), 21 files, though nothing calls the glob and those pages need the network.
  // A page's component is the chunk a page's node imports under the name `_page` (Rollup's for `+page.svelte`); one of an
  // offline page's node is walked from that node, as before, and one of any other page is kept when that page is read.
  const otherPages = new Set();
  for (const [key, e] of Object.entries(manifest)) {
    if (!/\/nodes\/\d+\.js$/.test(key)) continue;
    const route = routeOf(key);
    if (route && OFFLINE_ROUTE.test(route)) continue;
    for (const k of e.imports ?? []) if (manifest[k]?.name === '_page') otherPages.add(k);
  }
  const walk = (key) => {
    if (seen.has(key)) return;
    seen.add(key);
    const e = manifest[key];
    if (!e) return;
    out.add(e.file);
    for (const f of e.css ?? []) out.add(f);
    for (const f of e.assets ?? []) out.add(f);
    for (const k of e.imports ?? []) walk(k);
    if (!isApp(key)) for (const k of e.dynamicImports ?? []) if (!otherPages.has(k)) walk(k);
  };
  // The stylesheets of a node and of everything it imports statically, and nothing else of them.
  const styled = new Set();
  const sheets = (key) => {
    if (styled.has(key)) return;
    styled.add(key);
    const e = manifest[key];
    if (!e) return;
    for (const f of e.css ?? []) out.add(f);
    for (const k of e.imports ?? []) sheets(k);
  };
  for (const [key, e] of Object.entries(manifest)) {
    if (e.isEntry && !/\/nodes\/\d+\.js$/.test(key)) walk(key);
    else if (/\/nodes\/\d+\.js$/.test(key)) {
      const route = routeOf(key);
      if (route && OFFLINE_ROUTE.test(route)) walk(key);
      else if (route && STYLE_ROUTE.test(route)) sheets(key);
    }
  }
  return [...out].sort();
}

/** The species page's own nodes: its page and the layout of its address (`species/[slug]/+layout.svelte`), both loaded to open it. */
export const SPECIES_NODES = /(^|\/)src\/routes\/species\/\[slug\]\/\+(page|layout)\.svelte$/;

/**
 * The species page's build files that the install does not fetch (round eighty-five; review-c C6): its node and
 * everything it imports, statically or on demand, less what `offlineBuild` already lists. The service worker fetches them
 * only when an update carries species pages over, so the offline page can open a page read before the update.
 *
 * @param {Record<string, { file: string; imports?: string[]; dynamicImports?: string[]; css?: string[]; assets?: string[]; isEntry?: boolean }>} manifest
 * @param {(key: string) => string | null} routeOf
 * @param {Iterable<string>} have the files the install fetches already
 * @returns {string[]}
 */
export function speciesBuild(manifest, routeOf, have = []) {
  const out = new Set();
  const seen = new Set();
  const walk = (key) => {
    if (seen.has(key)) return;
    seen.add(key);
    const e = manifest[key];
    if (!e) return;
    out.add(e.file);
    for (const f of e.css ?? []) out.add(f);
    for (const f of e.assets ?? []) out.add(f);
    for (const k of e.imports ?? []) walk(k);
    for (const k of e.dynamicImports ?? []) walk(k);
  };
  for (const key of Object.keys(manifest)) if (/\/nodes\/\d+\.js$/.test(key) && SPECIES_NODES.test(routeOf(key) ?? '')) walk(key);
  const held = new Set(have);
  // Only scripts and styles: an image or a font the page names is fetched as the page draws it.
  return [...out].filter((f) => !held.has(f) && /\.(js|css)$/.test(f)).sort();
}

/**
 * The route file a generated node re-exports, read from its source beside the build: its component's, where it has one.
 * A node with a universal load imports that first (`import * as universal from ".../+layout.ts"`); read as its route, the
 * root layout's node stopped matching OFFLINE_ROUTE when round 208 gave it one, and the install no longer fetched the
 * layout, its imports or the collection's code (round 210's fix of the r172b failure on merge6).
 */
export function routeFromNode(root, key) {
  const f = join(root, key);
  if (!existsSync(f)) return null;
  return routeFromSource(readFileSync(f, 'utf8'));
}
/** The same, from a node's source text. */
export function routeFromSource(src) {
  const m = /default as component\s*\}\s*from\s+["']([^"']*src\/routes\/[^"']+)["']/.exec(src) ?? /from\s+["']([^"']*src\/routes\/[^"']+)["']/.exec(src);
  return m ? m[1].replace(/^(\.\.\/)+/, '') : null;
}

/** The Vite plugin: the client build works the list out; the service worker's build reads it as `__OFFLINE_BUILD__`. */
export function offlineFiles() {
  let client = false;
  let root = process.cwd();
  return {
    name: 'cultifolio-offline-files',
    apply: 'build',
    config: () => ({ define: { __OFFLINE_BUILD__: 'null', __SPECIES_BUILD__: 'null' } }),
    configResolved(c) {
      root = c.root;
      client = !c.build.ssr;
      // The main (server) build's `define` is the object Kit hands to the worker's build once the client build is done.
      if (!client) globalThis.__cultifolioWorkerDefine = c.define;
    },
    closeBundle() {
      if (!client) return;
      const at = join(root, '.svelte-kit/output/client/.vite/manifest.json');
      const define = globalThis.__cultifolioWorkerDefine;
      if (!existsSync(at) || !define) {
        console.warn('offline-files: no client manifest or no server build to hand the list to; the service worker caches the whole build');
        return;
      }
      const manifest = JSON.parse(readFileSync(at, 'utf8'));
      const routeOf = (key) => routeFromNode(root, key);
      const files = offlineBuild(manifest, routeOf);
      const list = files.map((f) => `/${f}`);
      define.__OFFLINE_BUILD__ = JSON.stringify(list);
      const species = speciesBuild(manifest, routeOf, files).map((f) => `/${f}`);
      define.__SPECIES_BUILD__ = JSON.stringify(species);
      console.log(`offline-files: the service worker caches ${list.length} build files at install, and the species page's ${species.length} more when an update carries pages over`);
    }
  };
}
