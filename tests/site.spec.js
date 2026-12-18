const { test, expect } = require('@playwright/test');

test('homepage renders without horizontal overflow', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('header')).toBeVisible();
  await expect(page.locator('.demo-notice')).toBeVisible();
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    page: document.documentElement.scrollWidth
  }));
  expect(dimensions.page).toBeLessThanOrEqual(dimensions.viewport + 1);
});

test('cart link opens the order view and adding an item updates the cart', async ({ page }) => {
  await page.goto('/');
  await page.locator('#cartQuickLink').click();
  await expect(page.locator('#v-order')).toBeVisible();
  const addButton = page.locator('#olist button.add').first();
  await expect(addButton).toBeVisible();
  await addButton.click();
  await expect(page.locator('#count')).not.toHaveText('0');
  await expect(page.locator('#clines .cl')).toHaveCount(1);
});

test('cart quantity controls update the item count', async ({ page }) => {
  await page.goto('/#order');
  const addButton = page.locator('#olist button.add').first();
  await addButton.click();
  await page.locator('#clines button[aria-label="Add one"]').click();
  await expect(page.locator('#count')).toHaveText('2');
  await page.locator('#clines button[aria-label="Remove one"]').click();
  await expect(page.locator('#count')).toHaveText('1');
});
