// Round 350: how safari-probe.mjs prints /growers' ten opens (reply 45), apart from the probe so a test reads it without
// starting Safari. Each of the ten is the open script's answer: { ms, how } read from a window's own clock (how 'a window'),
// { ms, after, how: 'polled' } read between two polls of the top window's clock, { none } with why, or an error's words.
// The run of 20 December printed ten blanks: the frame it used never loaded (the site refuses to be framed), each answer
// was null, and null joined as nothing. Now every one says a figure or why there is none.

/** One of the ten as the summary prints it: its ms, how it was read, or why there is none (round 350: never a blank). */
export function openWords(v) {
  if (typeof v === 'string') return v;
  if (!v || typeof v !== 'object') return `none (${v === null ? 'null' : typeof v} came back)`;
  if (typeof v.ms === 'number') return v.how === 'polled' ? `${v.after ?? '?'} to ${v.ms} (polled)` : `${v.ms}`;
  return `none (${v.none ?? 'no reason given'})`;
}
/** The ten's line and the slowest (an upper bound where polled). */
export function openSummary(times) {
  const ms = times.filter((v) => v && typeof v === 'object' && typeof v.ms === 'number').map((v) => v.ms);
  return [`- the ten, in ms: ${times.map(openWords).join(', ')}`, `- the slowest: ${ms.length ? `${Math.max(...ms)} ms` : 'none read'}; over the 1,000 ms ceiling: ${ms.filter((t) => t > 1000).length}; read: ${ms.length} of ${times.length}`];
}
