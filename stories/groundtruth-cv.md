# groundtruth-cv — why I built a "resume as code" system that refuses to let an AI write for me

## The pain point

Every job search cycle I've gone through has the same failure mode: I write one "master" resume, then hand-tailor it per application by copy-pasting into a new doc and editing bullets to sound more relevant to whatever JD I'm looking at. Three things go wrong doing this by hand, and they get worse the more applications I send:

1. **Drift.** After the fifth or sixth tailored copy, I've lost track of which version has which claim. Is the escalation-lead bullet still worded the way I originally meant it, or did I already round it up once and I'm now rounding up on top of that? There's no single source of truth, so the "master" resume itself silently rots.
2. **Embellishment creep, especially with AI in the loop.** The moment I used an LLM to "tailor this for the JD," it did what it's optimized to do: make the bullet sound more relevant. "Maintained a service" quietly becomes "architected a mission-critical platform." An impact number that was never measured gets inferred because the sentence reads better with one. None of that is malicious — it's just what generation does when the objective is "sound good for this JD." But a resume bullet is a factual claim I have to defend live, in an interview, months after I wrote it. Silent embellishment isn't a style improvement, it's a liability I inherit later, usually under pressure.
3. **Loss of institutional memory.** Every time I overwrote a resume doc directly, I lost more than the previous wording — I lost the reasoning. Why did I cut a bullet for one application but keep it for another? Reusing an old resume as a starting point months later, I had no way to reconstruct that judgment — only the flattened final output survived.

Condensed: I wanted an AI coding agent's speed for the *mechanical* parts of tailoring — selecting, reordering, laying out, rendering — without letting it anywhere near inventing the *facts*, and without losing either the raw material or the reasoning behind each tailoring decision along the way.

## How it works: two phases, two different rules

The core design decision isn't "AI never writes." It's that what the AI is allowed to do depends entirely on which phase it's operating in.

**Phase 1 — Capture.** I write the raw, uncompressed version of something that happened in `stories/*.md`, close to when it happened, while details are fresh. From there, the AI can help draft the distilled bullet — propose wording, tighten a sentence, draft `full`/`medium`/`short` variants — but nothing lands in `bullets/**/*.yaml` without my sentence-by-sentence approval. This is collaborative authorship: the AI is allowed to write here, because I'm reviewing every word against material I actually supplied, in real time, while I still remember the details well enough to catch drift immediately. Once approved, a bullet is locked under a stable `id` that never gets renamed.

**Phase 2 — Customize.** Here the AI is only allowed to *select*: which pre-approved bullet ids, at which length, in which order, go into a recipe for a given job description — never prose. `CLAUDE.md` is the contract enforcing this boundary: it treats any invented content at this stage as a hard failure — stop and flag, don't fabricate. I still review and approve the final composition before anything renders.

## Our workflow: stories → bullets → recipe → rendered resume

1. **`stories/*.md`** (phase 1 input) — free-form, uncompressed write-ups, captured close to when something actually happened.
2. **`bullets/**/*.yaml`** (phase 1 output) — distilled, tagged, length-variant resume content, AI-assisted draft, sentence-by-sentence human approval, then locked under a stable `id`.
3. **`recipes/{generic,application-history}/*.yaml`** (phase 2) — pure selection: bullet ids, variant lengths, a chosen summary/title/core-strengths/skills set, a section order. Never prose. `generic/` holds reusable baseline framings; `application-history/` holds one dated, immutable recipe per real application, kept forever.
4. **`scripts/render.js` + `scripts/render-pdf.js`** (end of phase 2) — resolves the approved recipe against `bullets/` into a `.docx`, then converts to PDF and per-page PNGs for a visual pagination check before anything goes out.

## One more distinction: content vs. presentation

The phase 1/phase 2 rule governs *content* — anything that makes a factual claim about what I did. It doesn't restrict the AI in general. The render pipeline — layout, styling, `scripts/render.js` — carries no factual claim, so it's fair game for full AI-assisted iteration any time, with no phase gate. If I want the resume to look different, I can show Claude a screenshot of the format I want and have it modify the render script directly — I've done exactly that to change the resume's visual layout before. The line that matters isn't "did the AI touch this file," it's "does this file assert something about my history." `bullets/` and `recipes/` do. `scripts/render.js` doesn't — it just draws the page.

## How it's different from existing "resume as code" tools

Before building this I looked at what exists — RenderCV, YAMLResume, zhiweio/resume-as-code, javiera-vasquez/claude-code-job-tailor. The pattern across most of them collapses both phases into one: an AI layer that *rewrites prose per application* (STAR-format tailoring, JD-optimized rephrasing) at the exact moment it's also deciding what to include. More flexible — a bespoke sentence per JD — but the text stops being a fixed, auditable artifact, and every tailoring pass is a fresh chance for a claim to drift.

This repo splits those into two phases with different rules on purpose: AI-assisted writing happens once, early, under close human review, while memory is fresh (phase 1); AI-assisted tailoring happens repeatedly, per application, under a hard no-invention constraint (phase 2). The surface area stays deliberately small either way — one YAML schema, one ~300-line render script, no framework, no LaTeX/Typst toolchain, no scoring system. The bet was that a general-purpose coding agent, talking to me conversationally, is enough to do both jobs — as long as each phase has the right leash on it.

Net effect: the AI still helps me craft my story, working from my own material — it just can never invent a new one and slip it into my resume.
