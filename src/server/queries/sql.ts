import "server-only";
import { and, count, desc, eq, ilike, inArray, isNull, lt, or, sql, type SQL } from "drizzle-orm";
import type { Executor } from "@/db";
import { billings, clients, expenses, payments, projects, settings, user } from "@/db/schema";
import { CATEGORIES, CATEGORY_LABELS } from "@/lib/categories";
import { isDay } from "@/lib/dates";
import { isId } from "@/lib/id";
import type {
  Billing,
  Client,
  Expense,
  ExpenseFilter,
  ExpensePage,
  Movement,
  Payment,
  Project,
  Totals,
} from "@/lib/types";

/**
 * The reads themselves. They take the database or a transaction, so tests can roll back.
 * Pages call the wrappers in ./index.ts, which check the session first.
 */

export const PAGE_SIZE = 50;

const total = (column: typeof expenses.amount | typeof payments.amount) =>
  sql<number>`coalesce(sum(${column}), 0)::bigint`.mapWith(Number);

/** Received per billing. Its own subquery, so it never multiplies with expenses. */
const receivedByBilling = (db: Executor) =>
  db
    .select({ billingId: payments.billingId, received: total(payments.amount).as("received") })
    .from(payments)
    .where(isNull(payments.deletedAt))
    .groupBy(payments.billingId)
    .as("received_by_billing");

/** Spent per project, likewise. */
const spentByProject = (db: Executor) =>
  db
    .select({ projectId: expenses.projectId, spent: total(expenses.amount).as("spent") })
    .from(expenses)
    .where(isNull(expenses.deletedAt))
    .groupBy(expenses.projectId)
    .as("spent_by_project");

export async function selectTotals(db: Executor): Promise<Totals> {
  const received = receivedByBilling(db);
  const collect = db
    .select({
      value:
        sql<number>`coalesce(sum(greatest(${billings.amount} - coalesce(${received.received}, 0), 0)), 0)::bigint`.as(
          "value",
        ),
    })
    .from(billings)
    .leftJoin(received, eq(received.billingId, billings.id));
  const paid = db
    .select({ value: total(payments.amount) })
    .from(payments)
    .where(isNull(payments.deletedAt));
  const spent = db
    .select({ value: total(expenses.amount) })
    .from(expenses)
    .where(isNull(expenses.deletedAt));
  const opening = db.select({ value: settings.openingBalance }).from(settings).limit(1);

  const result = await db.execute<Record<"opening" | "received" | "spent" | "to_collect", string>>(sql`
    select
      coalesce((${opening}), 0)::bigint as opening,
      (${paid}) as received,
      (${spent}) as spent,
      (${collect}) as to_collect
  `);
  const row = result.rows[0];
  return {
    opening: Number(row.opening),
    received: Number(row.received),
    spent: Number(row.spent),
    toCollect: Number(row.to_collect),
  };
}

export async function selectClients(db: Executor): Promise<Client[]> {
  const rows = await db
    .select({ id: clients.id, name: clients.name, archivedAt: clients.archivedAt })
    .from(clients)
    .orderBy(sql`lower(${clients.name})`, clients.id);
  return rows.map(({ archivedAt, ...row }) => ({ ...row, archived: archivedAt !== null }));
}

export async function selectBillings(db: Executor): Promise<Billing[]> {
  const received = receivedByBilling(db);
  return db
    .select({
      id: billings.id,
      clientId: billings.clientId,
      amount: billings.amount,
      received: sql<number>`coalesce(${received.received}, 0)`.mapWith(Number),
    })
    .from(billings)
    .leftJoin(received, eq(received.billingId, billings.id))
    .orderBy(billings.createdAt, billings.id);
}

export async function selectProjects(db: Executor): Promise<Project[]> {
  const spent = spentByProject(db);
  const rows = await db
    .select({
      id: projects.id,
      clientId: projects.clientId,
      billingId: projects.billingId,
      name: projects.name,
      status: projects.status,
      splitAmount: projects.splitAmount,
      archivedAt: projects.archivedAt,
      spent: sql<number>`coalesce(${spent.spent}, 0)`.mapWith(Number),
    })
    .from(projects)
    .leftJoin(spent, eq(spent.projectId, projects.id))
    .orderBy(projects.createdAt, projects.id);
  return rows.map(({ archivedAt, ...row }) => ({ ...row, archived: archivedAt !== null }));
}

