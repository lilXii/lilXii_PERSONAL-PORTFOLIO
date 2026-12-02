import { test, expect } from '@playwright/test';

test('direct reading defers 3D, while navigation from the garage preserves its canvas', async ({ page }) => {
  const sceneRequests: string[] = [];
  page.on('request', request => {
    if (/\.glb(?:\?|$)|\/scene\/|\/Scene-[^/]+\.js|\/three-[^/]+\.js/.test(request.url())) sceneRequests.push(request.url());
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/zh/work/foxrag/?debug=1');
  await expect(page.locator('html')).toHaveClass(/is-interactive/);
  await expect(page.locator('#panel-title')).toHaveText('陽明交大竹狐小幫手.');
  await page.getByRole('dialog').getByRole('link', { name: 'Switch to English' }).click();
  await expect(page.locator('#panel-title')).toHaveText('FoxRAG.');
  await expect(page.locator('canvas')).toHaveCount(0);
  expect(sceneRequests).toEqual([]);
  await page.getByRole('link', { name: 'Back to the garage' }).click();
  await expect.poll(() => page.evaluate(() => window.__garage?.().loaded), { timeout: 30000 }).toBe(3);
  const canvas = await page.locator('canvas').elementHandle();
  const requestCount = sceneRequests.length;
  await page.getByRole('link', { name: 'View projects', exact: true }).click();
  await page.locator('.theme-row[href$="/projects/arcade-01/"]').click();
  await page.locator('.case-card').filter({ hasText: 'FoxRAG' }).click();
  expect(await canvas!.evaluate(el => el === document.querySelector('canvas'))).toBe(true);
  expect(sceneRequests.length).toBe(requestCount);
  await page.goBack();
  await page.getByRole('link', { name: 'Back to the garage' }).click();
  expect(await canvas!.evaluate(el => el === document.querySelector('canvas'))).toBe(true);
  expect(await page.evaluate(() => window.__garage!().intro)).toBe(false);
});

test('clipboard failure gives a usable direct link; success copies a clean localized URL', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async () => { throw new DOMException('Denied', 'NotAllowedError'); } } });
  });
  await page.goto('/zh/work/foxrag/?debug=1');
  const share = page.getByRole('button', { name: '分享此作品' });
  await share.click();
  await expect(page.locator('.share-status')).toContainText('請右鍵或長按上方的直接連結複製');
  await expect(page.getByRole('link', { name: '此作品直接連結' })).toHaveAttribute('href', '/zh/work/foxrag/');
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (text: string) => { document.documentElement.dataset.copiedUrl = text; } } });
  });
  await share.click();
  await expect(page.locator('.share-status')).toHaveText('已複製連結。');
  expect(await page.locator('html').getAttribute('data-copied-url')).toBe(new URL('/zh/work/foxrag/', page.url()).href);
});

test('phone native sharing supports success, cancellation and clipboard fallback', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { configurable: true, value: async (data: ShareData) => { document.documentElement.dataset.sharedUrl = data.url; } });
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async () => { document.documentElement.dataset.copied = 'yes'; } } });
  });
  await page.goto('/en/work/foxrag/?debug=1');
  const share = page.getByRole('button', { name: 'Share this project' });
  await share.tap();
  await expect(page.locator('.share-status')).toHaveText('Shared.');
  expect(await page.locator('html').getAttribute('data-shared-url')).toBe(new URL('/en/work/foxrag/', page.url()).href);
  await page.evaluate(() => { Object.defineProperty(navigator, 'share', { value: async () => { throw new DOMException('Cancelled', 'AbortError'); } }); });
  await share.tap();
  await expect(share).toBeEnabled();
  await expect(page.locator('.share-status')).toBeEmpty();
  expect(await page.locator('html').getAttribute('data-copied')).toBeNull();
  await page.evaluate(() => { Object.defineProperty(navigator, 'share', { value: async () => { throw new DOMException('Unavailable', 'NotAllowedError'); } }); });
  await share.tap();
  await expect(page.locator('.share-status')).toHaveText('Link copied.');
  await context.close();
});

test('Reels participation is available on hover, keyboard and touch', async ({ page, browser }) => {
  await page.goto('/zh/photography/');
  const details = page.locator('.reel-contribution');
  const note = details.locator('p');
  await expect(page.locator('.reel-copy h3')).toHaveText('陽明交大賽車隊');
  await expect(note).not.toBeVisible();
  await page.locator('.reel-copy h3').hover();
  await expect(note).toBeVisible();
  await expect(note).toContainText('2024 年 10 月至今');
  await expect(note).toContainText('約九成');
  await page.keyboard.press('Escape');
  await expect(note).not.toBeVisible();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.mouse.move(0, 0);
  await details.locator('summary').focus();
  await page.keyboard.press('Enter');
  await expect(note).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(note).not.toBeVisible();
  const context = await browser.newContext({ viewport: { width: 320, height: 740 }, isMobile: true, hasTouch: true });
  const phone = await context.newPage();
  await phone.goto('/zh/photography/');
  await phone.locator('.reel-contribution summary').tap();
  await expect(phone.locator('.reel-contribution p')).toBeVisible();
  expect(await phone.locator('.panel-body').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await phone.locator('.reel-contribution summary').tap();
  await expect(phone.locator('.reel-contribution p')).not.toBeVisible();
  await phone.getByRole('link', { name: '返回車庫' }).tap();
  for (const lang of ['zh', 'en']) {
    if (lang === 'en') await phone.getByRole('link', { name: 'Switch to English', exact: true }).tap();
    await phone.locator('.object-tab').last().scrollIntoViewIfNeeded();
    expect(await phone.locator('.object-tab').last().evaluate(el => {
      const tile = el.getBoundingClientRect();
      const garage = el.closest('.garage-page')!.getBoundingClientRect();
      return tile.bottom <= garage.bottom && tile.left >= 0 && tile.right <= innerWidth;
    }), `${lang}: the last category must not be clipped by the garage`).toBe(true);
  }
  await context.close();
});
