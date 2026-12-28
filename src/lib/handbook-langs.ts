import { LANGS, href, type Lang } from '../i18n';

/** The languages of the handbook: all of the site's. */
export const HANDBOOK_LANGS: Lang[] = LANGS;
export const handbookHref = (lang: Lang, slug = '') => href(lang, slug ? `/handbook/${slug}/` : '/handbook/');
