import { DitherCoin } from "@/components/auth/dither-coin";

/** Shared by sign-in and sign-up, so the artwork keeps moving when switching between them. */
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="flex min-h-dvh max-md:flex-col">
      <DitherCoin className="max-md:h-44 md:sticky md:top-0 md:h-dvh md:w-1/2" />
      <div className="flex flex-1 items-center justify-center px-6 py-12 max-md:items-start max-md:px-4 max-md:py-8">
        <div className="w-full max-w-sm">{children}</div>
      </div>
    </main>
  );
}
