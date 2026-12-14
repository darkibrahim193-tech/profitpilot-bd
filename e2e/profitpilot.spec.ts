import { expect, test } from '@playwright/test';

const routes = [
  ['/', 'Dashboard'],
  ['/#/profit-calculator', 'Profit Calculator'],
  ['/#/orders', 'Orders'],
  ['/#/inventory', 'Inventory'],
  ['/#/courier-calculator', 'Courier Calculator'],
  ['/#/ads-calculator', 'Ads Calculator'],
  ['/#/expenses', 'Expenses'],
  ['/#/analytics', 'Analytics'],
  ['/#/reports', 'Reports'],
  ['/#/settings', 'Settings'],
] as const;

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(async () => {
    localStorage.clear();
    localStorage.setItem(
      'profitpilot-rating-preferences-v1',
      JSON.stringify({ enabled: false, rating: null, firstVisitSeen: true, completedActions: [] }),
    );
    await new Promise<void>((resolve) => {
      const request = indexedDB.deleteDatabase('profitpilot-bd');
      request.onsuccess = () => resolve();
      request.onerror = () => resolve();
      request.onblocked = () => resolve();
    });
  });
  await page.reload();
});

test('all modules load without horizontal overflow', async ({ page }, testInfo) => {
  for (const [route, title] of routes) {
    await page.goto(route);
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, `${title} horizontal overflow`).toBeLessThanOrEqual(1);
  }
  await page.goto('/');
  await page.screenshot({
    path: `test-results/visual/dashboard-${testInfo.project.name}.png`,
    fullPage: true,
  });
});

test('product, delivered order and expense persist after refresh', async ({ page }, testInfo) => {
  await page.goto('/#/inventory');
  await page.getByLabel('Product name').fill('Wireless Earbuds');
  await page.getByLabel('Purchase price (৳)').fill('650');
  await page.getByLabel('Selling price (৳)').fill('1290');
  await page.getByLabel('Current stock').fill('10');
  await page.getByRole('button', { name: 'Add product' }).click();
  await expect(page.getByText('Product added successfully.')).toBeVisible();

  await page.goto('/#/orders');
  await page.getByLabel('Customer reference').fill('Customer A');
  await page.getByLabel('Order status').selectOption('delivered');
  await page.getByLabel('Saved product').selectOption({ label: 'Wireless Earbuds — stock 10' });
  await page.getByRole('button', { name: 'Create order' }).click();
  await expect(page.getByText('Order created successfully.')).toBeVisible();

  await page.goto('/#/expenses');
  await page.getByLabel('Amount (৳)').fill('200');
  await page.getByLabel('Note').fill('Packaging boxes');
  await page.getByRole('button', { name: 'Add expense' }).click();
  await expect(page.getByText('Expense added successfully.')).toBeVisible();

  await page.reload();
  await page.goto('/');
  await expect(page.getByText('৳1,290').first()).toBeVisible();
  await page.screenshot({
    path: `test-results/visual/dashboard-data-${testInfo.project.name}.png`,
    fullPage: true,
  });

  await page.goto('/#/inventory');
  await expect(page.getByText('9 in stock')).toBeVisible();
  await page.screenshot({
    path: `test-results/visual/inventory-${testInfo.project.name}.png`,
    fullPage: true,
  });
});

