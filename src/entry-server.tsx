import { renderToString } from 'react-dom/server';
import App from './App';
import { routes, renderHead, safeJson, siteUrl, canonicalRoute, canonicalUrl } from './seo';
import type { Lang } from './data/content';
export { routes, siteUrl, canonicalRoute, canonicalUrl };
export function renderPage(route: string, lang: Lang) {
  return {
    body: renderToString(<App initialRoute={route} initialLang={lang} />),
    head: renderHead(route, lang),
    data: `<script id="page-data" type="application/json">${safeJson({ route, lang })}</script>`,
  };
}
