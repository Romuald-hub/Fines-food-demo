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

test('delivery area changes the example fee and pickup removes it', async ({ page }) => {
  await page.goto('/#order');
  await page.locator('#olist button.add').first().click();
  await expect(page.locator('#totals')).toContainText('GH₵ 85.00');
  await page.locator('#deliveryZone').selectOption('Madina (EXAMPLE)');
  await expect(page.locator('#totals')).toContainText('GH₵ 110.00');
  await page.locator('#m-pickup').click();
  await expect(page.locator('#totals')).not.toContainText('Delivery fee');
  await expect(page.locator('#totals')).toContainText('GH₵ 75.00');
  await expect(page.locator('#addrbox')).toBeHidden();
});

test('checkout blocks an empty customer form', async ({ page }) => {
  await page.goto('/#order');
  await page.locator('#olist button.add').first().click();
  await page.locator('#place').click();
  await expect(page.locator('#oerr')).toBeVisible();
  await expect(page.locator('#oerr')).toContainText('name and a valid phone number');
});

test('demo checkout shows a clear simulation confirmation and total', async ({ page }) => {
  await page.goto('/#order');
  await page.locator('#olist button.add').first().click();
  await page.locator('#oname').fill('Test Customer');
  await page.locator('#ophone').fill('+233 24 123 4567');
  await page.locator('#oaddr').fill('House 12, Madina, near the main road');
  await page.locator('#deliveryZone').selectOption('Madina (EXAMPLE)');
  await page.locator('#place').click();
  await expect(page.locator('#oconfirm')).toBeVisible();
  await expect(page.locator('#oconfirm')).toContainText('simulation only');
  await expect(page.locator('#oconfirm')).toContainText('GH₵ 110.00');
  await expect(page.locator('#oconfirm')).toContainText('no customer information was saved');
});

test('booking form rejects missing required details', async ({ page }) => {
  await page.goto('/#contact');
  await page.locator('#send').click();
  await expect(page.locator('#err')).toBeVisible();
  await expect(page.locator('#err')).toContainText('valid phone number');
});

test('mobile navigation opens and routes to each customer page', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/');
  const toggle = page.locator('#navToggle');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await page.locator('#mainNav a[href="#menu"]').click();
  await expect(page).toHaveURL(/#menu$/);
  await expect(page.locator('#v-menu')).toBeVisible();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    page: document.documentElement.scrollWidth
  }));
  expect(dimensions.page).toBeLessThanOrEqual(dimensions.viewport + 1);
});

test('favorite food images load or show an explicit unavailable fallback', async ({ page }) => {
  await page.goto('/');
  const images = page.locator('#v-home .fav img');
  await expect(images).toHaveCount(3);
  for (const img of await images.all()) {
    await expect(img).toHaveAttribute('alt', /.+/);
    await img.scrollIntoViewIfNeeded();
    await expect.poll(() => img.evaluate(el => el.complete || el.parentElement.classList.contains('image-unavailable'))).toBeTruthy();
    const state = await img.evaluate(el => ({
      loaded: el.naturalWidth > 0,
      fallback: el.parentElement.classList.contains('image-unavailable'),
      source: el.getAttribute('src')
    }));
    expect(state.loaded || state.fallback, `Image should load or show fallback; source=${state.source}`).toBeTruthy();
  }
});
