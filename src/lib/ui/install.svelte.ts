/**
 * The browser's own install prompt, kept from the first load (round 177; the review hand-off's 70.7 and 70.8): "Install"
 * is a button wherever the browser offers one (My plants' storage line, /backup, Settings, More), not advice with no
 * control. Until round 176 the prompt was kept only by the install bar, from the second day, and the app never asked the
 * browser again to keep its storage after an install, which Chromium weighs.
 *
 * Imported by the install bar, which every page draws, so the listener is set on the first load. Nothing is sent.
 */
import { askToKeepNow } from './keep-ask';

type BIP = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> };

export const install = $state({
  /** The browser has handed over its prompt: an Install button can be shown. */
  available: false,
  /** The bar's day has come and it is not put away (`InstallBar`): with `available`, the bar is drawn. */
  due: false,
  /** Installed in this visit (the browser's `appinstalled`). */
  installed: false,
  /** The browser's answer to the ask made on install: null until it answers. */
  kept: null as boolean | null
});
let deferred: BIP | null = null;

/** Running inside an installed app (display-mode standalone, or Safari's Home Screen app). */
export function standalone(): boolean {
  if (typeof window === 'undefined') return false;
  try { return matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true; } catch { return false; }
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e as BIP;
    install.available = true;
  });
  // Installed: ask the browser again to keep the storage, outside the month's rule (Chromium decides without asking the
  // grower, and being installed is one of the things it weighs).
  window.addEventListener('appinstalled', () => {
    install.installed = true;
    install.available = false;
    deferred = null;
    void askToKeepNow('installed').then((ok) => { if (ok !== null) install.kept = ok; }, () => {});
  });
}

/** The browser's prompt, from a press. Resolves to what the grower chose, or null where the browser offered none. */
export async function promptInstall(): Promise<'accepted' | 'dismissed' | null> {
  const d = deferred;
  if (!d) return null;
  await d.prompt();
  const { outcome } = await d.userChoice;
  deferred = null;
  install.available = false;
  return outcome;
}
