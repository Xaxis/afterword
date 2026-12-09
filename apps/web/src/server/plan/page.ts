/**
 * Opening a plan for a page or a server action: the viewer (or a redirect to sign in), then the
 * plan through openPlan(), the one door. A plan this person can't open is simply not found.
 */
import { notFound } from "next/navigation";
import { requireViewer, type Viewer } from "../auth/viewer";
import { AppError } from "../http";
import { type OpenPlan, openPlan } from "./access";

export async function pagePlan(
  planId: string,
  path?: string,
): Promise<{ viewer: Viewer; p: OpenPlan }> {
  const viewer = await requireViewer(path ?? `/plan/${planId}`);
  try {
    const p = await openPlan(viewer.actor, viewer.user.id, planId);
    return { viewer, p };
  } catch (e) {
    if (e instanceof AppError && e.status === 404) notFound();
    throw e;
  }
}

/**
 * Something a page looks up in an opened plan (an entry, a note): if this person may not see it,
 * or it's gone, the page is simply not found, never an error page.
 */
export async function orNotFound<T>(lookup: Promise<T>): Promise<T> {
  try {
    return await lookup;
  } catch (e) {
    if (e instanceof AppError && e.status === 404) notFound();
    throw e;
  }
}

/** The message to show a person for an error an action caught; anything unexpected is logged. */
export function messageFor(e: unknown): string {
  if (e instanceof AppError) return e.message;
  console.error("action failed", e instanceof Error ? e.name : "error");
  return "Something went wrong on our side and nothing was saved. Please try again in a moment.";
}

/** Next's redirect() and notFound() work by throwing; actions must let those through. */
export function isNextSignal(e: unknown): boolean {
  const d = (e as { digest?: unknown })?.digest;
  return (
    typeof d === "string" &&
    (d.startsWith("NEXT_REDIRECT") || d.startsWith("NEXT_HTTP_ERROR_FALLBACK"))
  );
}
