/**
 * Round 299 (the species page split): the late parts' styles stay in the page's own stylesheet. A page's late parts
 * (src/lib/ui/ref/late.ts) arrive as a chunk of their own, and Vite would give that chunk its own stylesheet, fetched
 * with its code: the server's markup would paint unstyled until then. So:
 * - `virtual:late-css` is one stylesheet of every late component's compiled styles (each compiled first, by
 *   `this.load`, so its styles are the ones its markup is scoped by), imported by the page, whose stylesheet it joins;
 * - in the client's build, each late component's own style import is an empty script, not a stylesheet: its chunk
 *   carries none, so no rule is fetched twice, nor late in the cascade, and Kit names no late stylesheet among the page's
 *   first files (an emptied stylesheet was still an asset of its own, and Kit named it).
 * The server's build keeps the style modules as they were (it draws no stylesheet of its own).
 * Served (the dev server, the unit tests' mounts), there is no first download to keep them out of: the sheet is empty and
 * each late component keeps its own styles, as any component does (a served module's compiled styles are not there to be
 * gathered: `this.load` gives no `meta.svelte.css` when serving).
 */
import { resolve } from 'node:path';

// Every component whose code is reached only through a late part (Koppen's WalterLieth too; UnitSwitch and Term are
// also the page's own, so their styles are already there): r299 holds that no late chunk carries a stylesheet.
export const LATE_COMPONENTS = ['src/lib/ui/ref/YearPanel.svelte', 'src/lib/ui/Climograph.svelte', 'src/lib/ui/ref/Koppen.svelte', 'src/lib/ui/ref/WalterLieth.svelte'];
const ID = 'virtual:late-css';
const RESOLVED = '\0virtual:late-css.css';
const EMPTY = '\0late-css-none.js';

/** @returns {import('vite').Plugin} */
export function lateCss(root = process.cwd()) {
  const files = LATE_COMPONENTS.map((f) => resolve(root, f).replaceAll('\\', '/'));
  const isLateStyle = (id) => {
    const m = /^(.*\.svelte)\?svelte&type=style&lang\.css$/.exec(id.replaceAll('\\', '/'));
    return !!m && files.includes(m[1]);
  };
  let build = false;
  return {
    name: 'cultifolio:late-css',
    enforce: 'pre',
    configResolved(config) { build = config.command === 'build'; },
    resolveId(id) {
      if (id === ID) return RESOLVED;
      if (build && this.environment?.config?.consumer === 'client' && isLateStyle(id)) return EMPTY;
      return undefined;
    },
    async load(id) {
      if (id === RESOLVED) {
        if (!build) return '';
        const parts = [];
        for (const f of files) {
          const info = await this.load({ id: f });
          const css = info.meta?.svelte?.css?.code;
          if (!css) this.error(`late-css: no compiled styles for ${f}`);
          parts.push(`/* ${f.slice(f.indexOf('/src/') + 1)} */\n${css}`);
        }
        return parts.join('\n');
      }
      if (id === EMPTY) return 'export {};';
      return undefined;
    }
  };
}

/**
 * The plugins that decide what a page's modules resolve to, in the one list both the app's Vite (vite.config.ts) and the
 * unit tests' mount helper (tests/unit/helpers/mount.ts) read, so a mounted page resolves what the built page resolves.
 * @returns {import('vite').Plugin[]}
 */
export function pagePlugins(root = process.cwd()) {
  return [lateCss(root)];
}
