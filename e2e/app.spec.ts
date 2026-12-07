
import { test, expect } from '@playwright/test';

test('should load the CineMatch application', async ({ page }) => {
  await page.goto('/');

  await expect(page.locator('body')).toBeVisible();

  await expect(page.locator('body')).not.toBeEmpty();
});
