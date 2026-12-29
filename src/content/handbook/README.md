# Writing a handbook article

An article is written in English and Ukrainian, three files with one slug from `src/data/handbook-chapters.json`, and then translated into the other languages of the site (see Translating):

- `src/content/handbook/<slug>.yaml`: title, summary, cover, related topics, sample figures, sources
- `src/content/handbook/en/<slug>.md` and `uk/<slug>.md`: the text

It appears in the index, in "Related topics" and in previous and next as soon as all languages exist. Until then `HB_PARTIAL=1 npx astro dev` (or `build`) shows it in the languages that are ready; a build without it stops and lists what is missing. `draft: true` in the yaml keeps it out. What Google shows for it, a title and a description, goes into `src/data/search/<lang>.json` (rules in AGENTS.md, Search). The build stops when a text, photo, figure or sample is missing. Copy an existing article to start: `level-and-tilt` uses every figure kind but `pair` and `steps`, `aspect-ratio` has those two.

## The text

Usual headings, in this order; leave one out when there is nothing true to say: the first asks what the topic is and names it (What is the rule of thirds? / Що таке правило третин), What changes when you change it (Що змінюється...), What it costs (Чим за це платять), What studies found or What is known about it (Що показали дослідження / Що про це відомо), Things to try (Що спробувати). Use `##` only.

- A figure stands alone in its paragraph: `[[name]]`. Each figure of the yaml is used once, in the same order in both languages.
- `[[books]]` is no figure: it stands for the list of books with its search, and only the article `books-about-photography` has it.
- Link to another topic with `[words](handbook:slug)`. It stays plain text until that article exists. The words name the topic, so the link makes sense when it is read on its own.
- The name people search for (`src/data/search/<lang>.json`) stands in the headline, in the first heading and once near the start of the text, in a normal sentence. More is not needed. No sentence is there only to hold it.
- `**Words.**` at the start of a paragraph are a run-in heading (lime line under it, no bold type).
- Both languages say the same, paragraph by paragraph. Everyday words first, the photography term in brackets.
- Say what a thing does, what changing it does and what it costs. The reader chooses: no best, no scores, no orders dressed as laws, nothing about what the reader's style should be, no criticism of the photos.
- Say what studies found, how many people took part, and where evidence is thin or missing. Give every result that bears on the topic, also the one that does not fit the paragraph. If only a summary or an extract was read, say so.
- "No study was found" is a fine sentence when it is true. Before writing it, read the article's own sources and the research notes once more for exactly that question.
- Sentence case titles, no em dashes, no "not X but Y", no closing one-liners: a section, paragraph or list item ends with its last fact, without a sentence that sums it up ("So the grid is a common habit", "A match by itself says little").
- Read each sentence with the finding beside it. "The same paintings turned" can mean turned on their side; "turned so that the lines slanted" cannot.

## The yaml

`{ en: ..., uk: ... }` for every visible text. Quote a value that has `: ` or `#` in it, and `edit:` references inside `{ }`.

```yaml
title: { en: Level and tilt, uk: Рівень і нахил }
summary: { en: ..., uk: ... }        # one or two sentences, also the card in the index and the search description
cover: geneva/07-leaf-on-water       # a photo of the site, or shot:<name>
related: [horizon-placement]         # any slug; unfinished ones stay hidden
figures:
  shore:                             # the name used in [[shore]]
    kind: photo
    image: geneva/07-leaf-on-water   # album/file of the site, shot:<name>, or edit:<article>/<sample>
    alt: { en: ..., uk: ... }        # required for an edited sample and for every step
    draw: [thirds]                   # optional lines
    caption: { en: ..., uk: ... }
sources:
  - { name: "Who, year: what", url: "https://..." }
```

| kind | fields | what the reader gets |
|---|---|---|
| `photo` | `image`, `alt`, `draw` | one picture; lines can be switched off |
| `pair` | `items` (two of `image`, `label`, `note`, `draw`, `alt`) | side by side, stacked on a phone |
| `steps` | `steps` (two or more, `label` required) | buttons that change the picture |
| `compare` | `before`, `after` (`image`, `label`, `draw`, `alt`) of one shape | a border moved by mouse, finger or arrow keys |
| `turn` | `image`, `max` (degrees), `draw` (stays still), `edit` | a slider that turns the photo and shows how much is left |

