/** robots.txt read as RFC 9309 reads it (round 169's r169d; shared with r254b in round 254). */
/** RFC 9309, section 2.2.2: the most specific (longest) matching rule decides; on a tie Allow wins; none matching allows. */
export function allowed(txt: string, address: string): boolean {
  const rules: { allow: boolean; pat: string }[] = [];
  for (const line of txt.split('\n')) {
    const m = /^(Allow|Disallow):\s*(\S*)\s*$/i.exec(line.trim());
    if (m && m[2]) rules.push({ allow: m[1].toLowerCase() === 'allow', pat: m[2] });
  }
  let best: { allow: boolean; len: number } | null = null;
  for (const r of rules) {
    const end = r.pat.endsWith('$');
    const body = (end ? r.pat.slice(0, -1) : r.pat).split('*').map((x) => x.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*');
    if (!new RegExp('^' + body + (end ? '$' : '')).test(address)) continue;
    if (!best || r.pat.length > best.len || (r.pat.length === best.len && r.allow)) best = { allow: r.allow, len: r.pat.length };
  }
  return best ? best.allow : true;
}
