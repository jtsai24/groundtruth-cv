# groundtruth-cv

Version-controlled source of truth for resume content. A rendered docx/pdf is a
**generated, disposable build artifact** — never hand-edited directly. Edit
YAML/Markdown here, then render.

## Folder structure

```
groundtruth-cv/
├── CLAUDE.md               ← Claude Code instructions (auto-loaded), points back to this file
├── README.md               ← this file: schema conventions + naming conventions
├── master.yaml             ← fully-assembled "everything" resume, output of the generic recipe
├── stories/                ← raw material: full, messy, uncompressed accomplishment write-ups
├── bullets/                ← distilled resume content, tagged, in full/medium/short variants
│   ├── header.yaml         ← name/contact (invariant) + labeled title-line variants
│   ├── experience/
│   ├── summary.yaml
│   ├── core-strengths.yaml
│   ├── skills.yaml
│   └── education_and_highlights.yaml
├── recipes/                ← one file per job application (or a generic baseline)
│   └── generic.yaml
└── output/                 ← generated docx/pdf, gitignored/disposable — except
                               generic.docx/generic.pdf, which are checked in as
                               a sample of the generic recipe's output
```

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
  - `education` — a list of `{id, degree, institution, dates}`. Always
    rendered in full, file order — no recipe selection.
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
- **Recipes** (`recipes/*.yaml`) — thin files that assemble a resume:
  - which bullet `id`s to include, and which `variant` length to use for each
  - section order
  - framing controls (e.g. which skill categories or highlight entries to
    include/exclude)
  - **No prose lives in a recipe.** If a recipe needs wording that doesn't
    exist yet, that wording belongs in `bullets/`, not inline in the recipe.
- **master.yaml** — the resolved output of `recipes/generic.yaml` (everything,
  full length). A sanity-check reference showing all available content, not
  hand-edited directly.

## Naming conventions

- Bullet ids: kebab-case, stable forever (e.g. `role-b-bullet-9`).
- Recipe filenames: `<company>-<role-slug>-<yyyy-mm>.yaml` (e.g.
  `acme-corp-techlead-2026-07.yaml`), or `generic.yaml` for the baseline.
- Story filenames: kebab-case matching the accomplishment (e.g.
  `example-story.md`), not required to match a single bullet id 1:1.

## AI assembly instructions

See [CLAUDE.md](CLAUDE.md) — Claude Code reads that file automatically and it
covers how a recipe gets resolved into a rendered docx.

## Open items / not yet decided

- Formal JSON Schema validation for bullets/recipes — deferred; relying on
  this README's conventions + discipline for now. Revisit if structural
  mistakes become frequent.
