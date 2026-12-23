import type { Metadata } from "next";
import { SignInForm } from "@/components/auth/sign-in-form";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage() {
  return (
    <main className="flex min-h-dvh max-md:flex-col-reverse max-md:justify-end">
      <div className="flex flex-1 items-center justify-center px-6 py-12 max-md:items-start max-md:px-4">
        <div className="w-full max-w-sm">
          <h1 className="mb-8 text-2xl font-medium tracking-[-0.02em]">Sign in to Scrunity Labs</h1>
          <SignInForm />
        </div>
      </div>
      <div aria-hidden className="bg-brand max-md:h-24 md:w-1/2" />
    </main>
  );
}
