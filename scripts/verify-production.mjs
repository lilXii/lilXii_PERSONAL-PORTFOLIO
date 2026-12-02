import { chromium } from 'playwright';
import { readFile, readdir, writeFile, mkdir, stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import { buildSite } from './build-site.mjs';
import { staticServer } from './serve-built.mjs';

await buildSite();
const base = '/lilXii_PERSONAL-PORTFOLIO/';
await buildSite({ base, outDir: 'dist-subpath' });
const server = staticServer([{ base, directory: 'dist-subpath' }, { base: '/', directory: 'dist' }]);
await new Promise(resolve => server.listen(4274, '127.0.0.1', resolve));
const origin = 'http://127.0.0.1:4274';
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] });
const results = [];
try {
  for (const prefix of ['/', base]) {
    const directory = prefix === '/' ? 'dist' : 'dist-subpath';
    const files = (await readdir(directory, { recursive: true })).map(file => file.replaceAll('\\', '/'));
    const pages = files.filter(file => /^(en|zh)\/.*index\.html$/.test(file));
    assert.equal(pages.length, 62);
    const canonicals = new Set(); const allLinks = new Set();
    const parser = await browser.newPage();
    for (const file of pages) {
      const response = await fetch(origin + prefix + file.replace(/index\.html$/, ''));
      assert.equal(response.status, 200, file);
      const html = await response.text();
      const data = await parser.evaluate(html => {
        const doc = new DOMParser().parseFromString(html, 'text/html');
        const href = selector => doc.querySelector(selector)?.getAttribute('href');
        return {
          title: doc.title, description: doc.querySelector('meta[name="description"]')?.getAttribute('content'),
          canonical: href('link[rel="canonical"]'), lang: doc.documentElement.lang,
          alternates: [...doc.querySelectorAll('link[rel="alternate"]')].map(link => [link.getAttribute('hreflang'), link.getAttribute('href')]),
          headings: [...doc.querySelectorAll('h1')].map(h => h.textContent),
          content: doc.querySelector('.panel-body')?.textContent ?? doc.querySelector('.home-overview')?.textContent,
          links: [...doc.querySelectorAll('a[href]')].map(a => a.getAttribute('href')),
          assets: [...doc.querySelectorAll('img[src], script[src], link[rel="stylesheet"]')].map(el => el.getAttribute('src') ?? el.getAttribute('href')),
          schema: JSON.parse(doc.querySelector('script[type="application/ld+json"]').textContent),
        };
      }, html);
      const chinese = file.startsWith('zh/');
      assert(data.title.includes('lilXii') && data.title.includes('ChenShi Liu'), file);
      assert(data.description?.length > 20, file);
      assert.equal(data.lang, chinese ? 'zh-Hant' : 'en', file);
      assert.equal(data.headings.length, 1, file);
      assert(data.content?.length > 60, `No server-rendered content: ${file}`);
      assert(data.canonical.startsWith('https://lilxii.github.io/lilXii_PERSONAL-PORTFOLIO/'), file);
      assert(!data.canonical.includes('#'), file);
      assert.deepEqual(data.alternates.map(item => item[0]), ['en', 'zh-Hant', 'x-default']);
      assert(data.schema['@graph'].some(item => item['@type'] === 'Person' && item.name === 'ChenShi Liu'));
      if (file.includes('/work/')) assert(data.schema['@graph'].some(item => item['@type'] === 'CreativeWork'));
      assert(data.assets.every(path => path.startsWith(prefix)), `Incorrect asset prefix: ${file}`);
      assert(!data.links.some(href => href.startsWith('#/')), `Uncrawlable link: ${file}`);
      data.links.filter(href => href.startsWith(prefix)).forEach(href => allLinks.add(href));
      canonicals.add(data.canonical);
    }
    await parser.close(); console.log(prefix + ': raw HTML, localized metadata and crawlable links verified.');
    assert.equal(canonicals.size, 58);
    for (const href of allLinks) assert((await fetch(origin + href)).ok, `Broken internal link ${href}`);
    const sitemap = await (await fetch(origin + prefix + 'sitemap.xml')).text();
    assert.equal((sitemap.match(/<loc>/g) ?? []).length, 58);
    for (const url of canonicals) assert(sitemap.includes(`<loc>${url}</loc>`));
    assert(!sitemap.includes('not-found') && !sitemap.includes('#/'));
    const missing = await fetch(origin + prefix + 'zh/work/does-not-exist/');
    assert.equal(missing.status, 404);
    assert.match(await missing.text(), /content="noindex,follow"/);
    assert.equal((await fetch(origin + prefix + 'social-card.png')).status, 200);

    const noJsContext = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
    const noJs = await noJsContext.newPage();
    await noJs.goto(origin + prefix + 'zh/work/foxrag/');
    assert(await noJs.getByRole('heading', { name: '陽明交大竹狐小幫手.' }).isVisible());
    assert(await noJs.locator('.project-facts').isVisible());
    assert(await noJs.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await noJs.locator('.content-dialog').getByRole('link', { name: 'Switch to English' }).click();
    await noJs.waitForURL('**/en/work/foxrag/');
    assert(await noJs.getByRole('heading', { name: 'FoxRAG.' }).isVisible());
    await noJs.goto(origin + prefix + 'zh/photography/');
    for (const id of ['reels', 'live', 'films']) assert(await noJs.locator(`#video-${id}`).isVisible());
    await noJs.locator('#video-live summary').first().click();
    assert(await noJs.locator('#video-live details[open] .credit-links a').first().isVisible());
    await noJsContext.close(); console.log(prefix + ': no-JavaScript mobile reading and navigation verified.');

    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
    const failures = []; const models = []; const errors = [];
    page.on('response', response => {
      if (response.status() >= 400) failures.push(response.url());
      if (response.url().endsWith('.glb') && response.ok()) models.push(response.url());
    });
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    await page.goto(origin + prefix + '?debug=1#/work/foxrag');
    await page.waitForURL('**/en/work/foxrag/?debug=1');
    await page.waitForFunction(() => document.querySelector('.content-dialog')?.matches(':modal'));
    assert.equal(await page.locator('canvas').count(), 0);
    assert.equal(models.length, 0, 'Direct project entry must not download garage models');
    assert.equal(await page.locator('.content-dialog').evaluate(el => el.matches(':modal')), true);
    assert.equal(await page.locator('h1').innerText(), 'FoxRAG.');
    await page.getByRole('button', { name: 'Close panel', exact: true }).click();
    await page.waitForFunction(() => window.__garage?.().loaded === 3);
    await page.locator('.hero-actions .primary-button').click();
    await page.locator('.theme-row[href$="/projects/arcade-01/"]').click();
    await page.locator('.case-card').filter({ hasText: 'FoxRAG' }).click();
    // SPA navigation must keep the same canvas and the same loaded models.
    await page.evaluate(() => { window.testCanvas = document.querySelector('canvas'); });
    await page.locator('.content-dialog').getByRole('link', { name: 'Switch to Chinese' }).click();
    await page.waitForURL('**/zh/work/foxrag/?debug=1');
    assert.equal(await page.locator('html').getAttribute('lang'), 'zh-Hant');
    assert((await page.title()).includes('陽明交大竹狐小幫手'));
    await page.locator('.breadcrumb').click();
    await page.waitForURL('**/zh/projects/arcade-01/?debug=1');
    await page.goBack();
    await page.waitForURL('**/zh/work/foxrag/?debug=1');
    await page.goForward();
    await page.waitForURL('**/zh/projects/arcade-01/?debug=1');
    await page.locator('.case-card').filter({ hasText: 'Little Spirit' }).click();
    await page.waitForURL('**/zh/work/little-spirit/?debug=1');
    assert(await page.evaluate(() => window.testCanvas === document.querySelector('canvas')));
    assert.equal(models.length, 3);
    await page.reload();
    await page.waitForFunction(() => document.querySelector('.content-dialog')?.matches(':modal'));
    assert.equal(await page.locator('canvas').count(), 0);
    assert.equal(models.length, 3, 'Reloading a project must not reload the garage');
    await page.locator('.gallery-lead').scrollIntoViewIfNeeded();
    await page.waitForFunction(() => {
      const image = document.querySelector('.gallery-lead img'); return image?.complete && image.naturalWidth > 0;
    });
    assert((await page.locator('.gallery-lead img').getAttribute('src')).startsWith(`${prefix}images/`));
    await page.getByRole('button', { name: '關閉面板', exact: true }).click();
    await page.waitForFunction(() => window.__garage?.().loaded === 3);
    await page.waitForFunction(() => !window.__garage?.().transitioning);
    assert.equal(await page.evaluate(() => window.__garage().intro), false);
    await page.goto(origin + prefix + 'en/work/foxrag/?debug=1');
    await page.waitForFunction(() => document.querySelector('.content-dialog')?.matches(':modal'));
    assert.equal(await page.locator('html').getAttribute('lang'), 'en', 'Explicit language must override stored preference');
    const popupEvent = page.context().waitForEvent('page');
    await page.locator('.breadcrumb').click({ modifiers: ['Control'] });
    const popup = await popupEvent; await popup.waitForLoadState();
    assert(popup.url().includes('/en/projects/arcade-01/')); await popup.close();
    await page.goto(origin + prefix + 'zh/work/foxrag/?debug=1');
    await page.waitForFunction(() => document.querySelector('.content-dialog')?.matches(':modal'));
    await mkdir('output/preview', { recursive: true });
    if (prefix === '/') {
      await page.screenshot({ path: 'output/preview/seo-project-desktop.png' });
      await page.getByRole('button', { name: '關閉面板', exact: true }).click();
      await page.waitForFunction(() => window.__garage?.().loaded === 3);
      await page.waitForFunction(() => !window.__garage?.().transitioning);
      await page.screenshot({ path: 'output/preview/seo-home-desktop.png' });
      await page.locator('.home-overview').scrollIntoViewIfNeeded();
      await page.waitForFunction(() => [...document.querySelectorAll('.home-overview img')].every(image => image.complete && image.naturalWidth > 0));
      await page.locator('.home-overview img').evaluateAll(async images => { await Promise.all(images.map(image => image.decode())); });
      assert(await page.locator('.home-overview img').evaluateAll(images => images.length === 3 && images.every(image => {
        const frame = image.parentElement.getBoundingClientRect(); const rect = image.getBoundingClientRect();
        return rect.top >= frame.top && rect.bottom <= frame.bottom && rect.left >= frame.left && rect.right <= frame.right;
      })), 'Home thumbnails overflow their frames');
      await page.screenshot({ path: 'output/preview/seo-home-overview.png' });
    }
    assert.deepEqual(failures, []); assert.deepEqual(errors, []);
    const resume = await fetch(origin + prefix + 'documents/chenshi-liu-resume.pdf');
    assert(resume.ok && Buffer.from(await resume.arrayBuffer()).subarray(0, 5).equals(Buffer.from('%PDF-')));
    const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
    await mobile.goto(origin + prefix + 'zh/work/museum-360/');
    await mobile.waitForFunction(() => document.querySelector('.content-dialog')?.matches(':modal'));
    assert(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector('.panel-body').scrollWidth <= document.querySelector('.panel-body').clientWidth));
    if (prefix === '/') await mobile.screenshot({ path: 'output/preview/seo-project-mobile.png' });
    await mobile.close(); await page.close();
    results.push({ base: prefix, htmlPages: pages.length, canonicalUrls: canonicals.size, crawledLinks: allLinks.size, noJs: true, hydrationErrors: errors.length, failedResources: failures.length, historyAndLanguage: true, preservedCanvas: true, mobile: true });
  }
  const files = (await readdir('dist', { recursive: true })).map(file => file.replaceAll('\\', '/'));
  assert(!files.some(file => /resume-source|references|local-only|website-spec|AGENTS|\.env/.test(file)), 'Private source leaked into build');
  assert.deepEqual(files.filter(file => /\.pdf$/i.test(file)), ['documents/chenshi-liu-resume.pdf']);
  const media = JSON.parse(await readFile('src/data/media-assets.json', 'utf8'));
  assert.deepEqual(files.filter(file => /^images\/portfolio\/.*\.(webp|svg)$/.test(file)).sort(), Object.values(media).flatMap(image => [image.src, image.thumbnail]).sort());
  let bytes = 0; for (const file of files) { const info = await stat(resolve('dist', file)); if (info.isFile()) bytes += info.size; }
  await mkdir('tmp', { recursive: true });
  await writeFile('tmp/production-validation.json', JSON.stringify({ results, buildBytes: bytes }, null, 2));
  console.log(JSON.stringify({ results, buildBytes: bytes }, null, 2));
} finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
