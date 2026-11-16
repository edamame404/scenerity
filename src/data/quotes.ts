// Book quotes for the /quotes/ page. The list is pulled from Kristina's public Goodreads quotes by `npm run quotes`
// (scripts/sync-quotes.mjs), which writes quotes.json; nothing here is typed in by hand.
import data from './quotes.json';

export interface Quote { n: number; text: string; author: string; book: string; tags: string[] }

export const quotes: Quote[] = data;
