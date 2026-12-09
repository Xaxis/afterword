"use server";

import { redirect } from "next/navigation";
import { requireViewer } from "@/server/auth/viewer";
import { acceptInvitation } from "@/server/plan/circle";
import { isNextSignal, messageFor } from "@/server/plan/page";

export async function accept(form: FormData): Promise<void> {
  const token = String(form.get("token") ?? "");
  const v = await requireViewer(`/invite/${token}`);
  let planId: string;
  try {
    planId = await acceptInvitation(token, v.user);
  } catch (e) {
    if (isNextSignal(e)) throw e;
    redirect(`/invite/${token}?problem=${encodeURIComponent(messageFor(e))}`);
  }
  redirect(`/plan/${planId}?joined=1`);
}
