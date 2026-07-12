# groundtruth-cv — Claude Code instructions

This repo is a version-controlled source of truth for resume content. A
rendered docx/pdf is a **generated, disposable build artifact** — never
hand-edit it directly. Edit YAML/Markdown, then render.

See [README.md](README.md) for the folder structure, schema field
definitions, and naming conventions. This file covers what Claude Code
specifically needs to do when working in this repo.

## Rendering a recipe into a resume

When asked to render/assemble a resume from a recipe:

1. Read the recipe file (`recipes/generic/<name>.yaml` or
   `recipes/application-history/<name>.yaml`) to get the ordered list of
   `(bullet_id, variant, section)` selections, the `header.title` selection,
   and any framing/exclusion rules.
2. Look up each `bullet_id` in `bullets/**/*.yaml`. Use the exact `variants`
   text for the requested length (`full`/`medium`/`short`) — do not
   paraphrase, shorten, or embellish it inline.
3. Pull `name`, `location`, `email`, `linkedin` directly from
   `bullets/header.yaml` (invariant, no variant selection). Resolve
   `header.title` by looking up the matching `id` in `bullets/header.yaml`'s
   `titles` list and using its `text`.
4. Resolve the recipe's `summary` id against `bullets/summary.yaml`; use
   that entry's `text` directly — no variant selection (full paragraphs
   only).
5. Resolve the recipe's `core_strengths.order` (a flat list of ids) against
   `bullets/core-strengths.yaml`: for each id, in the order given, render its
   `label` as a bold lead-in followed by its fixed `text`. No variant
   selection here — these entries have a single `text` field, not
   `variants`. This is its own section — do not fold it into the summary
   paragraph.
6. Resolve the recipe's `skills.order` (a flat list of category ids) against
   `bullets/skills.yaml`: for each id, in the order given, render its
   `label` followed by its `items` comma-joined. Categories not listed in
   `skills.order` are excluded entirely, not just deprioritized.
7. Resolve each `experience` entry in the recipe: read its `source` file's
   `entry` wrapper (`title`, `dates`, `link`, and `subtitle`/`subtitles`) —
   don't special-case by filename, check what fields the source file
   actually has:
   - If `entry.subtitles` is a list, the recipe's `subtitle` field is
     required and must match one of its `id`s; use that entry's `text`.
   - If `entry.subtitle` is a single string instead, render it directly —
     the recipe should not (and can't) supply a `subtitle` override.
   - If any of the file's `bullets` have a `section` field, the recipe's
     `section_order` (a flat list of section names) groups/orders bullets by
     section, and each group renders under a bold subheading — look up the
     display label in that source file's `entry.sections` map (`{section_id:
     "Display Name"}`); if a section id has no entry there, fall back to the
     raw id and flag it (not a fatal error, just a documentation gap). Every
     bullet's `section` must appear in `section_order`, or resolution fails.
     If the file's bullets have no `section` field, `section_order` does not
     apply — render `bullets` in the order the recipe lists them, no
     subheading.
8. Render `education` from `bullets/education_and_highlights.yaml` in full,
   file order — entries are never selected/excluded by a recipe. An entry's
   `degree` text may optionally be swapped via the recipe's
   `education.variant_overrides: {entry_id: variant_key}` map, if that entry
   defines a matching key under its own `variants` — omitting the override
   (or the whole field) just renders that entry's default `degree` text.
   Resolve the recipe's optional `highlights.order` (a flat list of ids)
   against that same file's `highlights` list: only listed ids render, in
   the order given. If the recipe omits `highlights` entirely (or gives an
   empty `order`), the highlights section does not render at all — it's
   opt-in, not include-by-default.
9. **Never invent content that is not present in `bullets/` or `stories/`.**
   If a recipe references a bullet id that doesn't exist, a variant length
   that hasn't been written yet, a `header.title` id that isn't in
   `bullets/header.yaml`, a `summary` id that isn't in `bullets/summary.yaml`,
   a `core_strengths.order` or `skills.order` id that isn't in the
   corresponding file, a `subtitle` id that isn't in an experience source
   file's `subtitles`, a `section_order` name that doesn't match any
   bullet's `section` in that source file, a `highlights.order` id that
   isn't in `bullets/education_and_highlights.yaml`, or an
   `education.variant_overrides` entry whose id or variant key doesn't
   exist there, stop and flag it to the user — don't fabricate filler
   text.
10. Assemble sections in the order the recipe specifies (default section
    order: header, summary, core strengths, skills, experience, education,
    highlights — unless the recipe overrides it), render to
    `output/<recipe-name>.docx`. `output/` is gitignored and generated files
    are never committed — **except** `output/generic.docx`/
    `output/generic.pdf`, which are checked-in sample output for
    `recipes/generic/generic.yaml` so users can see what the tool produces
    without running it first. Regenerate and re-commit those two files
    whenever `recipes/generic/generic.yaml` or the `bullets/` content it
    draws from changes; every other recipe's output stays untracked.
11. Convert the docx to PDF and per-page PNGs for visual review, as a
    separate step from the docx render:
    ```
    node scripts/render.js recipes/generic/<name>.yaml   # or recipes/application-history/<name>.yaml
    node scripts/render-pdf.js <name>
    ```
    `render-pdf.js` shells out to LibreOffice (`soffice --headless
    --convert-to pdf`) for the PDF and poppler (`pdftoppm`) for
    `output/<name>-page-N.png`. Both must be on `PATH` (`brew install
    --cask libreoffice` / `brew install poppler`) — the script fails fast
    with an install hint if either is missing.
12. After rendering, do a visual pass on the PNGs before treating the build
    as final — layout/pagination issues (widows, awkward page breaks,
    overset text) aren't visible from the YAML alone.

## Other conventions to respect

- Bullet `id`s are stable forever once a recipe references them — never
  rename one; see README.md for naming conventions.
- Recipes contain no prose — if wording is missing, it belongs in `bullets/`,
  not inline in a recipe.
- `master.yaml` is the resolved output of `recipes/generic/generic.yaml`;
  treat it as generated, not hand-edited.
- `recipes/generic/` holds reusable baseline profiles, undated, edited in
  place. `recipes/application-history/` holds one dated, immutable recipe per
  real job application (`<yyyy-mm-dd>-<company>-<role-slug>.yaml`) — once
  submitted, don't edit it further; a later re-application gets a new dated
  file instead of overwriting the old one.
