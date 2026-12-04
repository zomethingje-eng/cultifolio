/**
 * The Atom feed of /changes (round 179; the review hand-off's 74.7 and 74.11), from `ROUNDS`: newest first, one entry a
 * round, as /changes lists them. An entry's title is the round's reader sentence, its content the round's lines, its link
 * the round on /changes, and a second link its full record. Its time is the day the record was finished (the list keeps
 * no hour), written as that day's start in UTC. Nothing else is in it.
 */
import { ROUNDS, recordHref, roundHref, type Round } from './rounds';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const at = (ymd: string) => `${ymd}T00:00:00Z`;

export const FEED_PATH = '/changes.atom';

export function atomOf(origin: string, rounds: readonly Round[] = ROUNDS, count = 50): string {
  const list = rounds.slice(0, count);
  const updated = list[0] ? at(list[0].date) : '2026-01-01T00:00:00Z';
  const entries = list.map((r) => [
    '  <entry>',
    `    <id>${esc(`${origin}${roundHref(r.n)}`)}</id>`,
    `    <title>Round ${r.n}: ${esc(r.reader)}</title>`,
    `    <updated>${at(r.date)}</updated>`,
    `    <link rel="alternate" type="text/html" href="${esc(`${origin}${roundHref(r.n)}`)}"/>`,
    `    <link rel="related" type="text/html" href="${esc(recordHref(r.n))}" title="The full record of round ${r.n}"/>`,
    `    <content type="html">${esc(`<ul>${r.lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>`)}</content>`,
    '  </entry>'
  ].join('\n'));
  return [
    '<?xml version="1.0" encoding="utf-8"?>',
    '<feed xmlns="http://www.w3.org/2005/Atom">',
    `  <id>${esc(`${origin}/changes`)}</id>`,
    '  <title>Cultifolio: what changed</title>',
    '  <subtitle>What changed for a reader, round by round. Each entry links its full record.</subtitle>',
    `  <updated>${updated}</updated>`,
    `  <link rel="self" type="application/atom+xml" href="${esc(`${origin}${FEED_PATH}`)}"/>`,
    `  <link rel="alternate" type="text/html" href="${esc(`${origin}/changes`)}"/>`,
    '  <author><name>Cultifolio</name></author>',
    ...entries,
    '</feed>',
    ''
  ].join('\n');
}
