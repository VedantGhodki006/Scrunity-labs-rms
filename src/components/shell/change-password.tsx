"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Field, FormError } from "@/components/common/field";
import { SubmitButton } from "@/components/common/submit-button";
import { Dialog, DialogContent, DialogHeader } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";
import { MIN_PASSWORD_LENGTH } from "@/lib/auth-options";
import { useLedger } from "./ledger-provider";

export function ChangePassword({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader title="Change password" />
        <PasswordForm onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

type Errors = { current?: string; next?: string; form?: string };

function PasswordForm({ onDone }: { onDone: () => void }) {
  const { user } = useLedger();
  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState<Errors>({});

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    const currentPassword = String(data.get("current"));
    const newPassword = String(data.get("new"));
    const found: Errors = {};
    if (!currentPassword) found.current = "Enter your current password.";
    if (newPassword.length < MIN_PASSWORD_LENGTH) found.next = `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
    setErrors(found);
    if (found.current || found.next) return;

    setPending(true);
    const { error } = await authClient
      .changePassword({ currentPassword, newPassword, revokeOtherSessions: true })
      .catch(() => ({ error: { code: "OFFLINE" } }));
    setPending(false);
    if (!error) {
      toast("Password changed. Other devices are signed out.");
      return onDone();
    }
    if (error.code === "INVALID_PASSWORD") setErrors({ current: "That isn’t your current password." });
    else setErrors({ form: "The password wasn’t changed. Check your connection and try again." });
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      {/* Lets a password manager know whose password this is. */}
      <input type="email" name="email" autoComplete="username" value={user.email} readOnly hidden />
      <Field label="Current password" error={errors.current}>
        {(control) => <Input {...control} type="password" name="current" autoComplete="current-password" />}
      </Field>
      <Field label="New password" error={errors.next} hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}>
        {(control) => <Input {...control} type="password" name="new" autoComplete="new-password" />}
      </Field>
      <FormError>{errors.form}</FormError>
      <SubmitButton state={pending ? "busy" : "idle"} className="w-full">
        Change password
      </SubmitButton>
    </form>
  );
}
