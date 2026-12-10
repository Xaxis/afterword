"use client";

import { useRef, useState } from "react";
import { Email } from "@/components/Email";
import { Problem } from "@/components/Problem";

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
  return { ok: res.ok, data };
}

/** Two steps: the sheet's code and a new address, then the six numbers sent to that address. */
export function RecoverForm() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  async function start(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    try {
      const r = await post("/api/auth/recover/start", {
        code: f.get("recovery"),
        email: f.get("email"),
      });
      if (r.ok) {
        setSentTo(String(r.data.email ?? "your new address"));
        requestAnimationFrame(() => heading.current?.focus());
      } else setError(String(r.data.message ?? "That didn't work. Check it and try again."));
    } catch {
      setError("We couldn't reach Afterword. Check your internet connection.");
    } finally {
      setBusy(false);
    }
  }

  async function finish(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    try {
      const r = await post("/api/auth/recover/finish", { code: f.get("code") });
      if (r.ok) {
        window.location.assign("/plans?recovered=1");
        return;
      }
      setError(String(r.data.message ?? "That code didn't work. Try again."));
    } catch {
      setError("We couldn't reach Afterword. Check your internet connection.");
    } finally {
      setBusy(false);
    }
  }

  if (sentTo) {
    return (
      <form onSubmit={finish} noValidate>
        <h1 ref={heading} tabIndex={-1} className="text-h1 mb-4 outline-none">
          Check your new email
        </h1>
        <p className="text-lead mb-8 font-serif">
          We sent six numbers to{" "}
          <strong>
            <Email address={sentTo} />
          </strong>
          . Typing them in shows the address is yours. They work for 30 minutes.
        </p>
        {error ? <Problem items={[{ field: "code", message: error }]} /> : null}
        <div className="mb-8">
          <label htmlFor="f-code" className="label">
            The code from the email
          </label>
          <input
            id="f-code"
            name="code"
            className="input code max-w-[12rem] text-[1.5rem] tracking-[0.2em]"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={9}
            aria-invalid={error ? true : undefined}
          />
        </div>
        <button type="submit" className="button" aria-disabled={busy}>
          {busy ? "Checking…" : "Move my account and sign in"}
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={start} noValidate>
      <h1 className="text-h1 mb-4">Lost your email?</h1>
      <p className="text-lead mb-8 font-serif">
        If you can't get into the email address you used for Afterword, your printed recovery sheet
        moves your account to a new one. Your plan stays just as it is.
      </p>
      {error ? <Problem items={[{ message: error }]} /> : null}
      <div className="mb-6">
        <label htmlFor="f-recovery" className="label">
          The code on your recovery sheet
        </label>
        <span id="f-recovery-hint" className="hint">
          20 letters and numbers. Spaces don't matter.
        </span>
        <input
          id="f-recovery"
          name="recovery"
          className="input code text-[1.25rem] tracking-[0.12em] uppercase"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          aria-describedby="f-recovery-hint"
        />
      </div>
      <div className="mb-8">
        <label htmlFor="f-email" className="label">
          Your new email address
        </label>
        <input
          id="f-email"
          name="email"
          type="email"
          className="input"
          autoComplete="email"
          inputMode="email"
        />
      </div>
      <button type="submit" className="button" aria-disabled={busy}>
        {busy ? "Checking…" : "Continue"}
      </button>
      <p className="note mt-8">
        No recovery sheet? Ask someone in your circle to get in touch with us, or sign in with a
        passkey if this device has one.
      </p>
    </form>
  );
}
