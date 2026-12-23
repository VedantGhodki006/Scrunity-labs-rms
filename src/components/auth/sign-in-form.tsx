"use client";

import { useState, type FormEvent } from "react";
import { Field, FormError } from "@/components/common/field";
import { SubmitButton } from "@/components/common/submit-button";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";
import { safePath } from "@/lib/safe-path";

function explain(status: number | undefined): string {
  if (status === 429) return "Too many attempts. Wait a few seconds and try again.";
  if (status !== undefined && status >= 400 && status < 500) return "Email or password is incorrect";
  return "The server couldn’t be reached. Check your connection and try again.";
}

export function SignInForm() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email")).trim();
    const password = String(data.get("password"));
    if (!email || !password) return setError("Enter your email and password.");

    setPending(true);
    setError(null);
    const result = await authClient.signIn
      .email({ email, password })
      .catch(() => ({ error: { status: undefined } }));
    if (result.error) {
      setPending(false);
      return setError(explain(result.error.status || undefined));
    }
    // A full load, so every page starts from the new session. The spinner stays until it arrives.
    window.location.assign(safePath(new URLSearchParams(window.location.search).get("next")));
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <Field label="Email">
        {(control) => (
          <Input
            {...control}
            type="email"
            name="email"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            aria-invalid={error ? true : undefined}
            autoFocus
          />
        )}
      </Field>
      <Field label="Password">
        {(control) => (
          <Input
            {...control}
            type="password"
            name="password"
            autoComplete="current-password"
            aria-invalid={error ? true : undefined}
          />
        )}
      </Field>
      <FormError>{error}</FormError>
      <SubmitButton size="lg" state={pending ? "busy" : "idle"} className="w-full">
        Sign in
      </SubmitButton>
    </form>
  );
}