`draw` takes names (`thirds`, `golden-section`, `centre`, `quarters`, `diagonals`, `level`, `spiral-right-bottom` and the other three corners) and shapes. Positions run from 0 to 1, across and down:
`{ line: [x1, y1, x2, y2] }`, `{ path: [[x, y], [x, y]] }` (both take `dash: true`), `{ point: [x, y] }`, `{ box: [x, y, w, h] }`, `{ window: [x, y, w, h] }` (shades everything outside, for showing a crop). New named drawings go into `drawing()` in `src/lib/handbook.ts`.

**Alt texts.** Every edited sample and every step has its own `alt` in both languages. It says what differs in this version and where the drawn lines fall, because a listener does not get the lines. Only an unedited photo outside `steps` may go without one; the album's description is used then.

**As published, as shot.** The photos on the site may have been cropped or developed before they came here. The unedited version is called "As published" / "Як на сайті", and shares of the frame are shares of the published photo. "As shot" / "Як знято" is allowed only for a photo with `"full": true` in `src/data/handbook-settings.json`, and only about its frame, never about its light or colour. A shot (below) may be called "As shot" / "Як знято" when `src/data/handbook-shots.json` has `"full": true` and no `"raw"`: then it is the camera's own uncropped JPEG.

**Where something lies.** Before a caption says that a line, crossing or spiral centre is on something, mark that point on the full photo, zoom in and look. If it falls beside the subject, say so or choose another photo.

Added by the page itself: "Lines drawn for this article", "Edit made for this article, the original is unchanged: ..." with your `edit` text (required with any edited sample), a link to the photo in its album, camera, lens, film, and the recorded settings. Without them it prints "exposure settings not recorded" if the original was read and holds none, and "exposure settings not known" if no original was here to read. Do not type settings, or their absence, into captions.

## Edited samples

1. Add a recipe to `scripts/handbook/samples.json`. The steps (crop, turn, light, contrast, warmth, tint, colour, blur, noise, sharpen, tones) are explained at the top of `make_samples.py`.
2. `uv run scripts/handbook/make_samples.py <article>/<sample>` (no name: all of them). Commit the picture and `src/data/handbook-samples.json`.
3. Use it as `edit:<article>/<sample>` and say in `edit` what was changed.

The script refuses the photos in `not-for-edits.json` (recognisable people). They can be shown unedited or with lines. Faces, bodies and objects are never altered, added or removed. An edit cannot prove what another aperture or shutter speed would have recorded; call it an imitation in the caption.

Settings come from the originals: `uv run scripts/handbook/settings.py [folder]` copies aperture, shutter speed, ISO and focal length, and notes which originals are uncropped. Nothing else is copied. A photo with no entry had no original to read.

## Shots: camera files that are in no album

`shot:<name>` works wherever `album/file` does: `image`, `cover`, and `photo` in `samples.json`.

1. Choose a plain name (`path-in-the-park`). It becomes a public file name: no file number, no date.
2. Add `"path-in-the-park": { "alt": { "en": ..., "uk": ... } }` to `scripts/handbook/shots.json`, which is public, and `"path-in-the-park": "<folder>/<file without its ending>"` to `handbook-originals.json` outside the repository (`HB_MAP`, default `../photo-analyser/`). Folder and file number stay there.
3. `uv run scripts/handbook/make_shots.py path-in-the-park`. The originals are in `HB_ORIGINALS` (default `~/Desktop`) and are only read. Commit both pictures and `src/data/handbook-shots.json`.

A raw file is developed with what macOS has. `"develop": { "temperature": 4000, "tint": 10, "exposure": 0.5 }` changes white balance (kelvin; higher looks warmer) and exposure (stops); what is left out stays as Core Image reads it from the file. Two entries may name the same raw file, and then differ only in what `develop` says. Without the camera's film simulation and its white balance shift the result does not look like the camera's JPEG, so compare raw with raw. Say in the caption which value was changed: the page adds the recorded settings, exposure compensation if there was any, and "Developed from the raw file for this article".

