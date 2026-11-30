/**
 * The guides (round 141; GROWERS rounds 33 b and 37): the files in guides/<name>/ read into the build, each checked by
 * `readGuide` as scripts/check-guides.ts checks them at the gate; a guide whose head does not hold is not served. Their
 * pictures are the build's own assets, by name in the guide's folder.
 */
import { readGuide, guideFor, type Guide } from '$lib/growers/guide';

const files = import.meta.glob('/guides/*/guide.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const pictures = import.meta.glob('/guides/*/*.{jpg,jpeg,png,webp}', { query: '?url', import: 'default', eager: true }) as Record<string, string>;

const all: Guide[] = Object.entries(files)
  .map(([path, text]) => readGuide(path.split('/')[2], text))
  .flatMap((r) => (r.ok ? [r.guide] : []))
  .sort((a, b) => ((a.head.updated ?? a.head.written) < (b.head.updated ?? b.head.written) ? 1 : -1));

export const guides = (): readonly Guide[] => all;
export const guideNamed = (name: string): Guide | null => all.find((g) => g.name === name) ?? null;
export const guideForSpecies = (species: { name: string; family?: string | null }) => guideFor(all, species);
/** A picture of a guide's own folder, as the build serves it; null for a name the folder does not hold. */
export const pictureOf = (name: string, file: string): string | null => pictures[`/guides/${name}/${file}`] ?? null;
