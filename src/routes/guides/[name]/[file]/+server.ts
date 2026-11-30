import { error, redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { pictureOf } from '$lib/server/guides';

/** A guide's picture, by its name in the guide's folder: the build's own asset. */
export const GET: RequestHandler = ({ params }) => {
  const url = /^[A-Za-z0-9._-]+\.(jpe?g|png|webp)$/.test(params.file) ? pictureOf(params.name, params.file) : null;
  if (!url) error(404, 'No such picture in this guide.');
  redirect(302, url);
};
