/**
 * Round 257 (r189b 4's second sighting, round 257's gate b): its own module, so the species page's "Write a report" box
 * reads it at once. It came with ./moments, loaded on demand, and under load the box drew no loss offer for 10 s and said
 * "You have no plant of it in your record" of a plant that died (rule 2).
 */
/**
 * Whether the loss offer is answered: "Not now", or a loss report posted. A plant whose report says it was growing is
 * offered the loss report all the same (65.16), in its own words. A report kept before round 173 named no kind, and
 * counts as answered, as it did.
 */
export function lossAnswered(kept: Record<string, unknown> | null | undefined): boolean {
  if (!kept) return false;
  if (kept.declined === true) return true;
  return typeof kept.rid === 'string' && kept.reportKind !== 'growing';
}
