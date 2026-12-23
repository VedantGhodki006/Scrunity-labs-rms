import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-col items-start gap-4 px-4 py-24">
      <h1 className="text-2xl font-medium tracking-[-0.02em]">There’s no page here</h1>
      <p className="text-sm text-muted-foreground">The link may be old or mistyped.</p>
      <Link href="/" className={buttonVariants({ variant: "outline" })}>
        Go to overview
      </Link>
    </main>
  );
}
