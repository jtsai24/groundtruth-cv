#!/usr/bin/env node
// Converts an already-rendered output/<recipe-name>.docx into a PDF (via
// LibreOffice) and per-page PNGs (via poppler's pdftoppm), for visual review.
// Run scripts/render.js first to produce the .docx.

const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");

function fail(msg) {
  console.error(`ERROR: ${msg}`);
  process.exit(1);
}

const recipeArg = process.argv[2];
if (!recipeArg) fail("usage: node render-pdf.js <recipe-name> (matches output/<recipe-name>.docx)");

const recipeName = path.basename(recipeArg, ".yaml").replace(/\.docx$/, "");
const outDir = path.join(ROOT, "output");
const docxPath = path.join(outDir, `${recipeName}.docx`);
const pdfPath = path.join(outDir, `${recipeName}.pdf`);

if (!fs.existsSync(docxPath)) {
  fail(`${path.relative(ROOT, docxPath)} not found — run 'node scripts/render.js' first`);
}

for (const bin of ["soffice", "pdftoppm"]) {
  try {
    execFileSync("which", [bin]);
  } catch {
    fail(`'${bin}' not found on PATH — install via 'brew install --cask libreoffice' / 'brew install poppler'`);
  }
}

execFileSync("soffice", ["--headless", "--convert-to", "pdf", "--outdir", outDir, docxPath]);
console.log(`Wrote ${path.relative(ROOT, pdfPath)}`);

execFileSync("pdftoppm", ["-png", "-r", "150", pdfPath, path.join(outDir, `${recipeName}-page`)]);
console.log(`Wrote ${path.relative(ROOT, outDir)}/${recipeName}-page-*.png`);
