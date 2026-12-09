/**
 * Where encrypted file bytes live: a private Supabase Storage bucket ("plan-files") in production,
 * a folder locally. Only ciphertext is ever stored (crypto.ts encryptBytes); the bucket's objects
 * are named `<plan id>/<file id>`, which say nothing about what they hold.
 */
import { env } from "./env";

const BUCKET = "plan-files";

function supabase(): { url: string; key: string } | null {
  const e = env();
  if (e.SUPABASE_URL && e.SUPABASE_SECRET_KEY) {
    return { url: e.SUPABASE_URL, key: e.SUPABASE_SECRET_KEY };
  }
  return null;
}

function localDir(): string {
  const dir = env().STORAGE_DIR;
  if (!dir) throw new Error("No file storage is set up (SUPABASE_URL or STORAGE_DIR)");
  return dir;
}

const objectPath = (planId: string, fileId: string) => `${planId}/${fileId}`;

export async function putObject(planId: string, fileId: string, bytes: Buffer): Promise<void> {
  const s = supabase();
  if (!s) {
    const { mkdir, writeFile } = await import("node:fs/promises");
    await mkdir(`${localDir()}/${planId}`, { recursive: true });
    await writeFile(`${localDir()}/${objectPath(planId, fileId)}`, bytes);
    return;
  }
  const res = await fetch(`${s.url}/storage/v1/object/${BUCKET}/${objectPath(planId, fileId)}`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${s.key}`,
      apikey: s.key,
      "content-type": "application/octet-stream",
      "x-upsert": "false",
    },
    body: new Uint8Array(bytes),
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`storage put answered ${res.status}`);
}

export async function getObject(planId: string, fileId: string): Promise<Buffer> {
  const s = supabase();
  if (!s) {
    const { readFile } = await import("node:fs/promises");
    return readFile(`${localDir()}/${objectPath(planId, fileId)}`);
  }
  const res = await fetch(`${s.url}/storage/v1/object/${BUCKET}/${objectPath(planId, fileId)}`, {
    headers: { authorization: `Bearer ${s.key}`, apikey: s.key },
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`storage get answered ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

export async function deleteObjects(planId: string, fileIds: string[]): Promise<void> {
  if (!fileIds.length) return;
  const s = supabase();
  if (!s) {
    const { rm } = await import("node:fs/promises");
    for (const id of fileIds) await rm(`${localDir()}/${objectPath(planId, id)}`, { force: true });
    return;
  }
  const res = await fetch(`${s.url}/storage/v1/object/${BUCKET}`, {
    method: "DELETE",
    headers: {
      authorization: `Bearer ${s.key}`,
      apikey: s.key,
      "content-type": "application/json",
    },
    body: JSON.stringify({ prefixes: fileIds.map((id) => objectPath(planId, id)) }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`storage delete answered ${res.status}`);
}
