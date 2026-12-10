"use server";

import { redirect } from "next/navigation";
import { fineByLink } from "@/server/plan/touch";

export async function sayFine(form: FormData): Promise<void> {
  const token = String(form.get("token") ?? "");
  const done = await fineByLink(token);
  redirect(`/fine/${token}?${done ? "done" : "gone"}=1`);
}
