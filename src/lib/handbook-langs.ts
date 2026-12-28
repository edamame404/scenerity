import { href, type Lang } from '../i18n';

/** The languages the handbook is written in. The menu item shows only in these. */
export const HANDBOOK_LANGS: Lang[] = ['en', 'uk'];
export const handbookHref = (lang: Lang, slug = '') => href(HANDBOOK_LANGS.includes(lang) ? lang : 'en', slug ? `/handbook/${slug}/` : '/handbook/');
