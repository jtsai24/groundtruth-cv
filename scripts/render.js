#!/usr/bin/env node
// Resolves a recipes/*.yaml file against bullets/ into a rendered .docx,
// following the algorithm documented in CLAUDE.md. Never invents content —
// any missing id/variant/field reference is a hard error.

const fs = require("fs");
const path = require("path");
const yaml = require("js-yaml");
const {
  Document,
  Packer,
  Paragraph,
  TextRun,
  ExternalHyperlink,
  AlignmentType,
  BorderStyle,
  LevelFormat,
} = require("docx");

const ROOT = path.resolve(__dirname, "..");
const NAVY = "1F3864";
const GRAY = "595959";

function loadYaml(relPath) {
  const full = path.join(ROOT, relPath);
  if (!fs.existsSync(full)) fail(`file not found: ${relPath}`);
  return yaml.load(fs.readFileSync(full, "utf8"));
}

function fail(msg) {
  console.error(`ERROR: ${msg}`);
  process.exit(1);
}

const recipeArg = process.argv[2];
if (!recipeArg) fail("usage: node render.js <recipe-path-relative-to-repo-root>");
const recipe = loadYaml(recipeArg);

const header = loadYaml("bullets/header.yaml");
const summaries = loadYaml("bullets/summary.yaml");
const coreStrengths = loadYaml("bullets/core-strengths.yaml");
const skills = loadYaml("bullets/skills.yaml");
const eduHighlights = loadYaml("bullets/education_and_highlights.yaml");

// ---- header ----
const titleEntry = header.titles.find((t) => t.id === recipe.header?.title);
if (!titleEntry) fail(`header.title id not found: ${recipe.header?.title}`);

// ---- summary ----
const summaryEntry = summaries.find((s) => s.id === recipe.summary);
if (!summaryEntry) fail(`summary id not found: ${recipe.summary}`);

// ---- core strengths ----
const csOrder = recipe.core_strengths?.order || [];
const csResolved = csOrder.map((id) => {
  const e = coreStrengths.find((c) => c.id === id);
  if (!e) fail(`core_strengths.order id not found: ${id}`);
  return e;
});

// ---- skills ----
const skOrder = recipe.skills?.order || [];
const skResolved = skOrder.map((id) => {
  const e = skills.find((s) => s.id === id);
  if (!e) fail(`skills.order id not found: ${id}`);
  return e;
});

// ---- experience ----
const experienceResolved = (recipe.experience || []).map((exp) => {
  const src = loadYaml(exp.source);
  const entry = src.entry;

  let subtitleText = null;
  if (entry.subtitles) {
    if (!exp.subtitle) fail(`${exp.source} has subtitles; recipe must supply a subtitle id`);
    const st = entry.subtitles.find((s) => s.id === exp.subtitle);
    if (!st) fail(`subtitle id not found in ${exp.source}: ${exp.subtitle}`);
    subtitleText = st.text.trim();
  } else if (entry.subtitle) {
    subtitleText = entry.subtitle.trim();
  }

  const bulletMap = new Map(src.bullets.map((b) => [b.id, b]));
  const hasSections = src.bullets.some((b) => b.section);

  function resolveBulletText(id) {
    const req = exp.bullets.find((b) => b.id === id);
    const def = bulletMap.get(id);
    if (!def) fail(`bullet id not found in ${exp.source}: ${id}`);
    const text = def.variants && def.variants[req.variant];
    if (!text) fail(`variant '${req.variant}' not found for bullet ${id} in ${exp.source}`);
    return text.trim();
  }

  function sectionLabel(sectionId) {
    const label = entry.sections && entry.sections[sectionId];
    if (label) return label;
    console.error(
      `WARNING: no display label for section '${sectionId}' in ${exp.source}'s entry.sections; falling back to raw id`
    );
    return sectionId;
  }

  let bulletGroups;
  if (hasSections && exp.section_order) {
    for (const b of exp.bullets) {
      const def = bulletMap.get(b.id);
      if (!def || !exp.section_order.includes(def.section)) {
        fail(
          `bullet ${b.id} in ${exp.source} has section '${def?.section}' not present in section_order`
        );
      }
    }
    bulletGroups = exp.section_order
      .map((sec) => ({
        label: sectionLabel(sec),
        bullets: exp.bullets.filter((b) => bulletMap.get(b.id)?.section === sec).map((b) => resolveBulletText(b.id)),
      }))
      .filter((g) => g.bullets.length);
  } else {
    bulletGroups = [{ label: null, bullets: exp.bullets.map((b) => resolveBulletText(b.id)) }];
  }

  return {
    title: entry.title,
    dates: entry.dates,
    link: entry.link || null,
    subtitle: subtitleText,
    bulletGroups,
  };
});

// ---- education (unconditional, full, file order; degree text optionally
// overridden per recipe via education.variant_overrides) + highlights (opt-in) ----
const eduOverrides = recipe.education?.variant_overrides || {};
const educationResolved = (eduHighlights.education || []).map((edu) => {
  const variantKey = eduOverrides[edu.id];
  if (!variantKey) return edu;
  const variantText = edu.variants && edu.variants[variantKey];
  if (!variantText) fail(`education.variant_overrides: variant '${variantKey}' not found for ${edu.id}`);
  return { ...edu, degree: variantText };
});
const highlightOrder = recipe.highlights?.order || [];
const highlightsResolved = highlightOrder.map((id) => {
  const e = eduHighlights.highlights.find((h) => h.id === id);
  if (!e) fail(`highlights.order id not found: ${id}`);
  return e;
});

