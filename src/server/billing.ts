import "server-only";
import { and, eq, inArray, isNotNull, ne } from "drizzle-orm";
import type { Tx } from "@/db";
import { billings, payments, projects } from "@/db/schema";
import { UserError } from "./errors";

/** The multi-step billing changes. Always called inside a transaction. */

/** Locks billings in a fixed order, so two people clubbing at once can't deadlock. */
async function lockBillings(tx: Tx, ids: string[]) {
  return tx
    .select()
    .from(billings)
    .where(inArray(billings.id, ids))
    .orderBy(billings.id)
    .for("update");
}

/** Shares only hold for the total and group they were agreed for. Returns whether any were removed. */
export async function clearShares(tx: Tx, billingIds: string[]): Promise<boolean> {
  const rows = await tx
    .update(projects)
    .set({ splitAmount: null })
    .where(and(inArray(projects.billingId, billingIds), isNotNull(projects.splitAmount)))
    .returning({ id: projects.id });
  return rows.length > 0;
}

export async function setBillingAmount(tx: Tx, billingId: string, amount: number | null) {
  const [billing] = await lockBillings(tx, [billingId]);
  if (!billing) throw new UserError("That project was just clubbed or changed. Reload and try again.");
  if (billing.amount === amount) return false;
  await tx.update(billings).set({ amount }).where(eq(billings.id, billingId));
  return clearShares(tx, [billingId]);
}

/** Combines the billings of these projects into the first one's. */
export async function clubProjects(tx: Tx, projectIds: string[], amount: number | null) {
  const rows = await tx.select().from(projects).where(inArray(projects.id, projectIds));
  const target = rows.find((p) => p.id === projectIds[0]);
  if (!target || rows.length !== new Set(projectIds).size) {
    throw new UserError("One of those projects no longer exists. Reload and try again.");
  }
  if (rows.some((p) => p.clientId !== target.clientId)) {
    throw new UserError("Only projects of the same client can be clubbed.");
  }

  const billingIds = [...new Set(rows.map((p) => p.billingId))];
  const locked = await lockBillings(tx, billingIds);
  if (locked.length !== billingIds.length) {
    throw new UserError("Someone else just changed these projects. Reload and try again.");
  }
  const emptied = billingIds.filter((id) => id !== target.billingId);
  const sharesCleared = await clearShares(tx, billingIds);

  if (emptied.length) {
    await tx
      .update(projects)
      .set({ billingId: target.billingId })
      .where(inArray(projects.billingId, emptied));
    // Deleted payments move too, so undoing a deletion still works afterwards.
    await tx
      .update(payments)
      .set({ billingId: target.billingId })
      .where(inArray(payments.billingId, emptied));
    await tx.delete(billings).where(inArray(billings.id, emptied));
  }
  await tx.update(billings).set({ amount }).where(eq(billings.id, target.billingId));
  return sharesCleared;
}

/** Gives one project its own billing. Existing payments stay with the group. */
export async function separateProject(
  tx: Tx,
  input: {
    projectId: string;
    newBillingId: string;
    projectAmount: number | null;
    groupAmount: number | null;
  },
) {
  const [project] = await tx.select().from(projects).where(eq(projects.id, input.projectId));
  if (!project) throw new UserError("That project no longer exists. Reload and try again.");
  if (project.billingId === input.newBillingId) return false; // A retry of one that worked.

  await lockBillings(tx, [project.billingId]);
  const others = await tx
    .select({ id: projects.id })
    .from(projects)
    .where(and(eq(projects.billingId, project.billingId), ne(projects.id, project.id)));
  if (!others.length) throw new UserError("This project isn't clubbed with another one.");

  const sharesCleared = await clearShares(tx, [project.billingId]);
  await tx
    .insert(billings)
    .values({ id: input.newBillingId, clientId: project.clientId, amount: input.projectAmount });
  await tx.update(projects).set({ billingId: input.newBillingId }).where(eq(projects.id, project.id));
  await tx.update(billings).set({ amount: input.groupAmount }).where(eq(billings.id, project.billingId));
  return sharesCleared;
}

export async function splitBilling(
  tx: Tx,
  billingId: string,
  shares: { projectId: string; amount: number }[],
) {
  const [billing] = await lockBillings(tx, [billingId]);
  if (!billing) throw new UserError("That group was just changed. Reload and try again.");
  if (!shares.length) {
    await clearShares(tx, [billingId]);
    return;
  }
  if (billing.amount === null) throw new UserError("Agree an amount for the group before splitting it.");

  const members = await tx
    .select({ id: projects.id })
    .from(projects)
    .where(eq(projects.billingId, billingId));
  const byProject = new Map(shares.map((s) => [s.projectId, s.amount]));
  if (members.length < 2 || byProject.size !== members.length || members.some((m) => !byProject.has(m.id))) {
    throw new UserError("Give every project in the group a share.");
  }
  if (shares.reduce((sum, s) => sum + s.amount, 0) !== billing.amount) {
    throw new UserError("The shares must add up to the group amount.");
  }
  for (const [projectId, amount] of byProject) {
    await tx.update(projects).set({ splitAmount: amount }).where(eq(projects.id, projectId));
  }
}
