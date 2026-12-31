/**
 * What a guide may hold and what is never in one, apart from the reader and its checks (round 368): /about/how prints these
 * two lists, and loaded the whole of report.ts for them.
 */
import type { Report } from './report';

/** The allow-list: the fields a guide may hold, and nothing else. /about/how prints it from here (round 141). */
export const ALLOWED: readonly (keyof Report)[] = ['format', 'draft', 'kind', 'basis', 'subject', 'species', 'written', 'setting', 'stoodMonths', 'hemisphere', 'climate', 'raised', 'since', 'entry', 'count', 'plants', 'status', 'light', 'watered', 'waterings', 'dryMonths', 'germination', 'cold', 'flowered', 'fed', 'size', 'form', 'medium', 'mounted', 'water', 'sun', 'waterWords', 'lightWords', 'winterWords', 'cause', 'words', 'asked', 'wrong', 'tips', 'genusOthers', 'photo', 'evidence', 'licence'];
/** What is never in a guide, said on the preview and on /about/how (rounds 38 and 41). */
export const NEVER = ['your town or coordinates', 'plant numbers', 'sources and prices', 'your notes', 'your other plants'] as const;
