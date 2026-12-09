/**
 * The kinds of field an entry can have, and how a value of each is checked. Forgiving on the way
 * in (a phone number in any shape, a date as "March 3 1948"), strict about what is kept: a value
 * either parses or is kept as the text the person typed, never silently dropped.
 */
import { z } from "zod";

export const FIELD_TYPES = [
  "text",
  "long",
  "date",
  "phone",
  "email",
  "money",
  "choice",
  "yesno",
  "number",
  "url",
  "last4",
] as const;
export type FieldType = (typeof FIELD_TYPES)[number];

export interface Field {
  key: string;
  label: string;
  type: FieldType;
  /** One plain sentence under the label. */
  hint?: string;
  options?: readonly string[];
  /** Shown only when "More details" is open. */
  more?: boolean;
}

export type Values = Record<string, string>;

const MAX = { text: 300, long: 8000 } as const;

/** Keeps digits from what was typed; "the last four" of anything. */
export function lastFour(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  return digits.length >= 4 ? digits.slice(-4) : null;
}

/** A value as it will be kept, or an error a person can act on. */
export function cleanValue(
  f: Field,
  raw: string,
): { ok: true; value: string } | { ok: false; error: string } {
  const v = raw.replace(/\r\n/g, "\n").trim();
  if (!v) return { ok: true, value: "" };
  switch (f.type) {
    case "text":
    case "url":
    case "phone":
    case "date":
    case "money":
    case "number":
      if (v.length > MAX.text)
        return { ok: false, error: `Please keep this under ${MAX.text} letters.` };
      return { ok: true, value: v.replace(/\s+/g, " ") };
    case "long":
      if (v.length > MAX.long)
        return { ok: false, error: "That's longer than this box holds. Please split it in two." };
      return { ok: true, value: v };
    case "email":
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))
        return { ok: false, error: "That doesn't look like an email address." };
      return { ok: true, value: v.toLowerCase() };
    case "choice":
      if (f.options && !f.options.includes(v)) return { ok: true, value: v.slice(0, MAX.text) };
      return { ok: true, value: v };
    case "yesno":
      return {
        ok: true,
        value: /^(y|yes|true|1)$/i.test(v) ? "yes" : /^(n|no|false|0)$/i.test(v) ? "no" : v,
      };
    case "last4": {
      const four = lastFour(v);
      if (!four) return { ok: false, error: "Please type at least the last four numbers." };
      return { ok: true, value: four };
    }
  }
}

/** Every field of an entry, checked; unknown keys are dropped. */
export function cleanValues(
  fields: readonly Field[],
  raw: Record<string, unknown>,
): { values: Values; errors: Record<string, string> } {
  const values: Values = {};
  const errors: Record<string, string> = {};
  for (const f of fields) {
    const given = raw[f.key];
    if (given === undefined || given === null) continue;
    const r = cleanValue(f, String(given));
    if (r.ok) {
      if (r.value) values[f.key] = r.value;
    } else errors[f.key] = r.error;
  }
  return { values, errors };
}

export const ValuesInput = z.record(
  z.string().max(60),
  z.union([z.string(), z.number(), z.boolean()]),
);
