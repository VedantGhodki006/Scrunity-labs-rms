"use client";

import { useState, type FormEvent } from "react";
import { z } from "zod";
import { Field, FormError } from "@/components/common/field";
import { SubmitButton } from "@/components/common/submit-button";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";
import { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from "@/lib/auth-options";
import { safePath } from "@/lib/safe-path";
import { SIGN_UP_CODE_HEADER, SIGN_UP_ERRORS } from "@/lib/sign-up-code";

type Errors = { name?: string; email?: string; password?: string; code?: string; form?: string };

function explain(error: { status?: number; code?: string }): Errors {
  if (error.status === 429) return { form: "Too many attempts. Wait a minute and try again." };
  switch (error.code) {
    case SIGN_UP_ERRORS.wrongCode:
      return { code: "That isn’t the team code. Ask someone on the team for it." };
    case SIGN_UP_ERRORS.closed:
      return { form: "Sign-up isn’t switched on yet. SIGN_UP_CODE has to be set on the server." };
    case "USER_ALREADY_EXISTS":
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      return { email: "Someone already uses that email. Sign in instead." };
    case "INVALID_EMAIL":
      return { email: "Enter a valid email address." };
  }
  if (error.status && error.status < 500) return { form: "The account wasn’t created. Check the details and try again." };
  return { form: "The server couldn’t be reached. Check your connection and try again." };
}

export function SignUpForm() {
  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState<Errors>({});

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name")).trim();
    const email = String(data.get("email")).trim();
    const password = String(data.get("password"));
    const code = String(data.get("code")).trim();

    const found: Errors = {};
    if (!name) found.name = "Enter your name.";
    else if (name.length > 120) found.name = "Use 120 characters or fewer.";
    if (!z.email().safeParse(email).success) found.email = "Enter a valid email address.";
    if (password.length < MIN_PASSWORD_LENGTH) found.password = `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
    else if (password.length > MAX_PASSWORD_LENGTH) found.password = `Use ${MAX_PASSWORD_LENGTH} characters or fewer.`;
    if (!code) found.code = "Enter the team code.";
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setPending(true);
    const result = await authClient.signUp
      // Encoded, because a header can only hold plain ASCII.
      .email({ name, email, password }, { headers: { [SIGN_UP_CODE_HEADER]: encodeURIComponent(code) } })
      .catch(() => ({ error: {} }));
    if (result.error) {
      setPending(false);
      return setErrors(explain(result.error));
    }
    // Signed in already. A full load, so every page starts from the new session.
    window.location.assign(safePath(new URLSearchParams(window.location.search).get("next")));
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <Field label="Name" error={errors.name}>
        {(control) => <Input {...control} name="name" autoComplete="name" autoFocus />}
      </Field>
      <Field label="Email" error={errors.email}>
        {(control) => (
          <Input
            {...control}
            type="email"
            name="email"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
          />
        )}
      </Field>
      <Field label="Password" error={errors.password} hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}>
        {(control) => <Input {...control} type="password" name="password" autoComplete="new-password" />}
      </Field>
      <Field label="Team code" error={errors.code} hint="Ask someone on the team for it.">
        {(control) => (
          <Input {...control} name="code" autoComplete="off" autoCapitalize="none" spellCheck={false} />
        )}
      </Field>
      <FormError>{errors.form}</FormError>
      <SubmitButton size="lg" state={pending ? "busy" : "idle"} className="w-full">
        Create account
      </SubmitButton>
    </form>
  );
}
