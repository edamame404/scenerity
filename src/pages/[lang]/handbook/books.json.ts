import type { APIContext } from 'astro';
import type { Lang } from '../../../i18n';
import { HANDBOOK_LANGS } from '../../../lib/handbook-langs';
import { books, row } from '../../../lib/books';
export const getStaticPaths = () => HANDBOOK_LANGS.filter((l) => l !== 'en').map((lang) => ({ params: { lang } }));
export const GET = ({ params }: APIContext) => new Response(JSON.stringify(books.map((b) => row(b, params.lang as Lang))), { headers: { 'Content-Type': 'application/json' } });
