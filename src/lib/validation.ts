import { z } from "zod";
import { CATEGORIES } from "./categories";
import { isDay } from "./dates";
import { MAX_AMOUNT } from "./money";

const id = z.guid();
const amount = z.number().int().positive("Enter an amount above zero.").max(MAX_AMOUNT);
/** An agreed amount can be zero, or null for "not agreed yet". Clubbed totals may pass the single-entry limit. */
const agreed = z.number().int().nonnegative().max(MAX_AMOUNT * 100).nullable();
const day = z.string().refine(isDay, "Choose a valid date.");
const name = (what: string) =>
  z.string().trim().min(1, `Enter ${what}.`).max(120, "Use 120 characters or fewer.");

export const idInput = z.object({ id });

export const expenseInput = z.object({
  id,
  projectId: id.nullable(),
  amount,
  spentOn: day,
  description: z
    .string()
    .trim()
    .min(1, "Say what it was for.")
    .max(200, "Use 200 characters or fewer."),
  category: z.enum(CATEGORIES),
});

export const paymentInput = z.object({
  id,
  billingId: id,
  amount,
  receivedOn: day,
  note: z.string().trim().max(200, "Use 200 characters or fewer."),
});

export const createProjectInput = z.object({
  id,
  billingId: id,
  paymentId: id,
  client: z.object({ id, name: name("a client name"), isNew: z.boolean() }),
  name: name("a project name"),
  amount: agreed,
  received: z.number().int().nonnegative().max(MAX_AMOUNT),
  receivedOn: day,
  /** Existing projects to club this one with. Their whole billing joins. */
  clubWith: z.array(id).max(50),
});

export const updateProjectInput = z.object({ id, name: name("a project name"), amount: agreed });

export const projectStatusInput = z.object({ id, status: z.enum(["active", "done"]) });

export const clubInput = z.object({
  /** The first project's billing is the one that stays. */
  projectIds: z.array(id).min(2, "Choose at least one other project.").max(50),
  amount: agreed,
});

export const separateInput = z.object({
  projectId: id,
  newBillingId: id,
  projectAmount: agreed,
  groupAmount: agreed,
});

export const splitInput = z.object({
  billingId: id,
  /** Empty removes the split. */
  shares: z.array(z.object({ projectId: id, amount: z.number().int().nonnegative() })).max(50),
});

export const openingBalanceInput = z.object({
  amount: z.number().int().min(-MAX_AMOUNT).max(MAX_AMOUNT),
});

export const renameClientInput = z.object({ id, name: name("a client name") });

export type ExpenseInput = z.infer<typeof expenseInput>;
export type PaymentInput = z.infer<typeof paymentInput>;
export type CreateProjectInput = z.infer<typeof createProjectInput>;

export type ActionResult = { ok: true; sharesCleared?: boolean } | { ok: false; error: string };
