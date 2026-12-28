# Writing a handbook article

An article is three files with one slug from `src/data/handbook-chapters.json`:

- `src/content/handbook/<slug>.yaml`: title, summary, cover, related topics, sample figures, sources
- `src/content/handbook/en/<slug>.md` and `uk/<slug>.md`: the text

It appears in the index, in "Related topics" and in previous and next as soon as all three exist. `draft: true` in the yaml keeps it out. The build stops when a text, photo, figure or sample is missing. Copy an existing article to start: `level-and-tilt` uses every figure kind but `pair` and `steps`, `aspect-ratio` has those two.

## The text

Usual headings, in this order; leave one out when there is nothing true to say: What it is (Що це), What changes when you change it (Що змінюється...), What it costs (Чим за це платять), What studies found or What is known about it (Що показали дослідження / Що про це відомо), Things to try (Що спробувати). Use `##` only.

- A figure stands alone in its paragraph: `[[name]]`. Each figure of the yaml is used once, in the same order in both languages.
- Link to another topic with `[words](handbook:slug)`. It stays plain text until that article exists.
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

Added by the page itself: "Lines drawn for this article", "Edit made for this article, the original photo is unchanged: ..." with your `edit` text (required with any edited sample), a link to the photo in its album, camera, lens, film, and the recorded settings. Without them it prints "exposure settings not recorded" if the original was read and holds none, and "exposure settings not known" if no original was here to read. Do not type settings, or their absence, into captions.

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

## Before it is done

`node scripts/handbook/check.mjs <slug>`: `FIX` lines stop it; read every `look` line and check it by hand (missing evidence, spiral centres, last sentences). A script cannot tell whether a caption is true. Then a build, then look at the page in both languages, both themes and at phone width. Open the full photo to see that it shows what the caption says, and measure before drawing a line or giving a number.
