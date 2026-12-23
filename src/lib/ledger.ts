import type {
  Billing,
  Client,
  Expense,
  ExpenseFilter,
  ExpensePage,
  Ledger,
  Movement,
  Project,
} from "./types";
import { CATEGORY_LABELS } from "./categories";

/** One billing with everything needed to show it. */
export type Group = {
  billing: Billing;
  client: Client;
  projects: Project[];
  clubbed: boolean;
  split: boolean;
  spent: number;
  /** Null until an amount is agreed. */
  profit: number | null;
};

export function groupsOf(ledger: Ledger): Group[] {
  const clients = new Map(ledger.clients.map((c) => [c.id, c]));
  const members = new Map<string, Project[]>();
  for (const project of ledger.projects) {
    const list = members.get(project.billingId);
    if (list) list.push(project);
    else members.set(project.billingId, [project]);
  }
  return ledger.billings.flatMap((billing) => {
    const projects = members.get(billing.id);
    const client = clients.get(billing.clientId);
    if (!projects || !client) return [];
    const spent = projects.reduce((sum, p) => sum + p.spent, 0);
    return {
      billing,
      client,
      projects,
      clubbed: projects.length > 1,
      split: projects.length > 1 && projects.every((p) => p.splitAmount !== null),
      spent,
      profit: billing.amount === null ? null : billing.amount - spent,
    };
  });
}

/** A project's own amount. Null when none is agreed, or when it is clubbed and not split. */
export function ownAmount(group: Group, project: Project): number | null {
  return group.clubbed ? project.splitAmount : group.billing.amount;
}

export const groupName = (group: Group) => group.projects.map((p) => p.name).join(" + ");

export const othersIn = (group: Group, project: Project) =>
  group.projects.filter((p) => p.id !== project.id).map((p) => p.name).join(", ");

/** Changes whenever projects are clubbed or separated, and at no other time. */
export const groupingKey = (ledger: Ledger) =>
  ledger.projects.map((p) => `${p.id}:${p.billingId}`).join();

export const movementId = (m: Movement) => (m.kind === "expense" ? m.expense.id : m.payment.id);
export const movementDay = (m: Movement) =>
  m.kind === "expense" ? m.expense.spentOn : m.payment.receivedOn;
export const movementAmount = (m: Movement) =>
  m.kind === "expense" ? m.expense.amount : m.payment.amount;

export function sortMovements(list: Movement[]): Movement[] {
  return list.toSorted(
    (a, b) =>
      movementDay(b).localeCompare(movementDay(a)) ||
      b.at.localeCompare(a.at) ||
      movementId(b).localeCompare(movementId(a)),
  );
}

/**
 * A change shown before the server replies. Adding has no `before`, deleting has no `after`.
 */
export type Change = { before: Movement | null; after: Movement | null };

const collectable = (b: Billing) => Math.max((b.amount ?? 0) - b.received, 0);

function count(ledger: Ledger, movement: Movement, sign: 1 | -1): Ledger {
  const totals = { ...ledger.totals };
  if (movement.kind === "expense") {
    const { amount, projectId } = movement.expense;
    totals.spent += sign * amount;
    const projects = ledger.projects.map((p) =>
      p.id === projectId ? { ...p, spent: p.spent + sign * amount } : p,
    );
    return { ...ledger, totals, projects };
  }
  const { amount, billingId } = movement.payment;
  totals.received += sign * amount;
  const billings = ledger.billings.map((b) => {
    if (b.id !== billingId) return b;
    const next = { ...b, received: b.received + sign * amount };
    totals.toCollect += collectable(next) - collectable(b);
    return next;
  });
  return { ...ledger, totals, billings };
}

export function changeMovements(list: Movement[], changes: Change[]): Movement[] {
  let next = list;
  for (const { before, after } of changes) {
    const id = movementId((before ?? after)!);
    next = next.filter((m) => movementId(m) !== id);
    if (after) next = [...next, after];
  }
  return sortMovements(next);
}

export function changeLedger(ledger: Ledger, changes: Change[]): Ledger {
  let next = ledger;
  for (const { before, after } of changes) {
    if (before) next = count(next, before, -1);
    if (after) next = count(next, after, 1);
  }
  return { ...next, movements: changeMovements(ledger.movements, changes) };
}

function matches(expense: Expense, { search, project }: ExpenseFilter): boolean {
  if (project === "general" && expense.projectId !== null) return false;
  if (project !== "general" && project !== "all" && expense.projectId !== project) return false;
  const text = search.toLowerCase();
  return (
    expense.description.toLowerCase().includes(text) ||
    CATEGORY_LABELS[expense.category].toLowerCase().includes(text)
  );
}

export function changeExpensePage(page: ExpensePage, changes: Change[]): ExpensePage {
  let { rows, total, count } = page;
  for (const { before, after } of changes) {
    if (before?.kind === "expense" && matches(before.expense, page.filter)) {
      rows = rows.filter((r) => r.id !== before.expense.id);
      total -= before.expense.amount;
      count -= 1;
    }
    if (after?.kind === "expense" && matches(after.expense, page.filter)) {
      rows = [...rows.filter((r) => r.id !== after.expense.id), after.expense];
      total += after.expense.amount;
      count += 1;
    }
  }
  if (rows !== page.rows) {
    rows = rows.toSorted((a, b) => b.spentOn.localeCompare(a.spentOn) || b.id.localeCompare(a.id));
  }
  return { ...page, rows, total, count };
}
