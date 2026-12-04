/**
 * r213a: the growers' registry copies are kept 30 days (round 213; the review hand-off's 79.3, the owner's lifecycle rule
 * of 4 December 2026: "growers-registry-30-days" on the bucket, prefix growers/v1/registry/, deleting each object 30
 * days after it is written; growers/v1/log/ has no rule).
 *
 * 1. /about/how's #registry-copy says a day's copy of the registry is kept 30 days and the editor's acts are kept.
 * 2. The code writes the day's copy under the prefix the rule names, and the editor's acts under another, which no rule
 *    reaches: the sentence is true of the copies as written.
 *
 * On d13bcc2 + rounds 201 to 211: 1 FAILED (the page said nothing of how long a copy is kept).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const how = readFileSync(new URL('../../src/routes/about/how/+page.svelte', import.meta.url), 'utf8');
const server = readFileSync(new URL('../../src/lib/server/growers.ts', import.meta.url), 'utf8');
const RULE_PREFIX = 'growers/v1/registry/';

describe('r213a: the registry copies kept 30 days', () => {
  it('1. /about/how says so', () => {
    const item = /<li id="registry-copy">([\s\S]*?)<\/li>/.exec(how)?.[1] ?? '';
    expect(item).toContain("Each day's copy of the registry is kept 30 days, then deleted by the storage's own rule; the copies of the editor's acts are kept.");
  });
  it('2. the day\'s copy is under the rule\'s prefix, the editor\'s acts are not', () => {
    expect(server).toContain('`' + RULE_PREFIX + '${day}.json`');
    const puts = [...server.matchAll(/r2\.put\(`([^`$]+)/g)].map((m) => m[1]);
    expect(puts).toContain(RULE_PREFIX);
    expect(puts.filter((p) => p.startsWith('growers/v1/log/'))).not.toHaveLength(0);
    for (const p of puts.filter((p) => p !== RULE_PREFIX)) expect(p.startsWith(RULE_PREFIX)).toBe(false);
  });
});
