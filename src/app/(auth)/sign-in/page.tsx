import type { Metadata } from "next";
import { AuthSwitch } from "@/components/auth/auth-switch";
import { SignInForm } from "@/components/auth/sign-in-form";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage() {
  return (
    <>
      <h1 className="mb-8 text-2xl font-medium tracking-[-0.02em]">Sign in to Scrunity Labs</h1>
      <SignInForm />
      <AuthSwitch question="New here?" action="Create an account" href="/sign-up" />
    </>
  );
}
