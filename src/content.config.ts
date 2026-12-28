import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import type { Lang } from './i18n';

const uk = z.object({ title: z.string(), summary: z.string(), text: z.array(z.string()).optional(), dateLabel: z.string().optional() });

const thoughts = defineCollection({
	loader: glob({ pattern: '**/*.md', base: './src/content/thoughts' }),
	schema: z.object({
		title: z.string(),
		date: z.coerce.date(),
		summary: z.string(),
		book: z.string().optional(),
		draft: z.boolean().default(false),
	}),
});

const thoughtsUk = defineCollection({
	loader: glob({ pattern: '**/*.md', base: './src/content/thoughts-uk' }),
	schema: z.object({
		title: z.string(),
		summary: z.string(),
		book: z.string().optional(),
		draft: z.boolean().default(false),
	}),
});

const album = z.object({
		title: z.string(),
		date: z.coerce.date(),
		dateEnd: z.coerce.date().optional(),
		place: z.string().optional(),
		countries: z.array(z.string()).default([]),
		summary: z.string(),
		camera: z.string().optional(),
		lenses: z.union([z.string(), z.array(z.string())]).optional(),
		film: z.union([z.string(), z.array(z.string())]).optional(),
		dateLabel: z.string().optional(),
		text: z.array(z.string()).optional(),
		draft: z.boolean().default(false),
		uk: uk.optional(),
		photos: z.array(
			z.object({
				file: z.string(),
				alt: z.string(),
				caption: z.string(),
				place: z.string().optional(),
				spot: z.string().optional(),
				country: z.string().optional(),
				camera: z.string().optional(),
				lenses: z.union([z.string(), z.array(z.string())]).optional(),
				film: z.union([z.string(), z.array(z.string())]).optional(),
				year: z.number().optional(),
				uk: z.object({ alt: z.string(), caption: z.string() }).optional(),
			}),
		),
	});

const series = defineCollection({ loader: glob({ pattern: '**/*.json', base: './src/content/series' }), schema: album });
// the Collages page (/collages/) is one album of its own, kept apart from the photo series
const collages = defineCollection({ loader: glob({ pattern: '**/*.json', base: './src/content/collages' }), schema: album });


// the handbook: <slug>.yaml holds an article's data and sample figures, <lang>/<slug>.md its text, <lang>/<slug>.json the yaml's strings in the languages other than en and uk (see src/content/handbook/README.md)
const both = z.object({ en: z.string(), uk: z.string() }) as unknown as z.ZodType<Record<Lang, string>>;   // src/lib/handbook.ts adds the other languages
const xy = z.tuple([z.number(), z.number()]), four = z.tuple([z.number(), z.number(), z.number(), z.number()]);
const shapes = z.array(z.union([
	z.string(),
	z.strictObject({ line: four, dash: z.boolean().optional() }), z.strictObject({ path: z.array(xy).min(2), dash: z.boolean().optional() }),
	z.strictObject({ point: xy }), z.strictObject({ box: four }), z.strictObject({ window: four }),
]));
const shot = z.strictObject({ image: z.string(), alt: both.optional(), label: both.optional(), note: both.optional(), draw: shapes.optional() });
const figure = z.discriminatedUnion('kind', [
	z.strictObject({ kind: z.literal('photo'), ...shot.omit({ label: true, note: true }).shape, caption: both, edit: both.optional() }),
	z.strictObject({ kind: z.literal('pair'), items: z.array(shot).length(2), caption: both, edit: both.optional() }),
	z.strictObject({ kind: z.literal('steps'), steps: z.array(shot.extend({ label: both })).min(2), caption: both, edit: both.optional() }),
	z.strictObject({ kind: z.literal('compare'), before: shot, after: shot, caption: both, edit: both.optional() }),
	z.strictObject({ kind: z.literal('turn'), image: z.string(), alt: both.optional(), max: z.number().max(45), draw: shapes.optional(), caption: both, edit: both }),
]).refine((f) => f.edit || !JSON.stringify(f).includes('"edit:'), 'a figure with an edited sample needs `edit`: what was changed, in both languages');
const handbook = defineCollection({
	loader: glob({ pattern: '*.yaml', base: './src/content/handbook' }),
	schema: z.strictObject({
		draft: z.boolean().default(false),
		title: both, summary: both,
		cover: z.string(),
		related: z.array(z.string()).default([]),
		figures: z.record(z.string(), figure),
		sources: z.array(z.strictObject({ name: z.string(), url: z.url() })).default([]),
	}),
});
const handbookText = defineCollection({ loader: glob({ pattern: ['*/*.md', '!*/glossary.md'], base: './src/content/handbook' }), schema: z.object({}) });

export const collections = { thoughts, thoughtsUk, series, collages, handbook, handbookText };
