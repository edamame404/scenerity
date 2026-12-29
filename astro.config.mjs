// @ts-check
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import { nofollowDir } from './scripts/nofollow.mjs';

// The list of pages for search engines: /sitemap.xml names one file per language, and each file holds that language's pages.
// Written from the finished pages, so it can not miss one. Redirects and pages marked noindex stay out.
/** @type {import('astro').AstroIntegration} */
const sitemap = {
	name: 'sitemap',
	hooks: {
		'astro:build:done': ({ dir, pages }) => {
			/** @type {Record<string, [string, string | undefined][]>} */
			const byLang = {};
			for (const { pathname } of pages) {
				if (pathname && !pathname.endsWith('/')) continue;
				const html = readFileSync(new URL(`${pathname}index.html`, dir), 'utf8');
				const own = /<link rel="canonical" href="([^"]+)"/.exec(html)?.[1];
				if (!own || /http-equiv="refresh"|<meta name="robots" content="[^"]*noindex/.test(html)) continue;
				(byLang[/<html lang="([^"]+)"/.exec(html)?.[1] ?? 'en'] ??= []).push([own, /"dateModified":"([^"]+)"/.exec(html)?.[1]]);
			}
			const xml = (/** @type {string} */ tag, /** @type {string} */ item, /** @type {[string, string | undefined][]} */ urls) =>
				`<?xml version="1.0" encoding="UTF-8"?>\n<${tag} xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(([u, changed]) => `<${item}><loc>${u}</loc>${changed ? `<lastmod>${changed}</lastmod>` : ''}</${item}>`).join('\n')}\n</${tag}>\n`;
			for (const [lang, urls] of Object.entries(byLang)) writeFileSync(new URL(`sitemap-${lang}.xml`, dir), xml('urlset', 'url', urls.sort()));
			writeFileSync(new URL('sitemap.xml', dir), xml('sitemapindex', 'sitemap', Object.keys(byLang).sort().map((l) => [`https://scenerity.org/sitemap-${l}.xml`, undefined])));
		},
	},
};

// Every link to another website gets rel="nofollow", in the text of articles too. The rule stands in scripts/nofollow.mjs.
/** @type {import('astro').AstroIntegration} */
const outside = {
	name: 'nofollow',
	hooks: { 'astro:build:done': ({ dir }) => void nofollowDir(fileURLToPath(dir)) },
};

// https://astro.build/config
export default defineConfig({
	integrations: [sitemap, outside],
	// Safari before 16.4 skips width rules written as (width<=640px), and older iPhones would get the desktop page. 128 is MediaRangeSyntax in lightningcss 1.33:
	// it keeps max-width and min-width. After an update of Vite or Astro no '(width<=' may stand in dist/_astro/*.css
	vite: { css: { lightningcss: { include: 128 } } },
	// the photographs section moved to /street-photography/; old links keep working
	redirects: {
		'/photographs': '/street-photography/',
		'/photographs/': '/street-photography/',
		'/photographs/[slug]': '/street-photography/[slug]',
	},
});
