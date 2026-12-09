/**
 * Reading a note with Claude (claude-api skill): structured output against RawSchema, the guide as
 * a cached system prompt, photos and PDFs before the text, and the server-side fallback for a
 * declined request. The model gets no tools: it can only answer.
 */

import { readingGuide } from "@afterword/core";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { type NoteInput, noteText, RawSchema, type Reader, ReaderRefused } from "./reader";

/** Models that take `fallbacks: "default"`. */
const FALLS_BACK = new Set([
  "claude-opus-5-5",
  "claude-opus-5",
  "claude-sonnet-5-5",
  "claude-fable-5-2",
  "claude-fable-5-1",
]);

export function anthropicReader(apiKey: string, model: string): Reader {
  const client = new Anthropic({ apiKey, timeout: 180_000, maxRetries: 2 });
  return {
    provider: "anthropic",
    model,
    async read(note: NoteInput) {
      const content: Anthropic.Beta.BetaContentBlockParam[] = [
        ...note.pdfs.map(
          (d): Anthropic.Beta.BetaContentBlockParam => ({
            type: "document",
            source: {
              type: "base64",
              media_type: "application/pdf",
              data: d.bytes.toString("base64"),
            },
          }),
        ),
        ...note.images.map(
          (i): Anthropic.Beta.BetaContentBlockParam => ({
            type: "image",
            source: { type: "base64", media_type: i.mime, data: i.bytes.toString("base64") },
          }),
        ),
        {
          type: "text",
          text: noteText(note.text || "(The note is the attached photo or document.)"),
        },
      ];
      const res = await client.beta.messages.parse({
        model,
        max_tokens: 16000,
        ...(FALLS_BACK.has(model)
          ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const }
          : {}),
        output_config: { effort: "medium", format: betaZodOutputFormat(RawSchema) },
        system: [{ type: "text", text: readingGuide(), cache_control: { type: "ephemeral" } }],
        messages: [{ role: "user", content }],
      });
      if (res.stop_reason === "refusal") throw new ReaderRefused("The reader declined this note.");
      if (!res.parsed_output)
        throw new Error(`The reader's answer didn't parse (${res.stop_reason}).`);
      return res.parsed_output;
    },
  };
}

/** Checks a key and model before they're saved: one small call, no note. */
export async function checkAnthropicKey(apiKey: string, model: string): Promise<string | null> {
  try {
    await new Anthropic({ apiKey, timeout: 20_000, maxRetries: 0 }).models.retrieve(model);
    return null;
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) return "Anthropic didn't accept that key.";
    if (e instanceof Anthropic.NotFoundError)
      return `Anthropic doesn't offer a model called "${model}" to this key.`;
    if (e instanceof Anthropic.PermissionDeniedError)
      return "That key isn't allowed to use this model.";
    if (e instanceof Anthropic.APIError)
      return `Anthropic answered with an error (${e.status}). Please try again.`;
    return "We couldn't reach Anthropic. Please try again.";
  }
}