test('calculators, reports and settings controls work', async ({ page }, testInfo) => {
  await page.goto('/#/profit-calculator');
  await expect(page.getByText('Net profit').first()).toBeVisible();
  await page.goto('/#/courier-calculator');
  await expect(page.getByText('Total courier cost').first()).toBeVisible();
  const courierCheckbox = page.getByLabel(/Courier also charges delivery cost/i);
  await expect(courierCheckbox).toBeVisible();
  expect((await courierCheckbox.boundingBox())?.width).toBeLessThanOrEqual(24);
  await page.goto('/#/ads-calculator');
  const adsCheckbox = page.getByLabel(/Include campaign spend in net profit/i);
  await expect(adsCheckbox).toBeVisible();
  expect((await adsCheckbox.boundingBox())?.width).toBeLessThanOrEqual(24);
  await page.getByLabel('Campaign name').fill('December campaign');
  await page.getByRole('button', { name: 'Save campaign record' }).click();
  await expect(page.getByText('Campaign record saved on this device.')).toBeVisible();
  await page.goto('/#/reports');
  await expect(page.getByRole('button', { name: 'PDF report' })).toBeVisible();
  await page.goto('/#/settings');
  const ratingCheckbox = page.getByLabel(/Show occasional 5-star rating prompts/i);
  await expect(ratingCheckbox).toBeVisible();
  expect((await ratingCheckbox.boundingBox())?.width).toBeLessThanOrEqual(24);
  await page.getByLabel('Business name').fill('Dark Shop');
  await page.getByRole('button', { name: 'Save all settings' }).click();
  await expect(page.getByText('Settings saved on this device.')).toBeVisible();
  await page.screenshot({
    path: `test-results/visual/settings-${testInfo.project.name}.png`,
    fullPage: true,
  });
});

test('hash routes refresh and responsive widths have no page overflow or console errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto('/#/orders');
  await expect(page.getByRole('heading', { name: 'Orders', exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Orders', exact: true })).toBeVisible();
  await page.goBack();
  await page.goForward();
  await expect(page.getByRole('heading', { name: 'Orders', exact: true })).toBeVisible();

  for (const width of [320, 360, 375, 390, 430, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of ['/', '/#/orders', '/#/inventory', '/#/analytics', '/#/settings']) {
      await page.goto(route);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `${route} at ${width}px`).toBeLessThanOrEqual(1);
    }
  }
  expect(errors).toEqual([]);
});

test('first-visit local rating popup can be submitted and does not repeat', async ({ page }) => {
  await page.evaluate(() => localStorage.removeItem('profitpilot-rating-preferences-v1'));
  await page.reload();
  await expect(page.getByRole('dialog', { name: /Welcome to ProfitPilot BD/i })).toBeVisible();
  await page.getByRole('radio', { name: '5 stars' }).click();
  await page.getByRole('button', { name: 'Submit rating' }).click();
  await expect(page.getByText('Thank you!')).toBeVisible();
  await page.reload();
  await page.waitForTimeout(1500);
  await expect(page.getByRole('dialog', { name: /Welcome to ProfitPilot BD/i })).toHaveCount(0);
});

test('dashboard developer credit opens Settings profile with loaded logo and links', async ({ page }) => {
  await page.goto('/');
  const credit = page.getByRole('link', { name: /Open developer profile/i });
  await expect(credit).toBeVisible();
  await credit.click();
  await expect(page.getByRole('heading', { name: 'Developer Profile' })).toBeVisible();
  const logo = page.getByAltText('DARK IBRAHIM developer logo').last();
  await expect(logo).toBeVisible();
  expect(await logo.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  await expect(page.locator('#developer-profile').getByRole('link', { name: /GitHub profile/i })).toHaveAttribute(
    'href',
    'https://github.com/darkibrahim193-tech',
  );
  await expect(page.locator('#developer-profile').getByRole('link', { name: /Personal website/i })).toHaveAttribute(
    'href',
    'https://darkibrahim193-tech.github.io/',
  );
  await expect(page.locator('#developer-profile').getByRole('link', { name: /Facebook profile/i })).toHaveAttribute(
    'href',
    'https://www.facebook.com/profile.php?id=61597188071401',
  );
  await expect(page.locator('#developer-profile').getByRole('link', { name: /Telegram @Hunter_1B4H14/i })).toHaveAttribute(
    'href',
    'https://t.me/Hunter_1B4H14',
  );
  await expect(page.locator('#developer-profile').getByRole('link', { name: /Telegram channel @Darkhunterhex/i })).toHaveAttribute(
    'href',
    'https://t.me/Darkhunterhex',
  );
});
