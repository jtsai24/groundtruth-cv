# Design philosophy: selection, not generation

A resume is a historical record — a claim about things that actually
happened. That framing drives the core design decision in this repo: the AI
is only ever allowed to **select and assemble** from a fixed set of
pre-approved statements, never to **write new ones**.

This sounds like a small distinction but it isn't. Ask an AI to "tailor this
bullet for a backend role" and it will happily rephrase, embellish, or
reframe — turning "maintained a service" into "architected a mission-critical
platform," or inferring an impact number that was never measured. None of
that is malicious; it's just what generation does when the objective is
"make this sound good for the JD." But a resume bullet is a factual claim,
and an interviewer will ask about it. Silent embellishment isn't a style
choice, it's a liability the candidate has to defend later, often under
pressure, without having chosen the wording themselves.

So this repo draws a hard line:

- **`bullets/` is the immutable source of truth.** Every accomplishment is
  written once, by the person, in `full`/`medium`/`short` variants, ideally
  distilled from a `stories/` write-up captured close to when it happened —
  while the details are still fresh and easy to state accurately.
- **`recipes/` only select and order.** A recipe is a list of ids and variant
  lengths — never prose. Tailoring a resume for a job means choosing which
  true statements are most relevant, not inventing new ones.
- **The AI-assembly contract (`CLAUDE.md`) treats invention as a hard
  failure.** If a recipe references a bullet id, variant, or section that
  doesn't exist, the correct behavior is to stop and flag it — not to
  fill the gap with plausible-sounding filler.

The tradeoff is real: this approach can't produce a bespoke, JD-optimized
sentence for every application the way a generation-based tool can. What it
buys instead is a simple invariant — anything on the page was true when it
was written down, by the person, not inferred by a model trying to sound
impressive. For something as high-stakes and fact-checkable as a resume,
that trade is worth making.
