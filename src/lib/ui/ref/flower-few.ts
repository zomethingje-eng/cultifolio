/**
 * Round 418: whether a page counts fewer than ten flowering observations, by the count its own chart or sentence reads. Only then does a
 * flowering time from a published flora stand beside it (the reviewer's reply 118); a page not counted at all is one of them.
 */
import { FLOWER_FEW } from '$dossier/lists';
import { floweringView } from './links-words';

export function fewFlowering(d: Parameters<typeof floweringView>[0]): boolean {
  const v = floweringView(d);
  return !(v.state === 'read' && v.total >= FLOWER_FEW);
}
