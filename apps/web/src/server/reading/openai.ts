/**
 * Reading a note with a person's own OpenAI key, through OpenAI's Responses API with a strict JSON
 * schema. Same guide, same shape, same check afterwards as every reader.
 */
import { readingGuide } from "@afterword/core";
import { type NoteInput, noteText, RawSchema, type Reader, ReaderRefused } from "./reader";

const API = "https://api.openai.com/v1";

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["summary", "suggestions"],
  properties: {
    summary: { type: "string" },
    suggestions: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["kind", "fields", "quote"],
        properties: {
          kind: { type: "string" },
          quote: { type: "string" },
          fields: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["name", "value"],
              properties: { name: { type: "string" }, value: { type: "string" } },
            },
          },
        },
      },
    },
  },
} as const;

export function openAiReader(apiKey: string, model: string): Reader {
  return {
    provider: "openai",
    model,
    async read(note: NoteInput) {
      const content = [
        ...note.pdfs.map((d) => ({
          type: "input_file",
          filename: d.name || "note.pdf",
          file_data: `data:application/pdf;base64,${d.bytes.toString("base64")}`,
        })),
        ...note.images.map((i) => ({
          type: "input_image",
          image_url: `data:${i.mime};base64,${i.bytes.toString("base64")}`,
        })),
        {
          type: "input_text",
          text: noteText(note.text || "(The note is the attached photo or document.)"),
        },
      ];
      const res = await fetch(`${API}/responses`, {
        method: "POST",
        headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
        body: JSON.stringify({
          model,
          instructions: readingGuide(),
          input: [{ role: "user", content }],
          text: { format: { type: "json_schema", name: "reading", strict: true, schema: SCHEMA } },
        }),
        signal: AbortSignal.timeout(180_000),
        redirect: "error",
      });
      if (!res.ok) throw new Error(`OpenAI answered ${res.status}.`);
      const body = (await res.json()) as {
        output?: { type: string; content?: { type: string; text?: string; refusal?: string }[] }[];
      };
      const parts = (body.output ?? []).flatMap((o) =>
        o.type === "message" ? (o.content ?? []) : [],
      );
      if (parts.some((c) => c.type === "refusal"))
        throw new ReaderRefused("The reader declined this note.");
      const text = parts.find((c) => c.type === "output_text")?.text;
      if (!text) throw new Error("OpenAI's answer had no text.");
      return RawSchema.parse(JSON.parse(text));
    },
  };
}

export async function checkOpenAiKey(apiKey: string, model: string): Promise<string | null> {
  try {
    const res = await fetch(`${API}/models/${encodeURIComponent(model)}`, {
      headers: { authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(20_000),
      redirect: "error",
    });
    if (res.status === 401) return "OpenAI didn't accept that key.";
    if (res.status === 404) return `OpenAI doesn't offer a model called "${model}" to this key.`;
    if (!res.ok) return `OpenAI answered with an error (${res.status}). Please try again.`;
    return null;
  } catch {
    return "We couldn't reach OpenAI. Please try again.";
  }
}
