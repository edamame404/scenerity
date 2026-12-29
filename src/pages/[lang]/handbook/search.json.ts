import type { APIContext } from 'astro';
import type { Lang } from '../../../i18n';
import { HANDBOOK_LANGS } from '../../../lib/handbook-langs';
import { findIndex } from '../../../lib/handbook-index';
export const getStaticPaths = () => HANDBOOK_LANGS.filter((l) => l !== 'en').map((lang) => ({ params: { lang } }));
export const GET = ({ params }: APIContext) => findIndex(params.lang as Lang);
