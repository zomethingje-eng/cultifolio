/** Whether a forecast day's lowest hour, or the six hours it lies in, is over (round 403). False where the forecast does not say when it is. */
export function lowIsOver(d: { tminAt?: string }, now: number): boolean {
  if (!d.tminAt) return false;
  const [from, to] = d.tminAt.split('/');
  const end = to ? Date.parse(to) : Date.parse(from) + 3600_000;
  return Number.isFinite(end) && end <= now;
}
