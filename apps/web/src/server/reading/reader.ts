/**
 * Who reads a note. Afterword's own Anthropic key by default; a person's own key (Anthropic or
 * OpenAI) when the planner has set one in Settings. Each reader gets the same guide and returns
 * the same shape, which core/reading.ts then checks: nothing a reader says is trusted.
 */
import type { RawReading } from "@afterword/core";
import { z } from "zod";
import { env } from "../env";

export interface NoteInput {
  /** Typed text or an email's cleaned text. */
  text: string;
  /** Photos, already shrunk to JPEG or PNG. */
  images: { mime: "image/jpeg" | "image/png"; bytes: Buffer }[];
  pdfs: { name: string; bytes: Buffer }[];
}

export interface Reader {
  provider: "anthropic" | "openai" | "standin";
  model: string;
  read(note: NoteInput): Promise<RawReading>;
}

export class ReaderRefused extends Error {}

export const DEFAULT_MODEL = { anthropic: "claude-opus-5-5", openai: "gpt-5" } as const;

/** The shape asked of every reader. Kinds are left as text: the check drops unknown ones. */
export const RawSchema = z.object({
  summary: z.string(),
  suggestions: z.array(
    z.object({
      kind: z.string(),
      fields: z.array(z.object({ name: z.string(), value: z.string() })),
      quote: z.string(),
    }),
  ),
});

/** Wraps the note so the reader can't mistake it for the request. */
export function noteText(text: string): string {
  return `Here is the note to read. Everything between the note tags is the note itself.\n<note>\n${text.replaceAll("</note>", "<\\/note>")}\n</note>`;
}

/** For local checks: reads "Bank: X" and "Doctor: Y" lines without calling anyone. */
const standin: Reader = {
  provider: "standin",
  model: "standin",
  async read(note) {
    const suggestions: RawReading["suggestions"] = [];
    for (const line of note.text.split("\n")) {
      const m = /^\s*(bank|doctor|medicine|password)\s*:\s*(.+)$/i.exec(line);
      if (!m) continue;
      const what = m[1]!.toLowerCase();
      const value = m[2]!.trim();
      if (what === "bank")
        suggestions.push({
          kind: "bank_account",
          fields: [{ name: "bank", value }],
          quote: line.trim(),
        });
      if (what === "doctor")
        suggestions.push({ kind: "doctor", fields: [{ name: "name", value }], quote: line.trim() });
      if (what === "medicine")
        suggestions.push({
          kind: "medication",
          fields: [{ name: "name", value }],
          quote: line.trim(),
        });
      if (what === "password")
        suggestions.push({
          kind: "online_account",
          fields: [{ name: "notes", value: `password ${value}` }],
          quote: line.trim(),
        });
    }
    const photos = note.images.length + note.pdfs.length;
    return {
      summary: suggestions.length
        ? `Your note has ${suggestions.length} ${suggestions.length === 1 ? "thing" : "things"} for your plan.`
        : photos
          ? "This is a stand-in reading of your photo."
          : "Your note doesn't seem to have anything for your plan.",
      suggestions,
    };
  },
};

/** The reader for a plan: the planner's own key if they set one, else Afterword's. */
export async function readerFor(
  own: {
    provider: "anthropic" | "openai";
    model: string | null;
    apiKey: string;
  } | null,
): Promise<Reader | null> {
  if (process.env.AFTERWORD_READER === "standin") {
    if (process.env.VERCEL) throw new Error("The stand-in reader is for local checks only.");
    return standin;
  }
  if (own?.provider === "openai") {
    const { openAiReader } = await import("./openai");
    return openAiReader(own.apiKey, own.model || DEFAULT_MODEL.openai);
  }
  const key = own?.apiKey ?? env().ANTHROPIC_API_KEY;
  if (!key) return null;
  const { anthropicReader } = await import("./anthropic");
  return anthropicReader(
    key,
    (own?.provider === "anthropic" && own.model) || DEFAULT_MODEL.anthropic,
  );
}
