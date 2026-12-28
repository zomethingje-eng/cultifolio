/** The writer's news of this visit (round 424), shared by the pages that say it, so a second page asks nothing again. */
import type { News } from './news';

export const news = $state<{ asked: boolean; items: News[]; read: boolean }>({ asked: false, items: [], read: false });
