import type { Metadata } from "next";
import { Suspense } from "react";
import { ExpenseList, ExpenseListSkeleton } from "@/components/expenses/expense-list";
import { Filters } from "@/components/expenses/filters";
import { Skeleton } from "@/components/ui/skeleton";
import { getExpensePage } from "@/server/queries";

export const metadata: Metadata = { title: "Expenses" };

export default function ExpensesPage({ searchParams }: PageProps<"/expenses">) {
  return (
    <>
      <h1 className="flex min-h-11 items-center text-2xl font-medium tracking-[-0.02em]">Expenses</h1>
      <div className="mt-6 mb-4">
        <Suspense fallback={<Skeleton className="h-10 rounded-control max-md:h-24" />}>
          <Filters />
        </Suspense>
      </div>
      <Suspense fallback={<ExpenseListSkeleton />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Results({ searchParams }: Pick<PageProps<"/expenses">, "searchParams">) {
  return <ExpenseList page={await getExpensePage(await searchParams)} />;
}
