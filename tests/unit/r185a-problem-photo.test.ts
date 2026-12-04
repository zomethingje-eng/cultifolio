/**
 * Round 185 (track B's request from round 176, the hand list; docs/REVIEW-ROUND-185.md): a reported problem with "A
 * photograph" reaches the editor's desk carrying the photograph's source and id, the pair a hand-list entry is keyed by.
 *
 * 1. What a reader's browser sends is read by rule: one of the page's three sources and an id of that source's form
 *    (iNaturalist a number, GBIF an occurrence and a place, Commons "File:…"); anything else is refused with why, never
 *    guessed at (rule 3).
 * 2. The source's page is worked out from the pair by rule, and the hand list's line for it is one the hand list accepts
 *    once the editor adds why and the day.
 * 3. The desk's store keeps the pair with a photograph's problem alone, and the desk lists it.
 * 4. The form sends the pick, the endpoint refuses a pair that does not hold, the desk shows it with its line.
 *
 * On 91563a7 + e231f7e: FAILED (no problem-photo module; the store kept no photograph; the form had no list).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { readProblemPhoto, problemPhotoLink, handListLine } from '$lib/growers/problem-photo';
import { checkHandEntry } from '$lib/core/hand-list';
import { registryOp } from '$lib/server/growers-do';

function fakeStorage() {
  const m = new Map<string, unknown>();
  return {
    m,
    async get<T>(keys: string[]) { const out = new Map<string, T>(); for (const k of keys) if (m.has(k)) out.set(k, structuredClone(m.get(k)) as T); return out; },
    async put(e: Record<string, unknown>) { for (const [k, v] of Object.entries(e)) m.set(k, structuredClone(v)); },
    async list<T>(o: { prefix?: string } = {}) { return new Map([...m].filter(([k]) => k.startsWith(o.prefix ?? '')).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => [k, structuredClone(v)])) as Map<string, T>; },
    async delete(keys: string | string[]) { for (const k of typeof keys === 'string' ? [keys] : keys) m.delete(k); }
  };
}

describe('r185a: a photograph named in a problem', () => {
  it('1: read by rule, refused where it does not hold', () => {
    expect(readProblemPhoto(undefined)).toBeNull();
    expect(readProblemPhoto({ src: 'inat', id: '123456' })).toEqual({ src: 'inat', id: '123456' });
    expect(readProblemPhoto({ src: 'gbif', id: '6334963661:1' })).toEqual({ src: 'gbif', id: '6334963661:1' });
    expect(readProblemPhoto({ src: 'commons', id: 'File:Albuca fastigiata in Hobart.jpg' })).toEqual({ src: 'commons', id: 'File:Albuca fastigiata in Hobart.jpg' });
    for (const bad of [{ src: 'user', id: '1' }, { src: 'inat', id: 'abc' }, { src: 'inat', id: '' }, { src: 'gbif', id: 'x:1' }, { src: 'commons', id: 'Albuca.jpg' }, { src: 'commons', id: 'File:a\u0000b' }, { src: 'commons', id: 'File:' + 'a'.repeat(400) }, 'inat:1'])
      expect(typeof readProblemPhoto(bad), JSON.stringify(bad)).toBe('string');
  });

  it("2: the source's page by rule, and the hand list's line", () => {
    expect(problemPhotoLink({ src: 'inat', id: '123456' })).toBe('https://www.inaturalist.org/photos/123456');
    expect(problemPhotoLink({ src: 'gbif', id: '6334963661:1' })).toBe('https://www.gbif.org/occurrence/6334963661');
    expect(problemPhotoLink({ src: 'commons', id: 'File:Albuca fastigiata in Hobart.jpg' })).toBe('https://commons.wikimedia.org/wiki/File:Albuca_fastigiata_in_Hobart.jpg');
    const line = JSON.parse(handListLine({ src: 'gbif', id: '6334963661:1' }, 'copiapoa-cinerea'));
    expect(line).toEqual({ src: 'gbif', id: '6334963661:1', do: 'not shown', page: 'copiapoa-cinerea', why: '', day: '' });
    expect(checkHandEntry(line, 'photos')).toBe('why'); // the editor's to finish
    expect(checkHandEntry({ ...line, why: 'a specimen sheet, not the plant', day: '2026-12-04' }, 'photos')).toBeNull();
  });

  it("3: the desk's store keeps the pair with a photograph's problem alone", async () => {
    const s = fakeStorage();
    const base = { op: 'problem' as const, slug: 'copiapoa-cinerea', what: 'Not this plant.', where: '', ip: '203.0.113.9', day: '2026-12-04' };
    await registryOp(s, { ...base, id: 'paaaaaaaaaaa1', part: 'photograph', photo: { src: 'inat', id: '123456' }, now: '2026-12-04T10:00:01.000Z' });
    await registryOp(s, { ...base, id: 'paaaaaaaaaaa2', part: 'map', photo: { src: 'inat', id: '999' }, now: '2026-12-04T10:00:02.000Z' });
    const d = (await registryOp(s, { op: 'desk' })) as { problems: Array<{ id: string; photo?: unknown }> };
    expect(d.problems.find((p) => p.id === 'paaaaaaaaaaa1')!.photo).toEqual({ src: 'inat', id: '123456' });
    expect(d.problems.find((p) => p.id === 'paaaaaaaaaaa2')!.photo).toBeUndefined();
  });

  it('4: the form sends the pick, the endpoint refuses a pair that does not hold, the desk shows it', () => {
    const form = readFileSync('src/lib/ui/ref/PageProblem.svelte', 'utf8');
    expect(form).toMatch(/<select id="problem-photo" bind:value=\{pick\}>\s*<option value="">Not one in particular<\/option>/);
    expect(form).toMatch(/\.\.\.\(picked \? \{ photo: \{ src: picked\.src, id: picked\.id \} \} : \{\}\)/);
    const api = readFileSync('src/routes/api/problem/+server.ts', 'utf8');
    expect(api).toMatch(/const photo = part === 'photograph' \? readProblemPhoto\(body\.photo\) : null;/);
    expect(api).toMatch(/refuse\(400, `which photograph: \$\{photo\}`, \{ field: 'photo' \}\)/);
    const desk = readFileSync('src/routes/desk/+page.svelte', 'utf8');
    expect(desk).toMatch(/id="problem-photo-\{p\.id\}">The photograph, as the page listed it:/);
    expect(desk).toMatch(/\{handListLine\(ph, p\.slug\)\}/);
    expect(readFileSync('src/routes/species/[slug]/+page.svelte', 'utf8')).toMatch(/<PageProblem slug=\{d\.slug\} name=\{d\.name\.scientific\} photos=\{photos\.flatMap/);
  });
});
