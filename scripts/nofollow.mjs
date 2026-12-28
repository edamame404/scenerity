// Marks every link that leaves scenerity.org with rel="nofollow", in all finished pages of a folder.
// The build runs it by itself (astro.config.mjs). After copying pages into dist by hand: node scripts/nofollow.mjs dist
// `node scripts/nofollow.mjs dist --check` changes nothing and fails if a link was missed.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const own = /^(?:www\.)?scenerity\.org$/i;
// one tag, with quoted values kept whole so that a ">" inside them does not end it
const TAG = /<(a|area|form)\b((?:"[^"]*"|'[^']*'|[^'">])*)>/gi;
const attr = (/** @type {string} */ name) => new RegExp(`(\\s${name}\\s*=\\s*)("([^"]*)"|'([^']*)'|([^\\s"'>]+))`, 'i');
const value = (/** @type {RegExpExecArray | null} */ m) => m && (m[3] ?? m[4] ?? m[5]);

/** @param {string} href */
export const external = (href) => {
	try {
		const u = new URL(href.replace(/&amp;/g, '&').trim(), 'https://scenerity.org/');
		return /^https?:$/.test(u.protocol) && !own.test(u.hostname);
	} catch {
		return false;
	}
};

/** @param {string} html */
export const nofollow = (html) => {
	let links = 0, changed = 0;
	// scripts, styles and comments are left as they are
	const out = html.replace(/<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>|<!--[\s\S]*?-->|<(?:a|area|form)\b(?:"[^"]*"|'[^']*'|[^'">])*>/gi, (part) => {
		TAG.lastIndex = 0;
		const t = TAG.exec(part);
		if (!t || t.index !== 0) return part;
		const href = value(attr(/^form$/i.test(t[1]) ? 'action' : 'href').exec(t[2]));
		if (!href || !external(href)) return part;
		links++;
		const rel = attr('rel').exec(t[2]);
		const words = (value(rel) ?? '').split(/\s+/).filter(Boolean);
		if (words.some((w) => w.toLowerCase() === 'nofollow')) return part;
		changed++;
		const next = `"${[...words, 'nofollow'].join(' ')}"`;
		return rel ? part.replace(rel[0], () => rel[1] + next) : part.replace(/^<\w+/, (s) => `${s} rel=${next}`);
	});
	return { out, links, changed };
};

/** @param {string} dir @param {boolean} [check] */
export const nofollowDir = (dir, check) => {
	let pages = 0, links = 0, changed = 0;
	for (const f of readdirSync(dir, { recursive: true, encoding: 'utf8' })) {
		if (!f.endsWith('.html')) continue;
		const file = join(dir, f);
		const r = nofollow(readFileSync(file, 'utf8'));
		pages++; links += r.links; changed += r.changed;
		if (r.changed && check) console.log('missing nofollow:', f);
		if (r.changed && !check) writeFileSync(file, r.out);
	}
	return { pages, links, changed };
};

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
	const check = process.argv.includes('--check');
	const r = nofollowDir(process.argv[2] ?? 'dist', check);
	console.log(`${r.pages} pages, ${r.links} links to other sites, ${r.changed} ${check ? 'without nofollow' : 'marked now'}`);
	if (check && r.changed) process.exit(1);
}
