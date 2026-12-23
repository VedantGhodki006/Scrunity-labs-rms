import { Suspense } from "react";
import { AddButton } from "@/components/composer/add-button";
import { Composer } from "@/components/composer/composer";
import { ComposerProvider } from "@/components/composer/composer-context";
import { AccountMenu } from "@/components/shell/account-menu";
import { LedgerProvider } from "@/components/shell/ledger-provider";
import { Nav } from "@/components/shell/nav";
import { RefreshOnReturn } from "@/components/shell/refresh-on-return";
import { Skeleton } from "@/components/ui/skeleton";
import { getLedger } from "@/server/queries";

export default function AppLayout({ children }: LayoutProps<"/">) {
  // Not awaited: the frame shows at once and the figures stream in.
  const ledger = getLedger();
  return (
    <LedgerProvider ledger={ledger}>
        <ComposerProvider>
          <a
            href="#main"
            className="sr-only bg-background focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-60 focus:px-4 focus:py-3"
          >
            Skip to content
          </a>
          <div className="flex min-h-dvh max-md:flex-col">
            <header className="z-20 flex shrink-0 bg-background max-md:items-center max-md:justify-between max-md:px-1 max-md:pl-4 md:sticky md:top-0 md:h-dvh md:w-52 md:flex-col md:border-r md:p-3">
              <p className="px-3 py-4 text-sm font-medium tracking-tight max-md:px-0">Scrunity Labs</p>
              <Nav />
              <div className="min-w-0 md:mt-auto">
                <Suspense fallback={<Skeleton className="h-11 max-md:size-11" />}>
                  <AccountMenu />
                </Suspense>
              </div>
            </header>
            <main
              id="main"
              tabIndex={-1}
              className="min-w-0 flex-1 px-10 pt-12 pb-32 outline-none max-md:px-4 max-md:pt-4 max-md:pb-[calc(var(--bar)+2rem)]"
            >
              <div className="mx-auto w-full max-w-200">{children}</div>
            </main>
          </div>
          <AddButton />
          <Composer />
          <RefreshOnReturn />
        </ComposerProvider>
    </LedgerProvider>
  );
}
