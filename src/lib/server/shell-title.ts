/**
 * The served title of a page drawn only in the browser (round 188; the review hand-off's 73.2): /plants and /today, and
 * the collection's other pages, are a shell the server sends without a `<title>`, so a tab, a bookmark or a history
 * entry opened before the scripts run said nothing. The shell gets the page's own title, the one its `<svelte:head>` sets
 * once it runs (Svelte sets `document.title`, so there is still one title). A page whose HTML has a title is left alone.
 */
const SHELLS: ReadonlyArray<[RegExp, string]> = [
  [/^\/plants\/new(\/|$)/, 'Add plant'],
  [/^\/plants(\/|$)/, 'My plants'],
  [/^\/today(\/|$)/, 'Today'],
  [/^\/places(\/|$)/, 'Spaces'],
  [/^\/propagation(\/|$)/, 'Propagation'],
  [/^\/labels(\/|$)/, 'Labels'],
  [/^\/sync(\/|$)/, 'Sync'],
  [/^\/backup(\/|$)/, 'Backup']
];
export function shellTitle(path: string): string | null {
  const hit = SHELLS.find(([re]) => re.test(path));
  return hit ? `${hit[1]} · Cultifolio` : null;
}
/** The chunk with the shell's title put before `</head>`, where the head has none; any other chunk as it is. */
export function withShellTitle(html: string, path: string): string {
  const end = html.indexOf('</head>');
  if (end < 0 || /<title[\s>]/.test(html.slice(0, end))) return html;
  const t = shellTitle(path);
  return t ? `${html.slice(0, end)}<title>${t}</title>${html.slice(end)}` : html;
}
