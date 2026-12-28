## Development

When starting the dev server, use background mode:

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)

## Languages

The list of languages is `LANGUAGES` in `src/i18n.ts`. English has no prefix; every other language is served from `src/pages/[lang]/` under its code (`/uk/`, `/fr/`, ...).

- English and Ukrainian texts live in `src/i18n.ts`, `src/data/glossary.ts` and next to each photo in `src/content/`.
- Every other language lives in `src/locales/<code>/`: `ui.json` (interface, About page, place names), `glossary.json`, `study.json` (labels of the Study tool in the photo viewer) and `albums/<album>.json` with a title, a summary and, per photo file, `alt` and `caption`.
- A missing text shows in English and breaks nothing. After adding photos, albums, places or interface words, run `node scripts/check-locales.mjs` and fill in what it lists, in every language.
- To add a language: one line in `LANGUAGES`, a new folder in `src/locales/` and the handbook in `src/content/handbook/<code>/`.
- A page that does not exist in every language passes `langs={['en', 'uk']}` to `Base`, so the switch and the hreflang tags leave the others out.
- The switch itself is `src/components/LangPicker.astro`; `/lab/languages/` (dev only) shows its variants side by side.

## Handbook

`/handbook/`, `/uk/handbook/`, `/de/handbook/` and so on: one article per camera setting, composition method, light reading and editing step, with the site's own photos as samples. How to write one: `src/content/handbook/README.md`. Check with `node scripts/handbook/check.mjs`.

- It exists in every language of the site. English and Ukrainian are the originals; the other languages are translated from the English into `src/content/handbook/<lang>/`, and unlike the rest of the site a missing or unfinished translation stops the build. `HB_PARTIAL=1 npx astro build` (or `dev`) leaves unfinished pages out, for trials only.
- Only finished articles show. Chapters and their order are in `src/data/handbook-chapters.json`; a slug listed there without an article shows nowhere.

## Search

- `src/data/search/<lang>.json` holds what Google shows: `title` and `desc` of the home page, the handbook's front page and every article, one file per language. `term` is the name people search for; it stands in brackets after a headline that does not hold it. `line` is the sentence under the home page's headline, `h1` the headline of the handbook's front page. Without an entry a page shows its headline and summary.
- A new article needs an entry in all ten files. Title: at most 48 characters (Ukrainian 46, Japanese and Chinese 24), because the page adds " / Scenerity". Description: 110 to 155 characters (Japanese and Chinese 55 to 80). Both only promise what the article holds, and call nothing the best.
- `src/lib/search.ts` and `src/layouts/Base.astro` write the page's one address (canonical), the picture for sharing and the page data (schema.org). `astro.config.mjs` writes `/sitemap.xml` and one page list per language from the finished pages.
- After a build: `node scripts/check-search.mjs [dist]` reads every page the way a search engine does and must say "all good".
