"use server";

import { and, eq, isNotNull, isNull } from "drizzle-orm";
import type { Tx } from "@/db";
import { billings, expenses, payments, projects } from "@/db/schema";
import { expenseInput, idInput, paymentInput } from "@/lib/validation";
import { UserError } from "../errors";
import { run } from "./run";

async function checkProject(tx: Tx, id: string | null) {
  if (id === null) return;
  const [row] = await tx.select({ id: projects.id }).from(projects).where(eq(projects.id, id));
  if (!row) throw new UserError("That project no longer exists. Choose another one.");
}

async function checkBilling(tx: Tx, id: string) {
  // Locked, so clubbing can't remove it before the payment lands.
  const [row] = await tx
    .select({ id: billings.id })
    .from(billings)
    .where(eq(billings.id, id))
    .for("share");
  if (!row) throw new UserError("That project was just clubbed or changed. Choose it again.");
}

export async function createExpense(input: unknown) {
  return run(expenseInput, input, async (tx, data, userId) => {
    await checkProject(tx, data.projectId);
    await tx
      .insert(expenses)
      .values({ ...data, createdBy: userId })
      .onConflictDoNothing({ target: expenses.id });
  });
}

export async function updateExpense(input: unknown) {
  return run(expenseInput, input, async (tx, { id, ...data }) => {
    await checkProject(tx, data.projectId);
    const rows = await tx
      .update(expenses)
      .set(data)
      .where(and(eq(expenses.id, id), isNull(expenses.deletedAt)))
      .returning({ id: expenses.id });
    if (!rows.length) throw new UserError("Someone deleted this expense. Add it again if you need it.");
  });
}

export async function deleteExpense(input: unknown) {
  return run(idInput, input, async (tx, { id }) => {
    await tx
      .update(expenses)
      .set({ deletedAt: new Date() })
      .where(and(eq(expenses.id, id), isNull(expenses.deletedAt)));
  });
}

export async function restoreExpense(input: unknown) {
  return run(idInput, input, async (tx, { id }) => {
    await tx
      .update(expenses)
      .set({ deletedAt: null })
      .where(and(eq(expenses.id, id), isNotNull(expenses.deletedAt)));
  });
}

export async function createPayment(input: unknown) {
  return run(paymentInput, input, async (tx, data, userId) => {
    await checkBilling(tx, data.billingId);
    await tx
      .insert(payments)
      .values({ ...data, createdBy: userId })
      .onConflictDoNothing({ target: payments.id });
  });
}

export async function updatePayment(input: unknown) {
  return run(paymentInput, input, async (tx, { id, ...data }) => {
    await checkBilling(tx, data.billingId);
    const rows = await tx
      .update(payments)
      .set(data)
      .where(and(eq(payments.id, id), isNull(payments.deletedAt)))
      .returning({ id: payments.id });
    if (!rows.length) throw new UserError("Someone deleted this payment. Record it again if you need it.");
  });
}

export async function deletePayment(input: unknown) {
  return run(idInput, input, async (tx, { id }) => {
    await tx
      .update(payments)
      .set({ deletedAt: new Date() })
      .where(and(eq(payments.id, id), isNull(payments.deletedAt)));
  });
}

export async function restorePayment(input: unknown) {
  return run(idInput, input, async (tx, { id }) => {
    await tx
      .update(payments)
      .set({ deletedAt: null })
      .where(and(eq(payments.id, id), isNotNull(payments.deletedAt)));
  });
}
