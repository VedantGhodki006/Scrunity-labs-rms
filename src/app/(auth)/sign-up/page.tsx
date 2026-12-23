import type { Metadata } from "next";
import { AuthSwitch } from "@/components/auth/auth-switch";
import { SignUpForm } from "@/components/auth/sign-up-form";

export const metadata: Metadata = { title: "Create an account" };

export default function SignUpPage() {
  return (
    <>
      <h1 className="mb-8 text-2xl font-medium tracking-[-0.02em]">Join Scrunity Labs</h1>
      <SignUpForm />
      <AuthSwitch question="Already have an account?" action="Sign in" href="/sign-in" />
    </>
  );
}
