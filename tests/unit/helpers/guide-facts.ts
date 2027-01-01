/**
 * Every fact a guide's card says, in one list (round 458: the card's one line of facts became labelled rows): what belongs to no
 * row, then each row's, whether the grower chose it or put it in from their log or only set it. For the older tests, which ask only whether it is said.
 */
import { aboutFacts, guideRows } from '$lib/growers/card';
import type { Report } from '$lib/growers/report';

export const factsLine = (r: Report, temp: (c: number) => string): string[] => [...aboutFacts(r), ...guideRows(r, temp).flatMap((x) => [...x.facts, ...x.log, ...x.set])];
