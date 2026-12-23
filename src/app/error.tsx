"use client";

import { LoadError } from "@/components/common/load-error";

export default function RootError(props: { error: unknown; retry: () => void }) {
  return (
    <main className="mx-auto w-full max-w-xl px-4 py-24">
      <LoadError {...props} />
    </main>
  );
}
