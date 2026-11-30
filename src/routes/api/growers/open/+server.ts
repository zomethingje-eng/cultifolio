import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { postingOpen, NOT_YET } from '$lib/server/growers';

/** Whether posting is open: it opens once the editor's secret is set on the Worker (GROWERS 35 d). */
export const GET: RequestHandler = async ({ platform }) => json(postingOpen(platform) ? { open: true } : { open: false, words: NOT_YET }, { headers: { 'cache-control': 'no-store' } });
