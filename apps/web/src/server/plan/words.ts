/** Plain words for roles, statuses and sharing, used by pages and mail alike. */
import type { MemberRow } from "./access";

export const ROLE_NAME: Record<MemberRow["role"], string> = {
  planner: "Planner",
  helper: "Helper",
  trusted: "Trusted contact",
};

/**
 * What each role does, said the same way on every page. `owner` is the planner's first name for
 * anyone else reading; left out, it speaks to the planner ("you").
 */
export function roleMeans(role: MemberRow["role"], owner?: string): string {
  const you = !owner;
  switch (role) {
    case "planner":
      return you ? "Your plan. You decide everything." : "Whose plan it is. Decides everything.";
    case "helper":
      return you
        ? "Sees what you share with helpers, and adds to it, to help put your plan together. Money and property shows after their first week."
        : `Sees what ${owner} shares with helpers, and adds to it, to help put the plan together. Money and property shows after their first week.`;
    case "trusted":
      return you
        ? "Sees nothing now unless you share it with everyone. If you die or can no longer manage, they confirm it, and then receive what you chose for them."
        : `Sees nothing now unless ${owner} shares it with everyone. If ${owner} dies or can no longer manage, they confirm it, and then receive what ${owner} chose for them.`;
  }
}

/** What a role means, said to the person invited to it, in the email and on the page it opens. */
export function roleForInvitee(role: "helper" | "trusted", owner: string): string {
  return role === "helper"
    ? `As a helper you can see and add to what ${owner} shares with helpers, so you can help put the plan together. ${owner} decides what you see and who receives what. Every new helper waits a week to see Money and property.`
    : `As a trusted contact you won't see the plan now unless ${owner} shares something with everyone. If ${owner} dies or can no longer manage, you'll be one of the people who confirm it, and then you'll receive what ${owner} chose for you.`;
}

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
