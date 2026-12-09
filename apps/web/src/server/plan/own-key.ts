/**
 * A person's own AI key (Settings, "Read notes with your own key"). Sealed with the master key and
 * bound to the person, checked with one small call before it's saved, never shown again (only its
 * last four characters), never logged. Notes in the plans they plan are read with it.
 */
import { z } from "zod";
import { openSecret, sealSecret } from "../crypto";
import { pg } from "../db";
import { type Actor, logEvent } from "../events";
import { AppError } from "../http";
import { DEFAULT_MODEL } from "../reading/reader";

const keyAad = (userId: string) => `user:${userId}:ai_key`;

export interface OwnKey {
  provider: "anthropic" | "openai";
  model: string | null;
  apiKey: string;
}

export const OwnKeyInput = z.object({
  provider: z.enum(["anthropic", "openai"]),
  apiKey: z.string().trim().min(20, "That doesn't look like a whole key.").max(400),
  model: z
    .string()
    .trim()
    .max(100)
    .regex(/^[A-Za-z0-9._:/-]*$/, "A model's name has only letters, numbers, dots and dashes.")
    .optional(),
});

export async function ownKeyFor(userId: string): Promise<OwnKey | null> {
  const [u] = await pg()<
    {
      ai_provider: OwnKey["provider"] | null;
      ai_model: string | null;
      ai_key_sealed: string | null;
    }[]
  >`
    select ai_provider, ai_model, ai_key_sealed from afterword.users where id = ${userId}`;
  if (!u?.ai_provider || !u.ai_key_sealed) return null;
  return {
    provider: u.ai_provider,
    model: u.ai_model,
    apiKey: openSecret(u.ai_key_sealed, keyAad(userId)),
  };
}

/** What Settings shows: never the key itself. */
export async function ownKeyShown(
  userId: string,
): Promise<{ provider: OwnKey["provider"]; model: string; hint: string } | null> {
  const [u] = await pg()<
    {
      ai_provider: OwnKey["provider"] | null;
      ai_model: string | null;
      ai_key_hint: string | null;
    }[]
  >`
    select ai_provider, ai_model, ai_key_hint from afterword.users where id = ${userId}`;
  if (!u?.ai_provider) return null;
  return {
    provider: u.ai_provider,
    model: u.ai_model || DEFAULT_MODEL[u.ai_provider],
    hint: u.ai_key_hint ?? "",
  };
}

export async function setOwnKey(actor: Actor, userId: string, raw: unknown): Promise<void> {
  const parsed = OwnKeyInput.safeParse(raw);
  if (!parsed.success)
    throw new AppError(400, "bad_key", parsed.error.issues[0]?.message ?? "Please check the key.");
  const { provider, apiKey } = parsed.data;
  const model = parsed.data.model || DEFAULT_MODEL[provider];
  const problem =
    provider === "anthropic"
      ? await (await import("../reading/anthropic")).checkAnthropicKey(apiKey, model)
      : await (await import("../reading/openai")).checkOpenAiKey(apiKey, model);
  if (problem) throw new AppError(400, "key_refused", problem);
  await pg()`
    update afterword.users set ai_provider = ${provider}, ai_model = ${parsed.data.model || null},
      ai_key_sealed = ${sealSecret(apiKey, keyAad(userId))}, ai_key_hint = ${apiKey.slice(-4)}
    where id = ${userId}`;
  await logEvent(actor, { action: "own_key.set", detail: { provider } });
}

export async function removeOwnKey(actor: Actor, userId: string): Promise<void> {
  await pg()`
    update afterword.users set ai_provider = null, ai_model = null, ai_key_sealed = null, ai_key_hint = null
    where id = ${userId}`;
  await logEvent(actor, { action: "own_key.removed" });
}
