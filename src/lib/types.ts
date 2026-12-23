import type { Category } from "./categories";

/** Shapes shared by the server's queries and the screens. Money is paise. */

export type Client = { id: string; name: string; archived: boolean };

export type Billing = {
  id: string;
  clientId: string;
  /** Null means "not agreed yet". */
  amount: number | null;
  received: number;
};

export type Project = {
  id: string;
  clientId: string;
  billingId: string;
  name: string;
  status: "active" | "done";
  splitAmount: number | null;
  archived: boolean;
  spent: number;
};

export type Expense = {
  id: string;
  projectId: string | null;
  amount: number;
  spentOn: string;
  description: string;
  category: Category;
  addedBy: string | null;
};

export type Payment = {
  id: string;
  billingId: string;
  amount: number;
  receivedOn: string;
  note: string;
  addedBy: string | null;
};

export type Movement =
  | { kind: "expense"; at: string; expense: Expense }
  | { kind: "payment"; at: string; payment: Payment };

export type Totals = { opening: number; received: number; spent: number; toCollect: number };

/** Everything the shell needs on every page. */
export type Ledger = {
  user: { name: string; email: string };
  today: string;
  totals: Totals;
  clients: Client[];
  billings: Billing[];
  projects: Project[];
  movements: Movement[];
};

export type ExpenseFilter = { search: string; project: "all" | "general" | (string & {}) };

export type ExpensePage = {
  filter: ExpenseFilter;
  rows: Expense[];
  total: number;
  count: number;
  /** Cursor for the next 50, or null on the last page. */
  next: string | null;
  /** True once the reader has moved past the newest 50. */
  older: boolean;
};
