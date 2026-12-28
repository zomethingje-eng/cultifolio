/**
 * What a report must hold to be posted (round 431; an outside review): one thing its writer says. How the plant was raised, the
 * month it was got and the counts of a log came from the record by themselves, and a report of those alone was taken on to Post
 * and read as an account of growing it. A loss says something with no words. One rule for the form's Preview and the server's
 * post; `checkReport` stays the shape of the document alone. Pure.
 */
import type { Report } from './report';

export const SAY_ONE = 'Say one thing about it: how you grow it, how long it has stood there, or what went wrong.';
export const saysSomething = (r: Report): boolean => r.kind === 'loss' || !!r.stoodMonths || [r.words, r.wrong, r.waterWords, r.lightWords].some((w) => !!w?.trim());
