/**
 * Why the editor may take a report down, and nothing else (GROWERS round 41). One list for the server, the desk and the
 * posting terms (round 411: it was typed three times). Each reads after "taken down by the editor: ". The two of round 411:
 * nothing in the seven covered advice that could hurt someone, or a report of three words.
 */
import { SLIP } from './slip';
export const DOWN_REASONS = [
  'not first-hand', 'selling something', 'about a person', 'abusive', 'not about this plant', 'a copyright complaint',
  'it could hurt a person or an animal',
  'it says too little to use: where, how long, or what you do',
  SLIP
] as const;
