# Prior art

"Resume as code" is a populated space — worth being upfront about that rather
than implying this is the first YAML-based resume tool. A few notable
projects:

- **[RenderCV](https://github.com/rendercv/rendercv)** (17k+ stars) — YAML
  resume with a built-in AI assistant that tailors the CV per job description
  by editing the YAML directly, rendered via Typst/LaTeX for pixel-perfect
  typesetting. Content and typesetting are separated; content and
  *tailoring-selection* are not — each tailoring pass rewrites the source.
- **[YAMLResume](https://github.com/yamlresume/yamlresume)** — YAML resumes
  with a LaTeX/HTML typesetting engine, explicit separation of content and
  presentation (HTML/CSS as the analogy), CI/CD support via a GitHub Action.
  No concept of selecting a subset of pre-written content per application.
- **[zhiweio/resume-as-code](https://github.com/zhiweio/resume-as-code)** —
  closest in spirit: a modular YAML "Master Timeline" that AI agents
  transform into JD-tailored resumes. The agent's job is to *generate and
  polish new prose* per job description (STAR-format rewriting) rather than
  select from a fixed set of pre-approved variants.
- **[javiera-vasquez/claude-code-job-tailor](https://github.com/javiera-vasquez/claude-code-job-tailor)**
  — a Claude Code system that ranks job requirements and selects relevant
  achievements from YAML, generating tailored PDFs. Closer to this repo's
  "AI selects, doesn't write" model, but with a much larger surface area:
  Zod-validated schemas, React-based templates, cover-letter generation, and
  a requirement-scoring pipeline.
- Smaller YAML → template → PDF pipelines (yamlresume clones, various Python
  generators) that don't have a recipe/variant concept at all — closer to a
  mail-merge than to tailoring.

## What's different here

1. **Bullets are immutable facts; recipes are pure selection.** No prose ever
   lives in a `recipes/*.yaml` file — if wording is missing, it belongs in
   `bullets/`. The AI-assembly contract in `CLAUDE.md` explicitly forbids
   inventing content: every word on the rendered page already existed in
   `bullets/` before a recipe referenced it. Several of the tools above have
   the AI *rewrite* prose per application instead, which is more flexible but
   means the text isn't a fixed, auditable artifact.
2. **Fixed `full`/`medium`/`short` variants, chosen by id.** Length tradeoffs
   are pre-written and recipe-selected, not summarized/truncated by a model
   at render time. Same reliability guarantee as (1), applied to length
   instead of content.
3. **Deliberately minimal surface area.** One YAML schema, one ~300-line
   render script (`scripts/render.js`), no framework, no LaTeX/Typst
   toolchain, no agent-orchestration pipeline, no scoring system. The goal
   was to lean on a general-purpose AI assistant (e.g. Claude Code) to do the
   recipe-authoring and selection work conversationally, rather than build
   bespoke tooling for it.

In short: most of the AI-native tools above trust the AI to *write*; this one
constrains the AI to *select* from content the person already approved. That
tradeoff — less per-application freshness, more auditability — was the point.
