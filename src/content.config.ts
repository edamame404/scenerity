import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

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

export const collections = { thoughts, thoughtsUk, series, collages };
