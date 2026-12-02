import { build, createServer } from 'vite';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';

export async function buildSite({ base = process.env.VITE_BASE_PATH || '/', outDir = 'dist' } = {}) {
  if (!base.startsWith('/') || !base.endsWith('/')) throw new Error('VITE_BASE_PATH must start and end with /');
  await build({ base, build: { outDir } });
  const template = await readFile(resolve(outDir, 'index.html'), 'utf8');
  const server = await createServer({ base, server: { middlewareMode: true, hmr: false }, appType: 'custom', mode: 'production' });
  try {
    const { renderPage, routes, siteUrl, canonicalRoute, canonicalUrl } = await server.ssrLoadModule('/src/entry-server.tsx');
    async function writePage(file, route, lang) {
      const { body, head, data } = renderPage(route, lang);
      const html = template.replace('<html lang="en">', `<html lang="${lang === 'zh' ? 'zh-Hant' : 'en'}">`)
        .replace('<!--seo-head-->', head).replace('<!--app-html-->', body).replace('<!--page-data-->', data);
      const target = resolve(outDir, file); await mkdir(dirname(target), { recursive: true }); await writeFile(target, html);
    }
    for (const lang of ['en', 'zh']) for (const route of routes) await writePage(`${lang}${route === '/' ? '' : route}/index.html`, route, lang);
    await writePage('index.html', '/', 'en');
    await writePage('404.html', '/not-found', 'en');
    const escape = value => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
    const canonicalRoutes = routes.filter(route => canonicalRoute(route) === route);
    const urls = canonicalRoutes.flatMap(route => ['en', 'zh'].map(lang => `<url><loc>${escape(canonicalUrl(route, lang))}</loc>${['en', 'zh', 'x-default'].map(code => `<xhtml:link rel="alternate" hreflang="${code === 'zh' ? 'zh-Hant' : code}" href="${escape(canonicalUrl(route, code === 'zh' ? 'zh' : 'en'))}"/>`).join('')}</url>`));
    await writeFile(resolve(outDir, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>`);
    await writeFile(resolve(outDir, '.nojekyll'), '');
    // A project-level robots.txt is ignored by crawlers. Only emit it for a site at the host root.
    if (new URL(siteUrl).pathname === '/') await writeFile(resolve(outDir, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${siteUrl}sitemap.xml\n`);
    console.log(`Pre-rendered ${routes.length * 2 + 2} HTML pages; sitemap has ${urls.length} canonical language URLs.`);
  } finally { await server.close(); }
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) await buildSite();
