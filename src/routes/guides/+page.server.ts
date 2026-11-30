import type { PageServerLoad } from './$types';
import { guides } from '$lib/server/guides';

export const load: PageServerLoad = () => ({ guides: guides().map((g) => ({ name: g.name, title: g.head.title, by: g.head.by, covers: g.head.covers, written: g.head.updated ?? g.head.written })) });
