"use client";

import {
  browserSupportsWebAuthn,
  browserSupportsWebAuthnAutofill,
  startAuthentication,
  WebAuthnAbortService,
} from "@simplewebauthn/browser";
import { useEffect, useRef, useState } from "react";
import { Email } from "@/components/Email";
import { Problem } from "@/components/Problem";

type Step = { kind: "email" } | { kind: "code"; email: string };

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
 * Sign in with a six-digit code sent by email, or with a passkey (the device's own face,
 * fingerprint or screen lock). No passwords anywhere.
 */
export function SignInForm({
  next,
  again,
  start,
  email: known,
}: {
  next: string;
  again: boolean;
  /** Arriving from "Start your plan" or an invitation: likely nothing yet to sign back into. */
  start?: "plan" | "someone" | "invited";
  email: string;
}) {
  const [step, setStep] = useState<Step>({ kind: "email" });
  const [email, setEmail] = useState(known);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState<null | "passkey" | "send" | "verify">(null);
  const [error, setError] = useState<string | null>(null);
  const [passkeys, setPasskeys] = useState(false);
  const [resentAt, setResentAt] = useState<number | null>(null);
  const codeRef = useRef<HTMLInputElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  async function finish(response: unknown): Promise<boolean> {
    const r = await post("/api/auth/passkey/verify", { response });
    if (r.ok) {
      window.location.assign(next);
      return true;
    }
    setError(String(r.data.message ?? "That didn't work. Try again, or use a code instead."));
    return false;
  }

  // Passkeys offered in the email box's autofill where the browser can, without a click.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs once.
  useEffect(() => {
    if (!browserSupportsWebAuthn()) return;
    setPasskeys(true);
    let live = true;
    void (async () => {
      if (!(await browserSupportsWebAuthnAutofill().catch(() => false))) return;
      try {
        const asked = await post("/api/auth/passkey/options", {});
        if (!asked.ok || !live) return;
        const response = await startAuthentication({
          optionsJSON: asked.data.options as never,
          useBrowserAutofill: true,
        });
        setBusy("passkey");
        await finish(response);
      } catch {
        // The button took over, or the page is going away.
      } finally {
        if (live) setBusy(null);
      }
    })();
    return () => {
      live = false;
      WebAuthnAbortService.cancelCeremony();
    };
  }, []);

  useEffect(() => {
    if (step.kind === "code") codeRef.current?.focus();
    else headingRef.current?.focus();
  }, [step]);

  async function withPasskey() {
    setBusy("passkey");
    setError(null);
    try {
      const asked = await post("/api/auth/passkey/options", {});
      if (!asked.ok) {
        setError(String(asked.data.message ?? "Try again."));
        return;
      }
      const response = await startAuthentication({ optionsJSON: asked.data.options as never });
      await finish(response);
    } catch (e) {
      const name = e instanceof Error ? e.name : "";
      if (name !== "NotAllowedError" && name !== "AbortError") {
        setError("That didn't work on this device. Use a code sent by email instead.");
      }
    } finally {
      setBusy(null);
    }
  }

  async function send(e?: React.FormEvent) {
    e?.preventDefault();
    if (busy) return;
    setError(null);
    const address = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
      setError("Type your email address, like name@example.com.");
      return;
    }
    setBusy("send");
    try {
      const r = await post("/api/auth/code", { email: address });
      if (!r.ok) {
        setError(String(r.data.message ?? "We couldn't send a code just now. Try again."));
        return;
      }
      if (step.kind === "code") setResentAt(Date.now());
      setStep({ kind: "code", email: address });
      setCode("");
    } catch {
      setError("We couldn't reach Afterword. Check your internet connection.");
    } finally {
      setBusy(null);
    }
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    if (busy || step.kind !== "code") return;
    const digits = code.replace(/\D/g, "");
    if (digits.length !== 6) {
      setError("The code is six numbers. Check the email and type all six.");
      return;
    }
    setBusy("verify");
    setError(null);
    try {
      const r = await post("/api/auth/verify", { email: step.email, code: digits });
      if (r.ok) {
        window.location.assign(next);
        return;
      }
      setError(String(r.data.message ?? "That code didn't work. Try again."));
    } catch {
      setError("We couldn't reach Afterword. Check your internet connection.");
    } finally {
      setBusy(null);
    }
  }

  if (step.kind === "code") {
    return (
      <form onSubmit={verify} noValidate>
        <h1 ref={headingRef} tabIndex={-1} className="text-h1 mb-4 outline-none">
          Check your email
        </h1>
        <p className="text-lead mb-8 font-serif">
          We sent a six-digit code to{" "}
          <strong>
            <Email address={step.email} />
          </strong>
          . It works for 30 minutes, and can take a few minutes to arrive.
        </p>
        {error ? <Problem items={[{ field: "code", message: error }]} /> : null}
        {resentAt ? (
          <p role="status" className="inset mb-6 font-sans">
            A new code is on its way. Use the newest one.
          </p>
        ) : null}
        <div className="mb-8">
          <label htmlFor="f-code" className="label">
            The code from the email
          </label>
          <input
            ref={codeRef}
            id="f-code"
            name="code"
            className="input code max-w-[12rem] text-[1.5rem] tracking-[0.2em]"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={9}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            aria-invalid={error ? true : undefined}
          />
        </div>
        <button type="submit" className="button" aria-disabled={!!busy}>
          {busy === "verify" ? "Checking…" : "Sign in"}
        </button>
        <div className="mt-10 space-y-2 font-sans text-[1.125rem]">
          <p>
            No email? Look in your spam or junk folder, or{" "}
            <button
              type="button"
              className="link-button"
              onClick={() => send()}
              aria-disabled={!!busy}
            >
              {busy === "send" ? "sending…" : "send a new code"}
            </button>
          </p>
          <p>
            <button
              type="button"
              className="link-button"
              onClick={() => {
                setStep({ kind: "email" });
                setError(null);
              }}
            >
              Use a different email address
            </button>
          </p>
        </div>
      </form>
    );
  }

  return (
    <div>
      <h1 ref={headingRef} tabIndex={-1} className="text-h1 mb-4 outline-none">
        {again
          ? "Confirm it's you"
          : start === "plan"
            ? "Start your plan"
            : start === "someone"
              ? "Start a plan for someone"
              : start === "invited"
                ? "Accept the invitation"
                : "Sign in to Afterword"}
      </h1>
      <p className="text-lead mb-8 font-serif">
        {again
          ? "Some changes need a fresh sign-in, to keep your plan safe."
          : start
            ? "First, your email address. We'll send a code to it, and that's how you'll sign in. There's no password to remember."
            : "New here? Type your email and we'll make your account. There's no password to remember."}
      </p>
      {error ? <Problem items={[{ field: "email", message: error }]} /> : null}
      <form onSubmit={send} noValidate>
        <div className="mb-8">
          <label htmlFor="f-email" className="label">
            Your email address
          </label>
          <input
            id="f-email"
            name="email"
            type="email"
            className="input"
            autoComplete="username webauthn"
            spellCheck={false}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={error ? true : undefined}
          />
        </div>
        <button type="submit" className="button" aria-disabled={!!busy}>
          {busy === "send" ? "Sending…" : "Email me a code"}
        </button>
      </form>
      {passkeys && !start ? (
        <div className="mt-12 border-t border-rule pt-8">
          <h2 className="text-h3 mb-2">Or use this device</h2>
          <p className="note mb-4">
            If you've set it up on this phone or computer, sign in with your face, fingerprint or
            screen lock.
          </p>
          <button
            type="button"
            className="button button-secondary"
            onClick={withPasskey}
            aria-disabled={!!busy}
          >
            {busy === "passkey"
              ? "Waiting for your device…"
              : "Use my face, fingerprint or screen lock"}
          </button>
        </div>
      ) : null}
      {start ? (
        <p className="mt-10 font-sans text-[1.125rem]">
          {start === "plan" || start === "someone"
            ? "Already started one? This signs you back in too."
            : "Already have an account? This signs you in too."}
        </p>
      ) : (
        <p className="mt-10 font-sans text-[1.125rem]">
          Can't get into your email any more? <a href="/recover">Use your recovery sheet</a>.
        </p>
      )}
    </div>
  );
}
