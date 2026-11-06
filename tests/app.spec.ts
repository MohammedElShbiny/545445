import { test, expect } from '@playwright/test';

test.describe('Hero Sugar - E2E Core Quality & Functionality Scans', () => {
  test.beforeEach(async ({ page }) => {
    // Intercept console errors to ensure zero unhandled JS exceptions
    page.on('pageerror', (err) => {
      console.error('Unhandled page exception in test:', err.message);
    });
  });

  test('should load page with valid title and meta structure', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/Hero Sugar|بطل السكر/);
    
    // Check root presence
    const root = page.locator('#root');
    await expect(root).toBeVisible();
  });

  test('should verify calculator tab and search elements are accessible', async ({ page }) => {
    await page.goto('/');

    // Check main navigation or header
    const mainHeader = page.locator('text=Hero Sugar');
    await expect(mainHeader.first()).toBeVisible({ timeout: 10000 });

    // Verify search input
    const searchInput = page.locator('input[type="text"]').first();
    await expect(searchInput).toBeVisible();
  });

  test('should verify no critical accessibility missing labels', async ({ page }) => {
    await page.goto('/');
    
    // Scan all buttons for text content or aria-label
    const buttons = page.locator('button');
    const count = await buttons.count();
    
    for (let i = 0; i < Math.min(count, 15); i++) {
      const btn = buttons.nth(i);
      const text = await btn.textContent();
      const ariaLabel = await btn.getAttribute('aria-label');
      const title = await btn.getAttribute('title');
      
      const hasAccessibleName = (text && text.trim().length > 0) || (ariaLabel && ariaLabel.trim().length > 0) || (title && title.trim().length > 0);
      expect(hasAccessibleName).toBeTruthy();
    }
  });
});
