/**
 * A plant cannot have stood in a place longer than its grower has had it (round 406; the reviewer's reply 106, 4). Where the
 * two answers are more than a year apart, the form asks which is right, beside the box and before the preview. It changes
 * neither: the grower does. The month it was got comes first, from the record or as typed; else the years held.
 */
import { ageWords } from './card';

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const count = (month: string) => Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7));
const isMonth = (m: string | null | undefined): m is string => !!m && /^\d{4}-\d{2}/.test(m);

export type Stood = {
  stoodMonths: number | undefined;
  /** The month the plant was got, or a batch sown or started (YYYY-MM, a day after it allowed). */
  since: string | null | undefined;
  /** The years held as the grower gave them, in months; read only where no month is given. */
  heldMonths?: number | null;
  /** The day of writing, or of the loss. */
  until: string;
  /** A batch's word for its start; null for a plant. */
  batch: 'sown' | 'started' | null;
  /** Round 411: a plant that moves with the seasons has not "stood there"; it has been grown so. */
  seasons?: boolean;
};

export function stoodQuestion(x: Stood): string | null {
  if (!x.stoodMonths) return null;
  const held = isMonth(x.since) ? count(x.until) - count(x.since) : x.heldMonths ?? null;
  if (held == null || x.stoodMonths - held <= 12) return null;
  const month = isMonth(x.since) ? `${MON[Number(x.since.slice(5, 7)) - 1]} ${x.since.slice(0, 4)}` : null;
  const had = month ? (x.batch ? `they were ${x.batch} in ${month}` : `you got it in ${month}`) : `you held it ${held < 1 ? 'under a month' : ageWords(held)}`;
  return `You say ${x.batch ? 'they' : 'it'} ${x.seasons ? `${x.batch ? 'were' : 'was'} grown so for` : 'stood there'} ${ageWords(x.stoodMonths)}, and that ${had}. Which is right?`;
}