// ==================== docx assembly ====================

const BULLET_REF = "bullet-list";

function heading(text) {
  return new Paragraph({
    spacing: { before: 240, after: 100 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: NAVY, space: 4 } },
    children: [new TextRun({ text, bold: true, color: NAVY, size: 24 })],
  });
}

function bulletParagraph(children, level = 0) {
  return new Paragraph({ numbering: { reference: BULLET_REF, level }, children, spacing: { after: 80 } });
}

function labeledBullet(label, text) {
  return bulletParagraph([
    new TextRun({ text: `${label}: `, bold: true }),
    new TextRun({ text }),
  ]);
}

const children = [];

// --- header block ---
children.push(
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after: 40 },
    children: [new TextRun({ text: header.name, bold: true, color: NAVY, size: 36 })],
  }),
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after: 40 },
    children: [new TextRun({ text: titleEntry.text, color: GRAY, size: 22 })],
  }),
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after: 200 },
    children: [
      new TextRun({
        text: `${header.location}  •  ${header.email}  •  ${header.linkedin}`,
        color: GRAY,
        size: 20,
      }),
    ],
  })
);

// --- summary ---
children.push(heading("SUMMARY"));
children.push(new Paragraph({ spacing: { after: 120 }, children: [new TextRun(summaryEntry.text.trim())] }));

if (csResolved.length) {
  children.push(
    new Paragraph({
      spacing: { after: 60 },
      children: [new TextRun({ text: "Core strengths:", bold: true })],
    })
  );
  for (const cs of csResolved) children.push(labeledBullet(cs.label, cs.text));
}

// --- skills ---
if (skResolved.length) {
  children.push(heading("SKILLS"));
  for (const cat of skResolved) {
    children.push(
      new Paragraph({
        spacing: { after: 60 },
        children: [
          new TextRun({ text: `${cat.label}: `, bold: true }),
          new TextRun({ text: cat.items.join(", ") }),
        ],
      })
    );
  }
}

// --- experience ---
if (experienceResolved.length) {
  children.push(heading("EXPERIENCE"));
  for (const exp of experienceResolved) {
    children.push(
      new Paragraph({
        spacing: { before: 160, after: 20 },
        children: [
          new TextRun({ text: exp.title, bold: true, color: NAVY, size: 26 }),
          new TextRun({ text: `   ${exp.dates}`, italics: true, size: 20, color: GRAY }),
        ],
      })
    );
    if (exp.link) {
      children.push(
        new Paragraph({
          spacing: { after: 20 },
          children: [
            new ExternalHyperlink({
              link: exp.link,
              children: [new TextRun({ text: exp.link, style: "Hyperlink", size: 18 })],
            }),
          ],
        })
      );
    }
    if (exp.subtitle) {
      children.push(
        new Paragraph({
          spacing: { after: 60 },
          children: [new TextRun({ text: exp.subtitle, italics: true, size: 20 })],
        })
      );
    }
    for (const group of exp.bulletGroups) {
      if (group.label) {
        children.push(
          new Paragraph({
            spacing: { before: 100, after: 40 },
            children: [new TextRun({ text: group.label, bold: true, size: 21 })],
          })
        );
      }
      for (const b of group.bullets) {
        children.push(bulletParagraph([new TextRun({ text: b })]));
      }
    }
  }
}

// --- education ---
if (educationResolved.length) {
  children.push(heading("EDUCATION"));
  for (const edu of educationResolved) {
    children.push(
      new Paragraph({
        spacing: { after: 60 },
        children: [
          new TextRun({ text: edu.degree, bold: true }),
          new TextRun({ text: ` — ${edu.institution}  ${edu.dates}` }),
        ],
      })
    );
  }
}

// --- highlights ---
if (highlightsResolved.length) {
  children.push(heading("SELECTED HIGHLIGHTS"));
  for (const h of highlightsResolved) {
    children.push(bulletParagraph([new TextRun({ text: h.text.trim() })]));
  }
}

const doc = new Document({
  numbering: {
    config: [
      {
        reference: BULLET_REF,
        levels: [
          {
            level: 0,
            format: LevelFormat.BULLET,
            text: "•",
            alignment: AlignmentType.LEFT,
            style: { paragraph: { indent: { left: 360, hanging: 260 } } },
          },
        ],
      },
    ],
  },
  sections: [
    {
      properties: {
        page: {
          size: { width: 12240, height: 15840 }, // US Letter, DXA
          margin: { top: 720, bottom: 720, left: 720, right: 720 },
        },
      },
      children,
    },
  ],
});

const recipeName = path.basename(recipeArg, ".yaml");
const outDir = path.join(ROOT, "output");
fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, `${recipeName}.docx`);

Packer.toBuffer(doc).then((buf) => {
  fs.writeFileSync(outPath, buf);
  console.log(`Wrote ${path.relative(ROOT, outPath)}`);
});
