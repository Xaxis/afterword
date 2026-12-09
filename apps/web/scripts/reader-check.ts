/**
 * One real reading with Claude, through the same code production uses, on a generated photo of
 * a handwritten-style note and a typed line: proves the request shape (structured output, cached
 * guide, fallback) and the check after it. Costs one request. Usage:
 *   pnpm exec tsx --env-file=../../.env scripts/reader-check.ts
 */
import { checkReading, leaveOutSecrets } from "@afterword/core";
import sharp from "sharp";
import { anthropicReader } from "../src/server/reading/anthropic";
import { DEFAULT_MODEL } from "../src/server/reading/reader";

const key = process.env.ANTHROPIC_API_KEY;
if (!key) throw new Error("ANTHROPIC_API_KEY isn't set");
const lines = [
  "Things for the kids -",
  "Checking at Arvest Bank, acct ends 4417",
  "Dr. Patel (heart) 918-555-0142",
  "Will is in the fireproof box, hall closet",
  "Gmail password: Bluebird77",
  "No funeral fuss. Cremation, ashes at the lake.",
];
const svg = `<svg width="1400" height="1000" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#fbf6e9"/>${lines
  .map(
    (l, i) =>
      `<text x="70" y="${150 + i * 130}" font-size="58" font-family="URW Chancery L, Z003, cursive" fill="#1d2b55" transform="rotate(${i % 2 ? -0.6 : 0.5} 70 ${150 + i * 130})">${l}</text>`,
  )
  .join("")}</svg>`;
const photo = await sharp(Buffer.from(svg)).jpeg({ quality: 85 }).toBuffer();
const typed = leaveOutSecrets("Also: Sarah has the spare key to the house.");
const started = Date.now();
const raw = await anthropicReader(key, DEFAULT_MODEL.anthropic).read({
  text: typed.text,
  images: [{ mime: "image/jpeg", bytes: photo }],
  pdfs: [],
});
const r = checkReading(raw);
console.log(`read in ${((Date.now() - started) / 1000).toFixed(1)}s`);
console.log(`summary: ${r.summary}`);
console.log(`secrets left out by the check: ${r.secrets}`);
for (const s of r.suggestions) console.log(`- ${s.kind}: ${JSON.stringify(s.values)}`);
if (JSON.stringify(r).includes("Bluebird77")) throw new Error("the password survived");
if (!r.suggestions.some((s) => s.kind === "bank_account" && s.values.last4 === "4417"))
  throw new Error("missed the bank account");
console.log("reader check passed");