A picture in which macOS finds a face or a figure, also a small one, is refused. Only the owner of the photos sets `"peopleChecked": true`; a writer or an agent never does. Such a shot can be shown, but not edited. The search can miss somebody, so look at the full picture.

## Works by others

A picture or an artist the text mentions is shown. Only works that are free to show: the artist died in 1955 or earlier, and the photo or scan is free too. A protected work gets a link to the museum's page instead, and the text that discusses it can stand beside an own drawing of its layout (`dali-scheme`, with a `licence` written as ten sentences: such a picture counts as the site's own in the page data). Nothing russian.

- Files: `public/photos/handbook/works/<name>-full.webp` (1800 px wide, or as wide as the source) and `<name>-tile.webp` (900 px).
- `src/data/handbook-works.json`: `size` of the full file, `by`, `title`, `year`, `credit` (who keeps it, whose photo), `licence` ("Public domain" is translated, names of licences stay), `url` (the museum's own page). A value that differs from language to language is written as `{ "en": …, "uk": …, … }` with all ten.
- In the yaml: `image: work:<name>` with its own `alt`. Zoom in and look before a line is drawn or a caption says what it crosses.

## Questions and answers

Every article ends with 3 to 5 questions a reader would really ask, in all ten languages: `src/content/handbook/<lang>/faq/<slug>.json`, `{ "items": [{ "q": "…", "a": "…" }] }`. The answer stands in its first sentence, says only what the article or one of its sources says, and may link with `[words](handbook:<slug>)`. A question is not a heading of the article again and is asked in one article only. The build stops when a file is missing. All languages but English also hold `_source`, the mark of the English text: compare, then `node scripts/handbook/faq.mjs <slug> <lang> --stamp`.

## The author and the dates

The byline and the author's box come from `src/components/handbook/Author.astro`, the words from `ui.json` (`bio`, `aboutMore`, `author`, `updated`). `src/data/handbook-dates.json` holds when an article was published and last changed: run `node scripts/handbook/dates.mjs` right before publishing, it changes only the articles whose text, pictures or questions changed.

## Translating

Every language but English and Ukrainian has a folder, `src/content/handbook/<lang>/`. Translate from the English.

- `<slug>.md`: the text, with the same paragraphs, headings, list items, `[[figure]]` lines and `handbook:` links as `en/<slug>.md`, in the same order. Inside a paragraph links may change places when the grammar asks for it.
- `<slug>.json`: the strings of `<slug>.yaml`, one entry for each `{ en, uk }` value, under its path (`"figures.turned.steps.0.label"`). `node scripts/handbook/check.mjs --keys <slug>` prints the whole file with the English values in it. The yaml itself is not touched.
- `"_source"` in that file is a fingerprint of the English article. When the English changes, the check says so in every language: compare, correct the translation, then write the new fingerprint it prints.
- `ui.json`: the words around the articles (`words.en` in `src/lib/handbook-texts.mjs`; keep `{n}`, `{a}`, `{k}`, `{v}`), `handbook` as in the menu (`src/locales/<lang>/ui.json`), and `chapters` with `title` and `summary` by chapter id. The word "Chapters" itself is `chaptersLabel`.
- `shots.json`: one description (`alt`) by name for every shot in `scripts/handbook/shots.json`, for example `"path-in-the-park": "..."`. Needed as soon as there are shots.
- `glossary.md`: which term was chosen for which English one, and why. Read it first and keep to it. The site does not show it.

Numbers are written the way the language writes them (`1,6` in German, a space before `%` in French). f-numbers are written with a point (`f/2.8`), and in Spanish, French, Italian and Polish with a comma (`f/2,8`), in articles and questions alike. Japanese and Chinese use their own punctuation, and `**言葉。**` needs no space after it.

`node scripts/handbook/check.mjs <slug> <lang>` checks one translation, without a slug all of a language, without anything everything.

## Before it is done

`node scripts/handbook/check.mjs <slug>`: `FIX` lines stop it; read every `look` line and check it by hand (missing evidence, spiral centres, last sentences). A script cannot tell whether a caption is true. The translations count: a slug is done when every language is. Then a build, then look at the page in several languages, Japanese and German among them, both themes and at phone width. Open the full photo to see that it shows what the caption says, and measure before drawing a line or giving a number.
