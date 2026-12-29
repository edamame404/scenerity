## Development

When starting the dev server, use background mode:

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

## Upload

After `npx astro build` run `node scripts/keep-old.mjs`, then `npx wrangler deploy`. A new version reaches Cloudflare's servers one by one, so for a minute or two a page and its style files can come from different versions. Three things keep a page whole: the files of the version before stay in the upload (`keep-old.mjs`), a missing file is answered with `no-store` (`worker/index.js`), and a page that misses a style or script file opens again by itself (`Base.astro`). Wait two minutes before checking the live site.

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
- Every other language lives in `src/locales/<code>/`: `ui.json` (interface, About page, place names), `glossary.json`, `study.json` (labels of the scroll journey in the photo viewer) and `albums/<album>.json` with a title, a summary and, per photo file, `alt` and `caption`.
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
- `about`, `street` and `collages` in the same files are the titles and descriptions of those pages. An album shows its own summary; after a short one `Album.astro` adds the number of photos, the country and the cameras, and it ends a summary that is too long at a comma.
- Page data of an article: Article with author and dates, breadcrumbs, one FAQPage with the questions that stand on the page, and an ImageObject with author and licence for every picture. The terms of Kristina's own photos are the line `#rights` at the foot of the About page. No ratings, and nothing that is not visible on the page.
- Every address under `/photos` goes through `photoUrl()` (`src/lib/photo-url.ts`), which adds a mark that changes with the picture. Without it a returning visitor sees a replaced photo in its old version for a day or longer.
- Every picture has an alt text in the language of the page (`photoWords(…).alt`, `altOf`), also the tiles. The picture at the top of a page loads at once (`eager="first"` also gives it priority), its neighbours in the first row too (`eager`), everything lower down waits (`loading="lazy"`, the default of `Tile`). In a handbook article only the visible version of the first figure loads at once.
- After a build: `node scripts/check-search.mjs [dist]` reads every page the way a search engine does (title, description, alt texts, loading order, page data) and must say "all good".

### The handbook's own search

- The search field runs in the visitor's browser. `/<lang>/handbook/search.json` (`src/lib/handbook-index.ts`) is loaded when someone uses the field; the typed words stay after the `#` of the address and are never sent anywhere.
- The article `books-about-photography` holds a list of more than 2,700 books with its own search and filters: `[[books]]` in the text stands for `src/components/handbook/Books.astro`. The table is `src/data/books/books.json`, the sentences about the books are `src/data/books/about/<lang>.json` (keys are the ids of the books), the words on buttons and filters are `src/data/books/words.json`. The page holds the first twelve books; `/<lang>/handbook/books.json` brings the rest when somebody comes near the list. A new book needs a new id, a line in the table and a sentence in all ten languages, otherwise the build stops. No russian authors, publishers or sources.
  - Its search is `src/lib/books-find.ts`. `src/lib/books-names.ts` holds what is searched and never shown: names in Ukrainian and Japanese letters, small words such as "about", the word "book". `also` in `words.json` does the same for topics ("beginner" for the first steps). When no book has all the words, `handbook-match.ts` looks for something close, and the count line says so (`near`). `record` in the table is a page a person can read (a library, a publisher), not an address that answers with raw data.
- `src/lib/handbook-match.ts` finds and orders the articles: it knows endings, slips of the finger, missing accents, camera numbers (f/2.8, 1/250, ISO 100, 50 mm), and Japanese and Chinese words. `src/lib/handbook-find.ts` draws the results. Interface words: `find`, `found`, `none`, `near`, `part`, `clear`, `more` in `handbook-texts.mjs` and every `ui.json`.
- `src/lib/handbook-match-words.ts` holds what each language needs: small words that count for nothing (`SMALL`), endings (`ENDINGS`, `NEAR_ENDINGS`), `APART`, pairs of beginnings that look like one word and are two (`lune/lunette`), and `ABSENT`, subjects that people ask for and that have no article (which camera to buy). A search in `ABSENT` shows nothing, so take its line out when an article about it is written.
- Phone keyboards write a word as one that is still being composed, and Safari empties a field when a page comes back from memory. `handbook-find.ts` has a line for each (`shown`, `defaultValue`); keep them. Before the script has arrived, the form itself carries the words to the front page (`onsubmit` in `Find.astro`).
- No lookbehind (`(?<=`, `(?<!`) in these files. Safari before 16.4 refuses the whole script.
- `find` in `src/data/search/<lang>.json` holds other words people use for an article. Visitors never see them. Give a new article a few. New articles bring new words, so look at the lists in `handbook-match-words.ts` as well: `ABSENT` (subjects without an article), `APART` (words that only look alike) and `TRADITIONAL` (Chinese characters).
- After a build: `node scripts/check-find.mjs [dist]` looks up every headline and every search phrase in ten languages and must say "all good"; `--list` shows what it did not find.

