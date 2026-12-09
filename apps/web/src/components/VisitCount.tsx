import { headers } from "next/headers";

/**
 * Counts visits to the public pages with Overlook's own analytics (overlook.technology): no cookies,
 * nothing stored on the device, no one followed across sites or days. Only the public layout uses
 * it, so no page of a plan, an invitation or an "I'm here" link is ever counted; the exclusions
 * hold that even if it's ever moved. A plain tag in the HTML (not next/script, which only puts it in
 * React's data), so Overlook's hourly look at the home page finds the key.
 */
export async function VisitCount() {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <script
      defer
      src="https://overlook.technology/s.js"
      data-site="ws_3h6bjf3tis"
      data-exclude="/plan/**,/plans,/invite/**,/here/**,/settings,/oauth/**,/signin"
      nonce={nonce}
    />
  );
}
