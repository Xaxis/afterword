/**
 * Spotting secrets that should never be written into a plan: a password, a full Social Security
 * number, a card number, a recovery phrase for cryptocurrency. Afterword doesn't refuse them (a
 * person may be quoting something harmless) but warns in plain words before saving, and the
 * connector refuses to save them without the person confirming on the site
 * (docs/product/security-model.md, "Never stored").
 */

export type Secret = "ssn" | "card" | "seed" | "password" | "pin" | "answer" | "backup";

export interface Finding {
  kind: Secret;
  /** What to tell the person. */
  message: string;
}

const MESSAGES: Record<Secret, string> = {
  ssn: "This looks like a full Social Security number. Please keep only the last four digits. Your family can find the rest on your card or tax papers.",
  card: "This looks like a full card number. Please keep only the last four digits.",
  seed: "This looks like a cryptocurrency recovery phrase. Anyone who sees it can take the money. Please write where the phrase is kept instead.",
  password:
    "This looks like a password. Afterword isn't the place for passwords. Please say where they are kept instead.",
  pin: "This looks like a PIN or a code. Please say where it is kept instead.",
  answer:
    "This looks like the answer to a security question. Anyone who knows it can get into your accounts. Please leave it out.",
  backup:
    "These look like backup codes for signing in. Please keep them on paper somewhere safe, and say here where they are.",
};

/** Luhn check, for card numbers. */
function luhn(digits: string): boolean {
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = digits.charCodeAt(i) - 48;
    if (double) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    double = !double;
  }
  return sum % 10 === 0;
}

/**
 * A recovery phrase is 12, 15, 18, 21 or 24 short lowercase words in a row. Without the full
 * BIP-39 list at hand, look for a run of at least 12 such words with no punctuation between them,
 * which ordinary sentences almost never are.
 */
function looksLikeSeed(text: string): boolean {
  for (const line of text.split(/[\n.,;:!?()]+/)) {
    const words = line.trim().split(/\s+/).filter(Boolean);
    if (words.length < 12) continue;
    let run = 0;
    for (const w of words) {
      run = /^[a-z]{3,8}$/.test(w) ? run + 1 : 0;
      if (run >= 12) return true;
    }
    const numbered = line.match(/\b\d{1,2}[.)]\s*[a-z]{3,8}\b/g);
    if (numbered && numbered.length >= 12) return true;
  }
  const numberedAll = text.match(/(^|\n)\s*\d{1,2}[.)]\s*[a-z]{3,8}\s*(?=\n|$)/g);
  return !!numberedAll && numberedAll.length >= 12;
}

export function findSecrets(text: string): Finding[] {
  const found = new Set<Secret>();
  if (/\b(?!000|666|9\d\d)\d{3}[- ]?(?!00)\d{2}[- ]?(?!0000)\d{4}\b/.test(text)) {
    // Nine digits in SSN shape, written with separators or labeled as one.
    const shaped =
      /\b\d{3}-\d{2}-\d{4}\b/.test(text) ||
      /\b(ssn|social security)\b[^\n]{0,30}\d{9}\b/i.test(text);
    if (shaped) found.add("ssn");
  }
  for (const m of text.matchAll(/\b(?:\d[ -]?){13,19}\b/g)) {
    const digits = m[0].replace(/\D/g, "");
    if (digits.length >= 13 && digits.length <= 19 && luhn(digits)) {
      found.add("card");
      break;
    }
  }
  if (looksLikeSeed(text)) found.add("seed");
  // "password: tulips", "pw = x9!k", "password Tulip1948", "my password is tulips": but not
  // "my password is kept in the safe" or "Password manager: 1Password".
  const word = String.raw`\b(?:password|passcode|passwd|pwd|pw)`;
  if (
    new RegExp(`${word}\\s*[:=]\\s*\\S{4,}`, "i").test(text) ||
    new RegExp(`${word}\\s+is\\s+(?:\\S*[\\d!@#$%^&*]\\S*|\\S{4,}[.!]?\\s*$)`, "im").test(text) ||
    new RegExp(`${word}\\s+(?=\\S*\\d)(?=\\S*[A-Za-z])\\S{6,}`, "i").test(text)
  ) {
    found.add("password");
  }
  if (/\b(pin|alarm code|door code|combination)\s*(is|:|=)\s*\d{4,}/i.test(text)) found.add("pin");
  if (/\bsecurity (question|answer)s?\b[^\n]{0,40}(is|:|=)\s*\S{2,}/i.test(text))
    found.add("answer");
  if (/\b(backup|recovery) codes?\b[^\n]{0,20}[:=]?\s*(\d{4,}[ -]?){2,}/i.test(text))
    found.add("backup");
  return [...found].map((kind) => ({ kind, message: MESSAGES[kind] }));
}

/** Every value of an entry, checked together. */
export function findSecretsIn(values: Record<string, string>): Finding[] {
  return findSecrets(Object.values(values).join("\n"));
}

/**
 * What is never kept, whatever the person says: a full Social Security or card number (only the
 * last four), and a recovery phrase (only where it's kept). The rest (passwords, PINs, answers,
 * backup codes) can be mistaken, so a person may save past the warning
 * (docs/research/03-trust-release-security.md, section 3.3).
 */
export const NEVER_KEPT: readonly Secret[] = ["ssn", "card", "seed"];

export function neverKept(findings: readonly Finding[]): Finding[] {
  return findings.filter((f) => NEVER_KEPT.includes(f.kind));
}

/** What a line left out of a note says in its place. */
export const LEFT_OUT = "(A line that looked like a password, PIN or full number was left out.)";

/**
 * A note's text with every line that looks like a secret left out, before it's kept or read. When a
 * secret spans lines (a numbered recovery phrase), the whole text is left out.
 */
export function leaveOutSecrets(text: string): { text: string; left: number } {
  let left = 0;
  const lines = text.split("\n").map((line) => {
    if (!findSecrets(line).length) return line;
    left++;
    return LEFT_OUT;
  });
  const kept = lines.join("\n");
  if (findSecrets(kept).length) return { text: LEFT_OUT, left: left + 1 };
  return { text: kept, left };
}
