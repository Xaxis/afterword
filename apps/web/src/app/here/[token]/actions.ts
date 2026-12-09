"use server";

import { redirect } from "next/navigation";
import { stopByLink } from "@/server/plan/release";

export async function stopIt(form: FormData): Promise<void> {
  const token = String(form.get("token") ?? "");
  const done = await stopByLink(token);
  redirect(`/here/${token}?${done ? "done" : "gone"}=1`);
}
