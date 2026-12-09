"use client";

import { browserSupportsWebAuthn, startRegistration } from "@simplewebauthn/browser";
import { useEffect, useState } from "react";

async function post(path: string, body: unknown) {
  const res = await fetch(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    credentials: "same-origin",
  });
  let data: Record<string, unknown> = {};
  try {
    data = await res.json();
  } catch {}
  return { ok: res.ok, status: res.status, data };
}

/**
 * "Sign in with your face or fingerprint next time": makes a passkey on this device. Says plainly
 * what happened, including when the device can't.
 */
export function AddPasskey({
  label = "Set it up on this device",
  again,
}: {
  label?: string;
  again: string;
}) {
  const [supported, setSupported] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  useEffect(() => setSupported(browserSupportsWebAuthn()), []);
  if (supported === false) {
    return (
      <p className="note">
        This browser can't use a face, fingerprint or screen lock to sign in. The emailed code works
        everywhere.
      </p>
    );
  }
  async function add() {
    if (busy) return;
    setBusy(true);
    setMessage(null);
    try {
      const asked = await post("/api/auth/passkey/new", {});
      if (!asked.ok) {
        if (asked.data.error === "not_fresh") {
          window.location.assign(`/signin?again=1&next=${encodeURIComponent(again)}`);
          return;
        }
        setMessage({
          ok: false,
          text: String(asked.data.message ?? "That didn't work. Try again."),
        });
        return;
      }
      const response = await startRegistration({ optionsJSON: asked.data.options as never });
      const r = await post("/api/auth/passkey/add", { response });
      if (!r.ok) {
        setMessage({
          ok: false,
          text: String(r.data.message ?? "That didn't work. Try again."),
        });
        return;
      }
      setMessage({
        ok: true,
        text: r.data.waitsUntil
          ? `Done. To keep your account safe, it starts working on ${new Date(String(r.data.waitsUntil)).toLocaleString(undefined, { month: "long", day: "numeric", hour: "numeric", minute: "2-digit" })}. We've emailed you about it.`
          : 'Done. Next time, choose "Use my face, fingerprint or screen lock" on the sign-in page.',
      });
      setTimeout(() => window.location.reload(), 2500);
    } catch (e) {
      const name = e instanceof Error ? e.name : "";
      if (name === "InvalidStateError")
        setMessage({ ok: true, text: "This device is already set up." });
      else if (name !== "NotAllowedError" && name !== "AbortError") {
        setMessage({
          ok: false,
          text: "This device couldn't set it up. The emailed code still works.",
        });
      }
    } finally {
      setBusy(false);
    }
  }
  return (
    <div>
      <button
        type="button"
        className="button button-secondary"
        onClick={add}
        aria-disabled={busy || supported === null}
      >
        {busy ? "Waiting for your device…" : label}
      </button>
      {message ? (
        <p
          role="status"
          className={`mt-4 font-sans text-[1.125rem] ${message.ok ? "" : "font-bold text-oxblood"}`}
        >
          {message.text}
        </p>
      ) : null}
    </div>
  );
}
