/**
 * What a guide must hold to be posted (round 431; an outside review): one thing its writer says. How the plant was raised, the
 * month it was got and the counts of a log came from the record by themselves, and a guide of those alone was taken on to Post
 * and read as an account of growing it. Round 458: words in any one of its boxes, a plant that died no exception: a guide is
 * its grower's experience, and nobody can learn from "it died" alone. A post of an older format is held to the rule it was
 * written under. One rule for the form's Preview and the server's post; `checkReport` stays the shape of the document. Pure.
 */
import type { Report } from './report';

/** Every box a grower writes in. */
export const BOXES = ['words', 'lightWords', 'waterWords', 'winterWords', 'wrong', 'tips'] as const;
export const SAY_ONE = 'Write in one of the boxes, whichever you like: how it has gone, its light, its water, its winter, what went wrong, or your tips.';
export const saysSomething = (r: Report): boolean => BOXES.some((k) => !!r[k]?.trim()) || (r.format < 6 && (r.kind === 'loss' || !!r.stoodMonths));