## Photo analyser

`/analyser/` and `/uk/analyser/`. Everything runs in the visitor's browser and the photo never leaves the device. The goal, the rule of the app and the open questions are in `~/src/photo-analyser` (`CLAUDE.md`, `PRODUCT.md`).

- The rule: the page shows what is possible and never says which option is best. No score, no ranking, nothing preselected.
- Texts are in `src/lib/analyser/strings.ts`, English and Ukrainian side by side. Everyday words first, the photography term in brackets, no detail left out. The readings are called measurements there, because the Ukrainian word for a reading would also mean a scientific study. A direction is always given as the rotation that levels the photo.
- `src/lib/analyser/worker.ts` measures the photo off the main thread: `maps`, `core`, `lines`, `exif`. `crops.ts` holds the geometry of the methods, `cut.ts` draws and saves, `page.ts` runs the page. `viewer-link.ts` points the viewer's button at the open photo. The code uses no DOM outside `page`, `cut`, `viewer-link`, `whitebalance-part` and the view files of the parts (`layer`, `view`, `compare-view`, `grid-panel`, `dom`, `read-shot`, `live-camera`), so it also runs in Node.
- Several photos: `files.ts` reads chosen and dropped files and folders, `zip.ts` writes the ZIP (stored, no compression, no library), and the section "several photos" in `page.ts` keeps the choices of each photo.
- The first guess of the subject (`findThings` in `core.ts`) is shown only when the model is sure of it, because a wrong box misleads more than none. Without a subject the crops are placed by the middle of the photo, so every method still shows one, and the page says so.
- The subject model runs in `look.ts`, a worker that `worker.ts` starts and ends, so its memory is back before the measuring. The runtime is compiled once (`loadRuntime`) and handed to every worker (`run.ts`). `split.ts` keeps model weights out of the model file, so they are held once.
- "Look closer" holds readings that need one more model each (press a thing, names, faces, round shapes, where eyes go, tilt, near and far). Their files are fetched only when the visitor switches a reading on. `closer.ts` is the worker, one for each reading that is on; the measuring code is in `press.ts`, `objects.ts`, `face-finder/find.ts`, `forms.ts`, `gaze.ts` and `camera.ts`. What they find is shown or suggested and never changes a crop by itself. Every reading is opened for one photo and closed after it, to free its memory; only the small part of "Press a thing" that answers presses stays open. `AT_ONCE` (`page.ts`) says how many work at the same time: one on phones and small devices, three elsewhere. `cut.ts` reads one full-size photo at a time, and a photo that was passed over in the list is not read.
- White balance is a closed part of the page, and nothing in it runs before the visitor presses something there. `whitebalance-part.ts` is the part itself; `page.ts` asks it for the picture to draw (`picture`), the settings to save with (`settings`, null = every pixel stays as it is) and the second set of light and colour numbers (`tone`). The measuring always reads the photo as opened, never a changed copy. A moving slider shows a quick sketch; the exact picture, the measurements of the whole photo and the strips of a full-size copy are worked out in `whitebalance-worker.ts`, which starts with the first question (`whitebalance-far.ts`; without the worker the page does the same steps itself). There is one list of versions in a fixed order: the photo as shot, the pressed places, the results from the whole photo, and what the sliders were set to (`hand`). Versions with the same rounded numbers share a card, and the version chosen there is the one on the photo and in the saved copy, so there is no second switch for the view. Lost detail is counted on single pixels of the file at full size (`singlePixels` in `cut.ts`), because an averaged small copy hides it. While the part waits for a press (`asks`), a press on the photo goes to it alone, and a slider, a card or the whole-photo button ends the waiting. While the part is open the straight lines are hidden (`bare` in `page.ts`), and their switch brings them back. On a phone `steady` and the empty places of the buttons (`an-room`) keep the sliders still under the finger. The first version is called "As shot" for every photo, as on the rest of the page. The choice is kept with each photo of the list (`Choice.balance`) and in what a copy is made from (`Cut.balance`). `whitebalance.ts`, `whitebalance-read.ts`, `whitebalance-words.ts` and `shared/` come from `~/src/photo-analyser/modules/whitebalance` (its `README.md` has the measured numbers, and its tests stay there); a change belongs in both places. The words of the page around them are under `balance` in `strings.ts`.
- Six more parts come from `~/src/photo-analyser/modules` (`freecrop`, `tones`, `vanishing`, `grids-compare`, `camera`, `faces`), each in a folder of its own under `src/lib/analyser/` with its words in both languages and its look. Their `README.md`, measured numbers and tests stay in the modules; a change belongs in both places. `page.ts` only creates them and asks them what to draw.
  - Every part is one closed line or one button until the visitor opens it, so the page of somebody who opens nothing stays as it was. `freecrop/` (crop by hand) begins with a button in the Crops section; its button moves under the photo only while that crop is on the photo, because a taller bar there would let go of the photo on phones (`an-loose`). `tones/` and `vanishing/` are closed parts beside "Look closer". The seven method grids stay in sight (`data-k="o-..."`), the ten others wait in "More lines to lay over the photo" (`g-...`). The comparison appears with the second photo. The camera is the third button at the top (`live-camera/`), and says before the first picture that a photo stays only in this page until it is saved; it goes off as soon as the page is hidden, and on a phone on its side its words and buttons move beside and under the picture (`seat` in `live-camera.ts`). The live picture has every shape, line set and method of the page. A visitor marks subjects by a press or a drawn box, `live-mark.ts` follows them from picture to picture, and `framesOf` in `crops.ts` places the frame, which may reach past the edge because a camera can turn. A lost mark is looked for one at a time and has to match by 0.85, so that it does not settle on a similar place. Faces are one more row of "Look closer" (`face-finder/`).
  - One kind of press on the photo at a time: crop by hand, a place for the white balance, a marked point or a box, the handle where lines meet. Whatever begins ends the others: a subject, a box or a point through `freePhoto()`, the crop by hand (`startByHand`) and the white balance (`asks`) directly. These two also drop a press on a thing whose answer is still on its way (`seeking`). Esc ends the crop by hand and the white balance.
  - Tones, "near and far" and "where eyes go" share one place over the photo (`.an-map`), so each switches the others off and says so. Tones are read from the photo as opened. When the visitor changes the white balance, the photo takes its own colours back, so that the change shows, and the line under it says so. Tones that are on stay on for the next photo; the thresholds are kept with each photo (`Choice.tones`). Over the tones the straight lines have a switch position of their own, off at first (`linesToo`).
  - Kept with each photo of the list: `Choice.hand` (the crop by hand, also the ones that were put aside; a frame that takes in the whole photo is no crop, and Done without a change puts back what was there), `Choice.meet` (where lines meet) and `Choice.balance`. File names join them, for example `-by-hand-white-balance`.
- No file in `public/analyser/` may be larger than 25 MiB (limit of the host), which is why one model comes in two parts. The `.gz` files are unpacked by the page.
- The models and the licence texts are in `public/analyser/`, the credits in `NOTICE.txt`. The runtime comes from the npm package `onnxruntime-web` and is served from this site, never from another one.
- The logo is `src/components/AnalyserLogo.astro` ("Left open"). It stands before the page title, in place of the > and _ that the other headings of the site have; its look and movement are `.an-logo` in `src/styles/global.css`.
- The photo viewer of the albums has no link to the analyser (the owner took it out on 29 December 2026). An address with `?photo=` still opens a photo of this site there; it can be studied and not saved.
