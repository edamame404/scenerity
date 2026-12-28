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
			/** @type {Record<string, string[]>} */
			const byLang = {};
			for (const { pathname } of pages) {
				if (pathname && !pathname.endsWith('/')) continue;
				const html = readFileSync(new URL(`${pathname}index.html`, dir), 'utf8');
				const own = /<link rel="canonical" href="([^"]+)"/.exec(html)?.[1];
				if (!own || /http-equiv="refresh"|<meta name="robots" content="[^"]*noindex/.test(html)) continue;
				(byLang[/<html lang="([^"]+)"/.exec(html)?.[1] ?? 'en'] ??= []).push(own);
			}
			const xml = (/** @type {string} */ tag, /** @type {string} */ item, /** @type {string[]} */ urls) =>
				`<?xml version="1.0" encoding="UTF-8"?>\n<${tag} xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<${item}><loc>${u}</loc></${item}>`).join('\n')}\n</${tag}>\n`;
			for (const [lang, urls] of Object.entries(byLang)) writeFileSync(new URL(`sitemap-${lang}.xml`, dir), xml('urlset', 'url', urls.sort()));
			writeFileSync(new URL('sitemap.xml', dir), xml('sitemapindex', 'sitemap', Object.keys(byLang).sort().map((l) => `https://scenerity.org/sitemap-${l}.xml`)));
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
	// the photographs section moved to /street-photography/; old links keep working
	redirects: {
		'/photographs': '/street-photography/',
		'/photographs/': '/street-photography/',
		'/photographs/[slug]': '/street-photography/[slug]',
	},
});