const expenseColumns = {
  id: expenses.id,
  projectId: expenses.projectId,
  amount: expenses.amount,
  spentOn: expenses.spentOn,
  description: expenses.description,
  category: expenses.category,
  addedBy: user.name,
};

const paymentColumns = {
  id: payments.id,
  billingId: payments.billingId,
  amount: payments.amount,
  receivedOn: payments.receivedOn,
  note: payments.note,
  addedBy: user.name,
};

async function recentExpenses(db: Executor, where: SQL | undefined, limit: number) {
  const rows = await db
    .select({ ...expenseColumns, createdAt: expenses.createdAt })
    .from(expenses)
    .leftJoin(user, eq(user.id, expenses.createdBy))
    .where(and(isNull(expenses.deletedAt), where))
    .orderBy(desc(expenses.spentOn), desc(expenses.createdAt), desc(expenses.id))
    .limit(limit);
  return rows.map(
    ({ createdAt, ...expense }): Movement => ({
      kind: "expense",
      at: createdAt.toISOString(),
      expense: expense satisfies Expense,
    }),
  );
}

async function recentPayments(db: Executor, where: SQL | undefined, limit: number) {
  const rows = await db
    .select({ ...paymentColumns, createdAt: payments.createdAt })
    .from(payments)
    .leftJoin(user, eq(user.id, payments.createdBy))
    .where(and(isNull(payments.deletedAt), where))
    .orderBy(desc(payments.receivedOn), desc(payments.createdAt), desc(payments.id))
    .limit(limit);
  return rows.map(
    ({ createdAt, ...payment }): Movement => ({
      kind: "payment",
      at: createdAt.toISOString(),
      payment: payment satisfies Payment,
    }),
  );
}

/** The newest of each kind. The screen merges them and keeps the newest overall. */
export async function selectMovements(db: Executor, limit: number): Promise<Movement[]> {
  const out = await recentExpenses(db, undefined, limit);
  const incoming = await recentPayments(db, undefined, limit);
  return [...out, ...incoming];
}

/** A project's own expenses and the payments on its billing. */
export async function selectProjectActivity(
  db: Executor,
  projectId: string,
  limit: number,
): Promise<Movement[]> {
  const out = await recentExpenses(db, eq(expenses.projectId, projectId), limit);
  const incoming = await recentPayments(
    db,
    inArray(
      payments.billingId,
      db.select({ id: projects.billingId }).from(projects).where(eq(projects.id, projectId)),
    ),
    limit,
  );
  return [...out, ...incoming];
}

const cursorOf = (row: Expense) => `${row.spentOn}_${row.id}`;

function readCursor(cursor: string | undefined) {
  if (!cursor) return null;
  const [day, id] = cursor.split("_");
  return isDay(day) && isId(id) ? { day, id } : null;
}

export async function selectExpensePage(
  db: Executor,
  filter: ExpenseFilter,
  after?: string,
): Promise<ExpensePage> {
  const matches: (SQL | undefined)[] = [isNull(expenses.deletedAt)];
  if (filter.project === "general") matches.push(isNull(expenses.projectId));
  else if (filter.project !== "all") matches.push(eq(expenses.projectId, filter.project));
  if (filter.search) {
    const text = filter.search.toLowerCase();
    const categories = CATEGORIES.filter((c) => CATEGORY_LABELS[c].toLowerCase().includes(text));
    matches.push(
      or(
        ilike(expenses.description, `%${filter.search.replace(/[\\%_]/g, "\\$&")}%`),
        categories.length ? inArray(expenses.category, categories) : undefined,
      ),
    );
  }

  const cursor = readCursor(after);
  const rows = await db
    .select(expenseColumns)
    .from(expenses)
    .leftJoin(user, eq(user.id, expenses.createdBy))
    .where(
      and(
        ...matches,
        cursor
          ? or(
              lt(expenses.spentOn, cursor.day),
              and(eq(expenses.spentOn, cursor.day), lt(expenses.id, cursor.id)),
            )
          : undefined,
      ),
    )
    .orderBy(desc(expenses.spentOn), desc(expenses.id))
    .limit(PAGE_SIZE + 1);
  const [sum] = await db
    .select({ total: total(expenses.amount), count: count() })
    .from(expenses)
    .where(and(...matches));

  const page = rows.slice(0, PAGE_SIZE);
  return {
    filter,
    rows: page,
    total: sum.total,
    count: sum.count,
    next: rows.length > PAGE_SIZE ? cursorOf(page[page.length - 1]) : null,
    older: cursor !== null,
  };
}
