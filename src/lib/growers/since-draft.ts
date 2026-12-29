/**
 * What a plant's or a batch's record has gained since a report's draft was kept (round 442; an outside review): a draft came back
 * "as you left it" with waterings and a cold night in it that the grower had logged since and not seen on the form. The draft keeps
 * what the record held for each part of the report (`factsOf`); on its return the parts new or changed are named, each to leave out.
 * A draft kept before this round holds no such list, and nothing is said of it. A part the record no longer holds is not named: it is
 * in no report.
 */
import type { Chip } from './from-record';
import type { Report } from './report';

type Facts = Partial<Record<Chip, string>> & { basis?: string };
/** The parts of a report from the record, as its chips divide it; "in the last year" (`fed`) and the counts are read by `sinceDraft` below. */
export function factsOf(r: Report): Facts {
  const parts: Array<[Chip, unknown]> = [
    ['raised', r.raised], ['since', r.since], ['count', r.count], ['light', r.light], ['watered', r.waterings], ['dryMonths', r.dryMonths], ['germination', r.germination],
    ['floor', r.cold?.floorC], ['coldest', r.cold?.cameThrough?.lowC], ['flowered', r.flowered], ['fed', r.fed?.lastYear], ['size', r.size], ['form', r.form], ['evidence', r.evidence]
  ];
  return { basis: r.basis, ...Object.fromEntries(parts.filter(([, v]) => v != null).map(([k, v]) => [k, JSON.stringify(v)])) };
}

/** The parts new or changed since `had` was kept, and whether a report from memory is now one from the record. */
export function sinceDraft(had: unknown, now: Report): { chips: Chip[]; nowRecord: boolean } {
  if (!had || typeof had !== 'object') return { chips: [], nowRecord: false };
  const was = had as Facts, is = factsOf(now);
  // The feeds of the last year grow fewer as the days pass, with nothing logged.
  const fewer = (k: string) => k === 'fed' && Number(is.fed) < Number(was.fed ?? 0);
  const chips = (Object.keys(is) as Array<Chip | 'basis'>).filter((k): k is Chip => k !== 'basis' && is[k] !== was[k] && !fewer(k));
  return { chips, nowRecord: was.basis === 'memory' && now.basis === 'record' };
}
