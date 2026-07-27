# groundtruth-cv

Version-controlled source of truth for resume content. A rendered docx/pdf is a
**generated, disposable build artifact** — never hand-edited directly. Edit
YAML/Markdown here, then render.

See [DESIGN_PHILOSOPHY.md](DESIGN_PHILOSOPHY.md) for why this repo constrains
the AI to *select* pre-approved content rather than *generate* new prose, and
[PRIOR_ART.md](PRIOR_ART.md) for how this compares to other "resume as code"
tools.

[![Why groundtruth-cv](https://img.youtube.com/vi/cXd-Zzr9A6s/maxresdefault.jpg)](https://www.youtube.com/watch?v=cXd-Zzr9A6s)

▶️ *Click above to watch a short video on why this project is useful.*

## Folder structure

```
groundtruth-cv/
├── CLAUDE.md               ← Claude Code instructions (auto-loaded), points back to this file
├── README.md               ← this file: schema conventions + naming conventions
├── DESIGN_PHILOSOPHY.md    ← why AI selects/assembles content instead of generating it
├── PRIOR_ART.md            ← how this compares to other "resume as code" tools
├── master.yaml             ← fully-assembled "everything" resume, output of a generic recipe
├── stories/                ← raw material: full, messy, uncompressed accomplishment write-ups
├── bullets/                ← distilled resume content, tagged, in full/medium/short variants
│   ├── header.yaml         ← name/contact (invariant) + labeled title-line variants
│   ├── experience/
│   ├── summary.yaml
│   ├── core-strengths.yaml
│   ├── skills.yaml
│   └── education_and_highlights.yaml
├── recipes/
│   ├── generic/            ← reusable baseline profiles, not tied to one application
│   │   └── generic.yaml
│   └── application-history/ ← one recipe per (placeholder) job application, dated + kept forever
│       └── 2026-01-15-example-co-example-role.yaml
├── scripts/                ← render.js (yaml → docx) + render-pdf.js (docx → pdf/png)
└── output/                 ← generated docx/pdf/png, gitignored/disposable — except
                               generic.docx/generic.pdf, which are checked in as
                               a sample of the generic recipe's output
```

## Rendering

Two separate steps — resolve the recipe into a docx, then convert that docx
for visual review:

```
node scripts/render.js recipes/<name>.yaml     # → output/<name>.docx
node scripts/render-pdf.js <name>               # → output/<name>.pdf + output/<name>-page-N.png
```

`render-pdf.js` shells out to LibreOffice (`soffice`) for the PDF conversion
and poppler (`pdftoppm`) for the per-page PNGs — install both once via
`brew install --cask libreoffice` and `brew install poppler`. The PNGs exist
so the rendered layout can be reviewed inline (e.g. in an editor/chat) without
opening the PDF separately.

## Key concepts

- **Stories** (`stories/*.md`) — where new accomplishments get written first, in
  full uncompressed detail, close to when they happen. Free-form prose. Useful
  beyond resumes too (interview prep, perf reviews).
- **Bullets** (`bullets/**/*.yaml`) — distilled resume content, one entry per
  accomplishment/fact. Each entry has:
  - `id` — stable, kebab-case, unique within its file. **Never rename an `id`
    once a recipe references it** — recipes select by id.
  - `tags` — free-form list for filtering/framing (e.g. `[backend, leadership,
    distributed-systems]`).
  - `variants` — `{ full, medium, short }` strings. Start with `full` only;
    backfill `medium`/`short` once the underlying story exists for context.
- **Header** (`bullets/header.yaml`) — doesn't fit the bullet or recipe shape,
  so it's its own file:
  - `name`, `location`, `email`, `linkedin` — invariant fields. Every recipe
    pulls these directly; no variant selection.
  - `titles` — a list of labeled title-line variants (`{ id, text }`), since
    the title line is framing-dependent per job the same way a summary is.
    A recipe selects one by `id` (e.g. `header: {title: backend-leadership}`).
- **Core strengths** (`bullets/core-strengths.yaml`) — a distinct, separately
  rendered section from the summary: a scannable "4-bullet pitch" for a
  recruiter skimming in ~10 seconds, not prose folded into the summary
  paragraph. Fixed capability statements, not accomplishments that get
  compressed under space pressure — so no `variants`/length selection, just:
  - `id` — stable, kebab-case, unique within the file.
  - `tags` — free-form list for filtering/framing.
  - `label` — the short bold lead-in phrase (e.g. `"High-Availability
    Operations"`), rendered before `text` on the same bullet line.
  - `text` — the single fixed description string.
  A recipe controls only which entries are included and their order, via a
  flat `order: [id, id, ...]` list (typically 3-5 ids, to stay scannable),
  independently of which summary/title is chosen.
- **Education & highlights** (`bullets/education_and_highlights.yaml`) —
  two small fixed-fact sections sharing one file:
  - `education` — a list of `{id, degree, institution, dates}`, plus an
    optional `variants: {key: text}` map per entry. Always rendered in
    full, file order — entries are never included/excluded by a recipe, but
    a recipe may swap an entry's `degree` text via
    `education.variant_overrides: {id: variant_key}`.
  - `highlights` — a list of `{id, tags, text}`, same opt-in pattern as
    `skills`/`core-strengths`: a recipe includes a `highlights.order: [id,
    ...]` list to render specific entries in that order; omitting the field
    (or an id) excludes it. Nothing renders by default.
- **Experience** (`bullets/experience/*.yaml`) — one file per role/project.
  Shape:
  - `entry` — `title`, `dates`, optional `link`, and either a single
    `subtitle` string (fixed) or a `subtitles` list of `{id, text}` (a recipe
    picks one by id, framing-dependent like a summary). Optionally
    `sections` — a `{section_id: "Display Name"}` map, only needed if this
    file's `bullets` use a `section` field.
  - `bullets` — standard bullet shape (`id`, `tags`, `variants`), plus an
    optional `section` field per bullet for grouping under a subheading.
  A recipe's `experience` list has one entry per source file: `source` (the
  file path), `subtitle` (if the file has `subtitles`), `section_order` (if
  the file's bullets have `section`s — renders as bold subheadings, and must
  cover every section among the selected bullets), and `bullets` (a list of
  `{id, variant}`). Dropping a whole section is just a matter of not
  selecting any of its bullets — no separate exclusion mechanism needed.
- **Recipes** (`recipes/generic/*.yaml`, `recipes/application-history/*.yaml`)
  — thin files that assemble a resume:
  - which bullet `id`s to include, and which `variant` length to use for each
  - section order
  - framing controls (e.g. which skill categories or highlight entries to
    include/exclude)
  - **No prose lives in a recipe.** If a recipe needs wording that doesn't
    exist yet, that wording belongs in `bullets/`, not inline in the recipe.
  - `recipes/generic/` — reusable baseline profiles, not tied to a specific
    (placeholder) application. Not dated — edited in place as the framing
    evolves.
  - `recipes/application-history/` — one recipe per (placeholder) job
    application. Dated and never edited after the fact once submitted; a
    re-application to the same company later gets a new dated file, not an
    overwrite.
- **master.yaml** — the resolved output of a `recipes/generic/*.yaml` baseline
  (everything, full length). A sanity-check reference showing all available
  content, not hand-edited directly.

## Naming conventions

- Bullet ids: kebab-case, stable forever (e.g. `role-b-bullet-9`).
- Recipe filenames:
  - `recipes/application-history/<yyyy-mm-dd>-<company>-<role-slug>.yaml`
    (e.g. `2026-01-15-example-co-example-role.yaml`) — the date is the day
    the recipe was tailored/submitted, since that's part of the record's
    real identity (you may apply to the same company again later).
  - `recipes/generic/<role-slug>.yaml` (e.g. `generic.yaml`) — no date; it's
    a living baseline, not a point-in-time record.
- Story filenames: kebab-case matching the accomplishment (e.g.
  `example-story.md`), not required to match a single bullet id 1:1.

## AI assembly instructions

See [CLAUDE.md](CLAUDE.md) — Claude Code reads that file automatically and it
covers how a recipe gets resolved into a rendered docx.

## Open items / not yet decided

- Formal JSON Schema validation for bullets/recipes — deferred; relying on
  this README's conventions + discipline for now. Revisit if structural
  mistakes become frequent.
