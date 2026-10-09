import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const essays = defineCollection({
	loader: glob({ pattern: '**/*.md', base: './src/content/essays' }),
	schema: z.object({
		title: z.string(),
		date: z.coerce.date(),
		summary: z.string(),
		draft: z.boolean().default(false),
	}),
});

const reviews = defineCollection({
	loader: glob({ pattern: '**/*.md', base: './src/content/reviews' }),
	schema: z.object({
		title: z.string(),
		author: z.string(),
		date: z.coerce.date(),
		summary: z.string(),
		draft: z.boolean().default(false),
	}),
});

const series = defineCollection({
	loader: glob({ pattern: '**/*.json', base: './src/content/series' }),
	schema: z.object({
		title: z.string(),
		date: z.coerce.date(),
		place: z.string().optional(),
		summary: z.string(),
		draft: z.boolean().default(false),
		photos: z.array(
			z.object({
				file: z.string(),
				alt: z.string(),
				caption: z.string(),
				place: z.string().optional(),
			}),
		),
	}),
});

export const collections = { essays, reviews, series };
