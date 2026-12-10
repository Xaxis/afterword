/** Plain words for roles, statuses and sharing, used by pages and mail alike. */
import type { MemberRow } from "./access";

export const ROLE_NAME: Record<MemberRow["role"], string> = {
  planner: "Planner",
  helper: "Helper",
  trusted: "Trusted contact",
};

export const ROLE_MEANS: Record<MemberRow["role"], string> = {
  planner: "Whose plan it is. Decides everything.",
  helper:
    "Sees what the planner shares with helpers, and adds to it, to help put the plan together. Money and property shows after their first week.",
  trusted:
    "Sees nothing now unless it's shared with everyone. Receives what's meant for them after the planner dies, and can let Afterword know.",
};

export function possessive(name: string): string {
  return name.endsWith("s") ? `${name}'` : `${name}'s`;
}

export function dateWords(d: Date | string): string {
  return new Date(d).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}
