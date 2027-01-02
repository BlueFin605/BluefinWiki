import type { Locator, Page } from '@playwright/test';
import { test, expect } from '../fixtures/page-tree';
import { openTreeDrawer, sidebar } from './helpers';

const ITEMS = ['nav-admin', 'nav-settings', 'sign-out'];

async function expectWithinViewport(page: Page, locator: Locator): Promise<void> {
  const box = (await locator.boundingBox())!;
  const viewport = page.viewportSize()!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
  expect(box.y + box.height).toBeLessThanOrEqual(viewport.height);
}

async function expectPanelItems(page: Page): Promise<void> {
  for (const id of ITEMS) {
    const item = page.getByTestId(id);
    await expect(item).toBeVisible();
    // The phone drawer slides in, so wait for it to arrive.
    await expect.poll(async () => (await item.boundingBox())!.x).toBeGreaterThanOrEqual(0);
    await expectWithinViewport(page, item);
    expect((await item.boundingBox())!.height, id).toBeGreaterThanOrEqual(48);
  }
  await expect(page.getByTestId('app-version')).toHaveText('Version dev');
  await expectWithinViewport(page, page.getByTestId('app-version'));
}

test.describe('Side panel', () => {
  test('wide: Admin, Settings, email, version and Sign out sit under the tree', async ({ page, pageTree }) => {
    await page.goto(`/pages/${pageTree.rootGuid}`);
    await expectPanelItems(page);
    await expect(sidebar(page).getByText('dev@example.com')).toBeVisible();
    await expect(page.getByRole('button', { name: 'User menu' })).toHaveCount(0);

    await page.getByTestId('nav-settings').click();
    await expect(page).toHaveURL(/\/settings$/);
  });

  test('wide: on a short window the tree scrolls by itself and the items stay in view', async ({ page, pageTree }) => {
    await page.setViewportSize({ width: 1200, height: 360 });
    await page.goto(`/pages/${pageTree.rootGuid}`);
    await expectPanelItems(page);
    const tree = page.locator('.page-tree');
    const treeBox = (await tree.boundingBox())!;
    const navBox = (await page.locator('wiki-side-nav').boundingBox())!;
    expect(treeBox.y + treeBox.height).toBeLessThanOrEqual(navBox.y + 1);
    expect(await tree.evaluate((el) => getComputedStyle(el).overflowY)).toBe('auto');
  });

  test('phone: the menu button opens the panel, and choosing an item leaves it', async ({ page, pageTree }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/pages/${pageTree.rootGuid}`);
    await expect(page.getByTestId('nav-settings')).toBeHidden();

    await openTreeDrawer(page);
    await expect(sidebar(page)).toHaveClass(/mat-drawer-opened/);
    await expectPanelItems(page);

    await page.getByTestId('nav-admin').click();
    await expect(page).toHaveURL(/\/admin$/);
    await page.getByRole('button', { name: 'Back to pages' }).click();
    await expect(page).toHaveURL(/\/pages$/);
    await expect(sidebar(page)).not.toHaveClass(/mat-drawer-opened/);
  });

  test('Sign out leaves the pages for sign-in', async ({ page, pageTree }) => {
    // The sign-in page is outside the local stack, so stand in for it.
    await page.route('https://auth.dev.bluefinwiki.bluefin605.com/**', (route) =>
      route.fulfill({ contentType: 'text/html', body: '<h1>Sign in</h1>' }),
    );
    await page.goto(`/pages/${pageTree.rootGuid}`);
    await page.getByTestId('sign-out').click();
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  });
});
