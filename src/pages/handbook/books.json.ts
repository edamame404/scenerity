// The whole table of photography books in English, for the search in the article about books.
import type { APIRoute } from 'astro';
import { books, row } from '../../lib/books';
export const GET: APIRoute = () => new Response(JSON.stringify(books.map((b) => row(b, 'en'))), { headers: { 'Content-Type': 'application/json' } });
