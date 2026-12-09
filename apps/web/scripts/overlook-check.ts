/**
 * Proves Afterword's Overlook settings against Overlook itself: a signed empty push (a check-in,
 * which changes nothing) must be accepted, and a wrongly signed one refused. Uses .env's keys.
 *   pnpm exec tsx --env-file=../../.env scripts/overlook-check.ts
 */
import { signed } from "../src/server/overlook";

const key = process.env.OVERLOOK_KEY ?? "";
if (!signed("{}", key)) throw new Error("OVERLOOK_KEY isn't set as ov_<keyId>.<secret>");
const url = process.env.OVERLOOK_INGEST_URL || "https://overlook.technology/api/ingest";
async function push(withKey: string): Promise<number> {
  const res = await fetch(url, { method: "POST", headers: signed("{}", withKey)!, body: "{}" });
  return res.status;
}
const good = await push(key);
const bad = await push(`${key}x`);
console.log(`signed push: ${good}; wrongly signed: ${bad}`);
if (good !== 200 && good !== 202) throw new Error("Overlook refused a correctly signed push");
if (bad !== 401) throw new Error("Overlook took a wrongly signed push");
console.log("overlook check passed");
