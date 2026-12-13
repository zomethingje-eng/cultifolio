import { redirect } from '@sveltejs/kit';
/** /privacy is what people type (round twenty-eight, 14); Privacy is a page of its own since round 260 (the UX hand-off's 97). */
export function load() {
  redirect(301, '/about/privacy');
}
