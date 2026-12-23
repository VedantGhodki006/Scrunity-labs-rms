"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

type Props = { question: string; action: string; href: "/sign-in" | "/sign-up" };

/** The link to the other form. It carries along the page the person was heading to. */
export function AuthSwitch({ question, ...link }: Props) {
  return (
    <p className="mt-6 text-sm text-muted-foreground">
      {question}{" "}
      <Suspense fallback={<SwitchLink {...link} next={null} />}>
        <SwitchWithNext {...link} />
      </Suspense>
    </p>
  );
}

function SwitchWithNext(props: Omit<Props, "question">) {
  return <SwitchLink {...props} next={useSearchParams().get("next")} />;
}

function SwitchLink({ action, href, next }: Omit<Props, "question"> & { next: string | null }) {
  return (
    <Link
      href={next ? `${href}?next=${encodeURIComponent(next)}` : href}
      className="-my-3 inline-block py-3 font-medium text-primary underline-offset-4 hover:underline"
    >
      {action}
    </Link>
  );
}
