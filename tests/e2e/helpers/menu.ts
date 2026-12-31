// Round 450: the More menu is five rows, three of them groups that open one at a time. A test that presses something inside
// a group opens the group first, as a reader does.
import { expect, type Page } from '@playwright/test';

export type MenuGroupName = 'Find a plant' | 'Your plants' | 'About';

/** With the menu open: its group of this name open. */
export async function menuGroup(page: Page, name: MenuGroupName): Promise<void> {
  const g = page.locator('#menu details.mgroup').filter({ has: page.locator('summary', { hasText: name }) });
  await expect(g).toHaveCount(1);
  if ((await g.getAttribute('open')) === null) await g.locator('summary').click();
  await expect(g).toHaveAttribute('open', '');
}
