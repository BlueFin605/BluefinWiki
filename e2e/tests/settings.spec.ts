import { test, expect } from '@playwright/test';

test.describe('Settings page', () => {
  test('display name can be changed and saved', async ({ page }) => {
    await page.goto('/settings');
    const input = page.getByLabel('Display Name');
    const newName = `E2E Admin ${Date.now()}`;
    await input.fill(newName);

    const save = page.getByRole('button', { name: 'Save', exact: true });
    await expect(save).toBeEnabled();
    await save.click();

    await expect(page.getByText('Display name saved.')).toBeVisible();
  });

  test('shows the version and offers to check for a new one', async ({ page }) => {
    await page.goto('/settings');
    await expect(page.getByTestId('app-version')).toContainText('Version dev');
    await expect(page.getByTestId('check-for-updates')).toBeVisible();
    // Sign out lives in the side panel only.
    await expect(page.getByTestId('sign-out')).toHaveCount(0);
  });

  test('the old /profile address lands on Settings', async ({ page }) => {
    await page.goto('/profile');
    await expect(page).toHaveURL(/\/settings$/);
    await expect(page.locator('h1')).toHaveText('Settings');
  });
});
