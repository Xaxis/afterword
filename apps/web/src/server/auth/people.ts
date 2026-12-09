/** Parsing and handling of the identifying bits of a request: email, code, client IP. */

export type Email = string & { readonly __email: unique symbol };

const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,255}\.[a-z]{2,63}$/i;

/** A trimmed, lowercased email address, or undefined if it isn't one. */
export function parseEmail(input: unknown): Email | undefined {
  if (typeof input !== "string") return undefined;
  const e = input.trim().toLowerCase();
  return e.length <= 320 && EMAIL.test(e) ? (e as Email) : undefined;
}

export function parseCode(input: unknown): string | undefined {
  if (typeof input !== "string") return undefined;
  const c = input.replace(/\s+/g, "");
  return /^\d{6}$/.test(c) ? c : undefined;
}

/** "william.neeley@gmail.com" → "w•••y@gmail.com": enough to recognise, not enough to harvest. */
export function maskEmail(email: string): string {
  const [user = "", domain = ""] = email.split("@");
  const shown = user.length <= 2 ? `${user[0] ?? ""}•••` : `${user[0]}•••${user[user.length - 1]}`;
  return `${shown}@${domain}`;
}

/**
 * The client's IP. On Vercel `x-real-ip` is set by the edge and can't be forged by the client;
 * `x-forwarded-for` can, so it is only a local-dev fallback.
 */
export function clientIp(headers: Headers): string {
  return (
    headers.get("x-real-ip")?.trim() ||
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "local"
  );
}

/** IPv4 /24 or IPv6 /48: what gets stored and rate limited, never the full address. */
export function ipPrefix(ip: string): string {
  if (ip.includes(".")) return `${ip.split(".").slice(0, 3).join(".")}.0/24`;
  if (ip.includes(":")) return `${ip.split(":").slice(0, 3).join(":")}::/48`;
  return ip;
}

const NAMED =
  /^(?:Unknown browser|(?:Edge|Firefox|Chrome|Safari|Browser)(?: on (?:iOS|Android|macOS|Windows|Linux))?)$/;

/** "Chrome on macOS" from a user agent. A name already given comes back as it is: sessions store
 *  the name since passkeys (2026-11-20), older ones the raw header, and Settings names both. */
export function browserName(ua: string | null): string {
  if (!ua) return "Unknown browser";
  if (NAMED.test(ua)) return ua;
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /Firefox\//.test(ua)
      ? "Firefox"
      : /Chrome\//.test(ua)
        ? "Chrome"
        : /Safari\//.test(ua)
          ? "Safari"
          : "Browser";
  const os = /iPhone|iPad/.test(ua)
    ? "iOS"
    : /Android/.test(ua)
      ? "Android"
      : /Mac OS X/.test(ua)
        ? "macOS"
        : /Windows/.test(ua)
          ? "Windows"
          : /Linux/.test(ua)
            ? "Linux"
            : "";
  return os ? `${browser} on ${os}` : browser;
}
