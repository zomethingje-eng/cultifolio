/**
 * Round 299: the server's renderer for the page's late parts (src/lib/ui/ref/late.ts). Imported by the species page's
 * server only, so neither svelte/server nor the parts' code is in any client chunk by this path. Each part is drawn with
 * the props the page gives it, as the page's own render drew it before the split.
 */
import { render } from 'svelte/server';
import type { Component } from 'svelte';
import { lateServer, type LateName } from '$lib/ui/ref/late';
import { YearPanel, Climograph, Koppen } from '$lib/ui/ref/year-late';

const PARTS: Record<LateName, Component<Record<string, unknown>>> = {
  YearPanel: YearPanel as unknown as Component<Record<string, unknown>>,
  Climograph: Climograph as unknown as Component<Record<string, unknown>>,
  Koppen: Koppen as unknown as Component<Record<string, unknown>>
};

// Each part's `$props.id()` ids under a prefix of its own (`tip-koppen-s1`): a render of its own starts its own count, and
// without one a part's ids repeated the page's (the split's first draft drew a second `tip-s1`). The client reads each
// id back from the server's markup as it hydrates, so it needs no prefix of its own.
lateServer.render = (name, props) => render(PARTS[name], { props, idPrefix: name.toLowerCase() }).body;
