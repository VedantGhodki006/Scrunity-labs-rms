import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  date,
  foreignKey,
  index,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { CATEGORIES } from "../lib/categories";
import { user } from "./auth-schema";

export * from "./auth-schema";

const paise = (name: string) => bigint(name, { mode: "number" });
const id = () => uuid("id").primaryKey().defaultRandom();
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const instant = (name: string) => timestamp(name, { withTimezone: true });

export const projectStatus = pgEnum("project_status", ["active", "done"]);
export const expenseCategory = pgEnum("expense_category", CATEGORIES);

export const clients = pgTable("clients", {
  id: id(),
  name: text("name").notNull(),
  archivedAt: instant("archived_at"),
  createdAt: createdAt(),
});

export const billings = pgTable(
  "billings",
  {
    id: id(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clients.id),
    /** Null means "not agreed yet". */
    amount: paise("amount"),
    createdAt: createdAt(),
  },
  (t) => [
    index("billings_client_id_idx").on(t.clientId),
    // Target of the composite key on projects.
    unique("billings_id_client_id_key").on(t.id, t.clientId),
    check("billings_amount_check", sql`${t.amount} >= 0`),
  ],
);

export const projects = pgTable(
  "projects",
  {
    id: id(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clients.id),
    billingId: uuid("billing_id").notNull(),
    name: text("name").notNull(),
    status: projectStatus("status").notNull().default("active"),
    splitAmount: paise("split_amount"),
    archivedAt: instant("archived_at"),
    createdAt: createdAt(),
  },
  (t) => [
    index("projects_client_id_idx").on(t.clientId),
    index("projects_billing_id_idx").on(t.billingId, t.clientId),
    // A project and its billing always share the same client.
    foreignKey({
      name: "projects_billing_client_fk",
      columns: [t.billingId, t.clientId],
      foreignColumns: [billings.id, billings.clientId],
    }),
    check("projects_split_amount_check", sql`${t.splitAmount} >= 0`),
  ],
);

export const payments = pgTable(
  "payments",
  {
    id: id(),
    billingId: uuid("billing_id")
      .notNull()
      .references(() => billings.id),
    amount: paise("amount").notNull(),
    receivedOn: date("received_on", { mode: "string" }).notNull(),
    note: text("note").notNull().default(""),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    deletedAt: instant("deleted_at"),
    createdAt: createdAt(),
  },
  (t) => [
    index("payments_billing_id_idx").on(t.billingId),
    index("payments_created_by_idx").on(t.createdBy),
    index("payments_received_on_id_idx").on(t.receivedOn, t.id),
    check("payments_amount_check", sql`${t.amount} > 0`),
  ],
);

export const expenses = pgTable(
  "expenses",
  {
    id: id(),
    /** Null means General. */
    projectId: uuid("project_id").references(() => projects.id),
    amount: paise("amount").notNull(),
    spentOn: date("spent_on", { mode: "string" }).notNull(),
    description: text("description").notNull(),
    category: expenseCategory("category").notNull().default("other"),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    deletedAt: instant("deleted_at"),
    createdAt: createdAt(),
  },
  (t) => [
    index("expenses_project_id_idx").on(t.projectId),
    index("expenses_created_by_idx").on(t.createdBy),
    index("expenses_spent_on_id_idx").on(t.spentOn, t.id),
    check("expenses_amount_check", sql`${t.amount} > 0`),
  ],
);

export const settings = pgTable(
  "settings",
  {
    id: id(),
    openingBalance: paise("opening_balance").notNull().default(0),
    /** Always true and unique, so there can only ever be one row. */
    singleton: boolean("singleton").notNull().default(true).unique(),
    createdAt: createdAt(),
  },
  (t) => [check("settings_singleton_check", sql`${t.singleton}`)],
);
