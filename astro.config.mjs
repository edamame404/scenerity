// @ts-check
import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
	// the photographs section moved to /street-photography/; old links keep working
	redirects: {
		'/photographs': '/street-photography/',
		'/photographs/': '/street-photography/',
		'/photographs/[slug]': '/street-photography/[slug]',
	},
});
