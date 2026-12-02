import { createContext, useContext, type AnchorHTMLAttributes } from 'react';
import type { Lang } from './data/content';

export type PageLocation = { route: string; lang: Lang };
export function normalizeRoute(route: string) {
  return `/${route.split('/').filter(Boolean).join('/')}`;
}
export function pageHref(route: string, lang: Lang, base = import.meta.env.BASE_URL) {
  const clean = normalizeRoute(route);
  return `${base}${lang}${clean === '/' ? '/' : `${clean}/`}`;
}
export function readLocation(): PageLocation {
  let remembered: Lang = 'en';
  try { if (localStorage.getItem('garage-language') === 'zh') remembered = 'zh'; } catch { /* Storage is optional. */ }
  const base = import.meta.env.BASE_URL;
  const pathname = location.pathname.startsWith(base) ? location.pathname.slice(base.length) : location.pathname;
  const parts = pathname.split('/').filter(Boolean);
  const explicit = parts[0] === 'en' || parts[0] === 'zh';
  const lang = explicit ? parts.shift() as Lang : remembered;
  const route = location.hash.startsWith('#/') ? location.hash.slice(1) : parts.join('/');
  return { lang, route: normalizeRoute(route) };
}
type Router = { lang: Lang; navigate: (route: string, fromScene?: boolean, lang?: Lang) => void };
export const RouterContext = createContext<Router | null>(null);
type LinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & {
  to: string; language?: Lang; fromScene?: boolean; onNavigate?: () => void;
};
export function RouteLink({ to, language, fromScene, onNavigate, onClick, ...props }: LinkProps) {
  const router = useContext(RouterContext);
  if (!router) throw new Error('RouteLink requires RouterContext');
  const lang = language ?? router.lang;
  return <a {...props} href={pageHref(to, lang)} onClick={event => {
    onClick?.(event);
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || (props.target && props.target !== '_self') || props.download) return;
    event.preventDefault();
    router.navigate(to, fromScene, lang);
    onNavigate?.();
  }} />;
}
