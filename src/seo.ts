import { entries, nav, profile, type Lang } from './data/content';
import { projects, projectRoute } from './data/portfolio';
import { pageHref } from './routing';

const configuredUrl = import.meta.env.VITE_SITE_URL || 'https://lilxii.github.io/lilXii_PERSONAL-PORTFOLIO/';
export const siteUrl = new URL(configuredUrl.endsWith('/') ? configuredUrl : `${configuredUrl}/`).href;
export const routes = ['/', ...nav.map(item => item.route), ...entries.map(item => item.route), ...projects.map(item => projectRoute(item.id))];
const storyAliases: Record<string, string> = { '/cars/car-a': '/work/racing-powertrain', '/cars/car-b': '/work/racing-communication' };
export const canonicalRoute = (route: string) => storyAliases[route] ?? route;
export const canonicalUrl = (route: string, lang: Lang) => new URL(pageHref(canonicalRoute(route), lang, ''), siteUrl).href;
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!);
export const safeJson = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c');
const descriptions: Record<string, { en: string; zh: string }> = {
  '/projects': { en: 'Explore ChenShi Liu’s selected AI, XR, UX research and interactive development projects, with racing-team work and video production.', zh: '探索劉宸希的 AI 應用、XR 體驗、UX 研究與互動開發作品，以及學生方程式車隊和影像轉播經歷。' },
  '/experience': { en: 'ChenShi Liu’s experience in AI product planning, interactive development, racing-team collaboration and live production.', zh: '劉宸希在 AI 產品規劃、互動開發、車隊協作與影像轉播領域的實務經歷。' },
  '/education': { en: 'ChenShi Liu’s education at National Yang Ming Chiao Tung University and National Taiwan University of Sport.', zh: '劉宸希於國立陽明交通大學與國立臺灣體育運動大學的教育背景。' },
  '/resume': { en: 'Read and download ChenShi Liu’s résumé: AI product strategy, XR development, UX research, education and selected achievements.', zh: '閱讀與下載劉宸希的履歷，了解 AI 產品規劃、XR 開發、UX 研究、教育背景與獎項經歷。' },
  '/contact': { en: 'Contact ChenShi Liu (lilXii) by email or LinkedIn about AI, XR, UX research and creative collaboration.', zh: '透過 Email 或 LinkedIn 聯絡劉宸希（lilXii），交流 AI、XR、UX 研究與創作合作。' },
};
export function pageMetadata(route: string, lang: Lang) {
  const resolved = canonicalRoute(route);
  const project = projects.find(item => projectRoute(item.id) === resolved);
  const entry = entries.find(item => item.route === resolved);
  const known = routes.includes(route);
  const label = project?.title[lang] ?? entry?.title[lang] ?? nav.find(item => item.route === route)?.label[lang];
  const identity = lang === 'zh' ? '劉宸希 ChenShi Liu' : 'ChenShi Liu 劉宸希';
  const title = !known ? `${lang === 'zh' ? '找不到頁面' : 'Page not found'} | lilXii`
    : label ? `${label} | ${identity} · lilXii` : `${identity} · lilXii | AI · XR · UX Portfolio`;
  const description = !known ? (lang === 'zh' ? '這個網址沒有對應的作品。請回到作品目錄繼續瀏覽。' : 'This address does not match a project. Explore the portfolio directory.')
    : project?.summary[lang] ?? entry?.summary[lang] ?? descriptions[route]?.[lang] ?? `${identity}（lilXii）— ${profile.bio[lang]}`;
  const url = canonicalUrl(route, lang);
  const image = new URL('social-card.png', siteUrl).href;
  const language = lang === 'en' ? 'en' : 'zh-Hant';
  const person = { '@type': 'Person', '@id': `${siteUrl}#person`, name: 'ChenShi Liu', alternateName: ['劉宸希', 'lilXii'], url: canonicalUrl('/about', lang), sameAs: profile.socials.map(item => item.url) };
  const graph: unknown[] = [person, { '@type': route === '/about' ? 'ProfilePage' : 'WebPage', '@id': `${url}#page`, url, name: title, description, inLanguage: language,
    mainEntity: { '@id': project ? `${url}#work` : `${siteUrl}#person` }, isPartOf: { '@id': `${siteUrl}#website` } },
    { '@type': 'WebSite', '@id': `${siteUrl}#website`, url: siteUrl, name: 'lilXii — ChenShi Liu', inLanguage: ['en', 'zh-Hant'], author: { '@id': `${siteUrl}#person` } }];
  if (project) graph.push({ '@type': 'CreativeWork', '@id': `${url}#work`, name: project.title[lang], description: project.summary[lang], url, inLanguage: language,
    contributor: { '@id': `${siteUrl}#person` }, keywords: project.tags.join(', '), ...(project.image ? { image: new URL(project.image.src, siteUrl).href } : {}) });
  if (route !== '/') graph.push({ '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'lilXii', item: canonicalUrl('/', lang) },
    ...(project ? [{ '@type': 'ListItem', position: 2, name: lang === 'zh' ? '作品' : 'Work', item: canonicalUrl('/projects', lang) }] : []),
    { '@type': 'ListItem', position: project ? 3 : 2, name: label ?? title, item: url },
  ] });
  return { known, title, description, url, image, language, jsonLd: { '@context': 'https://schema.org', '@graph': graph } };
}
export function renderHead(route: string, lang: Lang) {
  const meta = pageMetadata(route, lang);
  const tag = (name: string, value: string, property = false) => `<meta data-seo ${property ? 'property' : 'name'}="${name}" content="${escapeHtml(value)}">`;
  return [
    `<title data-seo>${escapeHtml(meta.title)}</title>`, tag('description', meta.description), tag('robots', meta.known ? 'index,follow,max-image-preview:large' : 'noindex,follow'),
    ...(meta.known ? [`<link data-seo rel="canonical" href="${meta.url}">`, ...(['en', 'zh', 'x-default'] as const).map(code => `<link data-seo rel="alternate" hreflang="${code === 'zh' ? 'zh-Hant' : code}" href="${canonicalUrl(route, code === 'zh' ? 'zh' : 'en')}">`)] : []),
    tag('og:type', 'website', true), tag('og:site_name', 'lilXii', true), tag('og:title', meta.title, true), tag('og:description', meta.description, true),
    ...(meta.known ? [tag('og:url', meta.url, true)] : []), tag('og:locale', lang === 'zh' ? 'zh_TW' : 'en_US', true), tag('og:locale:alternate', lang === 'zh' ? 'en_US' : 'zh_TW', true),
    tag('og:image', meta.image, true), tag('og:image:width', '1200', true), tag('og:image:height', '630', true), tag('og:image:alt', 'lilXii — ChenShi Liu · AI · XR · UX', true),
    tag('twitter:card', 'summary_large_image'), tag('twitter:title', meta.title), tag('twitter:description', meta.description), tag('twitter:image', meta.image), tag('twitter:image:alt', 'lilXii — ChenShi Liu · AI · XR · UX'),
    ...(meta.known ? [`<script data-seo type="application/ld+json">${safeJson(meta.jsonLd)}</script>`] : []),
  ].join('\n');
}
export function updateHead(route: string, lang: Lang) {
  document.documentElement.lang = lang === 'en' ? 'en' : 'zh-Hant';
  document.head.querySelectorAll('[data-seo], title').forEach(element => element.remove());
  const template = document.createElement('template');
  template.innerHTML = renderHead(route, lang);
  document.head.append(template.content);
}
