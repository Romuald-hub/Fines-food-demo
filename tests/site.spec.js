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

test('navigation routes to menu at narrow phone width', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/');
  const nav = page.locator('#mainNav');
  await expect(nav).toBeVisible();
  await page.locator('#mainNav a[href="#menu"]').click();
  await expect(page).toHaveURL(/#menu$/);
  await expect(page.locator('#v-menu')).toBeVisible();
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

test('checkout rejects a phone number with too few digits', async ({ page }) => {
  await page.goto('/#order');
  await page.locator('#olist button.add').first().click();
  await page.locator('#oname').fill('Test Customer');
  await page.locator('#ophone').fill('123456');
  await page.locator('#oaddr').fill('House 12, Madina');
  await page.locator('#place').click();
  await expect(page.locator('#oerr')).toBeVisible();
  await expect(page.locator('#oerr')).toContainText('valid phone number');
  await expect(page.locator('#oconfirm')).not.toBeVisible();
});

test('checkout rejects letters in a phone number', async ({ page }) => {
  await page.goto('/#order');
  await page.locator('#olist button.add').first().click();
  await page.locator('#oname').fill('Test Customer');
  await page.locator('#ophone').fill('024ABC1234');
  await page.locator('#oaddr').fill('House 12, Madina');
  await page.locator('#place').click();
  await expect(page.locator('#oerr')).toBeVisible();
  await expect(page.locator('#oerr')).toContainText('valid phone number');
});

test('checkout requires a complete delivery address', async ({ page }) => {
  await page.goto('/#order');
  await page.locator('#olist button.add').first().click();
  await page.locator('#oname').fill('Test Customer');
  await page.locator('#ophone').fill('0241234567');
  await page.locator('#oaddr').fill('abc');
  await page.locator('#place').click();
  await expect(page.locator('#oerr')).toBeVisible();
  await expect(page.locator('#oerr')).toContainText('complete delivery address');
});

test('checkout rejects an empty basket', async ({ page }) => {
  await page.goto('/#order');
  await page.locator('#oname').fill('Test Customer');
  await page.locator('#ophone').fill('0241234567');
  await page.locator('#place').click();
  await expect(page.locator('#oerr')).toBeVisible();
  await expect(page.locator('#oerr')).toContainText('Add at least one item');
  await expect(page.locator('#oconfirm')).not.toBeVisible();
});

test('quantity limit prevents adding more than 30 of one item', async ({ page }) => {
  await page.goto('/#order');
  for (let i = 0; i < 30; i++) {
    await page.locator('#olist button[data-id="jollof"][data-d="1"]').click();
  }
  await expect(page.locator('#olist .oi').filter({ hasText: 'Jollof Rice with Chicken' }).locator('.step span').first()).toHaveText('30');
  await page.locator('#olist button[data-id="jollof"][data-d="1"]').click();
  await expect(page.locator('#oerr')).toBeVisible();
  await expect(page.locator('#oerr')).toContainText('maximum quantity');
  await expect(page.locator('#count')).toHaveText('30');
});

test('pickup can be simulated without entering a delivery address', async ({ page }) => {
  await page.goto('/#order');
  await page.locator('#olist button.add').first().click();
  await page.locator('#m-pickup').click();
  await page.locator('#oname').fill('Pickup Customer');
  await page.locator('#ophone').fill('0241234567');
  await page.locator('#place').click();
  await expect(page.locator('#oconfirm')).toBeVisible();
  await expect(page.locator('#oconfirm')).toContainText('simulation only');
  await expect(page.locator('#oconfirm')).toContainText('GH₵ 75.00');
});

test('starting a new demo order resets the previous simulated order', async ({ page }) => {
  await page.goto('/#order');
  await page.locator('#olist button.add').first().click();
  await page.locator('#oname').fill('First Customer');
  await page.locator('#ophone').fill('0241234567');
  await page.locator('#oaddr').fill('House 12, Madina');
  await page.locator('#place').click();
  await expect(page.locator('#oconfirm')).toBeVisible();
  await page.locator('#oconfirm button#again').click();
  await expect(page.locator('#cartform')).toBeVisible();
  await expect(page.locator('#count')).toHaveText('0');
  await expect(page.locator('#oconfirm')).not.toBeVisible();
});

test('tampered delivery area is rejected instead of receiving a zero fee', async ({ page }) => {
  await page.goto('/#order');
  await page.locator('#olist button.add').first().click();
  await page.locator('#oname').fill('Test Customer');
  await page.locator('#ophone').fill('0241234567');
  await page.locator('#oaddr').fill('House 12, Abelemkpe');
  await page.locator('#deliveryZone').evaluate(el => {
    el.value = 'Unknown Area';
    el.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await page.locator('#place').click();
  await expect(page.locator('#oerr')).toBeVisible();
  await expect(page.locator('#oerr')).toContainText('valid delivery area');
  await expect(page.locator('#oconfirm')).not.toBeVisible();
});

test('changing displayed menu price does not change demo order calculation', async ({ page }) => {
  await page.goto('/#order');
  await page.locator('#olist button.add').first().click();
  await page.locator('#olist .oi .pr').first().evaluate(el => { el.textContent = 'GH₵ 0.01'; });
  await page.locator('#oname').fill('Test Customer');
  await page.locator('#ophone').fill('0241234567');
  await page.locator('#oaddr').fill('House 12, Abelemkpe');
  await page.locator('#place').click();
  await expect(page.locator('#oconfirm')).toBeVisible();
  await expect(page.locator('#oconfirm')).toContainText('GH₵ 85.00');
  await expect(page.locator('#oconfirm')).not.toContainText('GH₵ 10.01');
});

test('customer name is rendered as text and cannot inject HTML', async ({ page }) => {
  await page.goto('/#order');
  await page.locator('#olist button.add').first().click();
  await page.locator('#oname').fill('<img src=x onerror=alert(1)>');
  await page.locator('#ophone').fill('0241234567');
  await page.locator('#oaddr').fill('House 12, Abelemkpe');
  await page.locator('#place').click();
  await expect(page.locator('#oconfirm')).toBeVisible();
  await expect(page.locator('#oconfirm img')).toHaveCount(0);
  await expect(page.locator('#oconfirm')).toContainText('<img src=x onerror=alert(1)>');
});

test('demo checkout never sends an order request to Supabase', async ({ page }) => {
  const orderRequests = [];
  page.on('request', request => {
    if (request.url().includes('/functions/v1/create-order') && request.method() === 'POST') {
      orderRequests.push(request.url());
    }
  });
  await page.goto('/#order');
  await page.locator('#olist button.add').first().click();
  await page.locator('#oname').fill('Test Customer');
  await page.locator('#ophone').fill('0241234567');
  await page.locator('#oaddr').fill('House 12, Abelemkpe');
  await page.locator('#place').click();
  await expect(page.locator('#oconfirm')).toBeVisible();
  expect(orderRequests).toHaveLength(0);
});
