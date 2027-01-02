import { test, expect } from '@playwright/test';

/** Each full-page screen, its back control, and where that goes. */
const ROUTES = [
  { route: '/settings', label: 'Back to pages', to: /\/pages$/ },
  { route: '/admin', label: 'Back to pages', to: /\/pages$/ },
  { route: '/admin/users', label: 'Back to admin', to: /\/admin$/ },
  { route: '/admin/invitations', label: 'Back to admin', to: /\/admin$/ },
  { route: '/admin/page-types', label: 'Back to admin', to: /\/admin$/ },
  { route: '/admin/rebuild-page-index', label: 'Back to admin', to: /\/admin$/ },
];

test.describe('Admin/Settings back navigation', () => {
  for (const { route, label, to } of ROUTES) {
    test(`"${route}" has a working back affordance`, async ({ page }) => {
      await page.goto(route);
      const back = page.getByRole('button', { name: label });
      await expect(back).toBeVisible();
      await back.click();
      await expect(page).toHaveURL(to);
    });
  }
});
