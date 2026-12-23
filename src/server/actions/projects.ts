"use server";

import { and, eq, isNull, sql } from "drizzle-orm";
import { billings, clients, payments, projects, settings } from "@/db/schema";
import {
  clubInput,
  createProjectInput,
  idInput,
  openingBalanceInput,
  projectStatusInput,
  renameClientInput,
  separateInput,
  splitInput,
  updateProjectInput,
} from "@/lib/validation";
import * as billing from "../billing";
import { UserError } from "../errors";
import { run } from "./run";

export async function createProject(input: unknown) {
  return run(createProjectInput, input, async (tx, data, userId) => {
    if (data.client.isNew) {
      await tx
        .insert(clients)
        .values({ id: data.client.id, name: data.client.name })
        .onConflictDoNothing({ target: clients.id });
    }
    // Locking the client makes a second copy of this request wait, then find the project saved.
    const [client] = await tx
      .select()
      .from(clients)
      .where(eq(clients.id, data.client.id))
      .for("update");
    if (!client) throw new UserError("That client no longer exists. Choose another one.");

    const [saved] = await tx.select().from(projects).where(eq(projects.id, data.id));
    if (saved) return; // A retry of one that worked.

    await tx
      .insert(billings)
      .values({ id: data.billingId, clientId: client.id, amount: data.amount });
    await tx
      .insert(projects)
      .values({ id: data.id, clientId: client.id, billingId: data.billingId, name: data.name });
    if (data.received > 0) {
      await tx.insert(payments).values({
        id: data.paymentId,
        billingId: data.billingId,
        amount: data.received,
        receivedOn: data.receivedOn,
        createdBy: userId,
      });
    }
    if (data.clubWith.length) {
      const sharesCleared = await billing.clubProjects(tx, [...data.clubWith, data.id], data.amount);
      return { sharesCleared };
    }
  });
}

export async function updateProject(input: unknown) {
  return run(updateProjectInput, input, async (tx, data) => {
    const [project] = await tx
      .update(projects)
      .set({ name: data.name })
      .where(eq(projects.id, data.id))
      .returning({ billingId: projects.billingId });
    if (!project) throw new UserError("That project no longer exists. Reload and try again.");
    return { sharesCleared: await billing.setBillingAmount(tx, project.billingId, data.amount) };
  });
}

export async function setProjectStatus(input: unknown) {
  return run(projectStatusInput, input, async (tx, { id, status }) => {
    await tx.update(projects).set({ status }).where(eq(projects.id, id));
  });
}

export async function archiveProject(input: unknown) {
  return run(idInput, input, async (tx, { id }) => {
    await tx
      .update(projects)
      .set({ archivedAt: new Date() })
      .where(and(eq(projects.id, id), isNull(projects.archivedAt)));
  });
}

export async function restoreProject(input: unknown) {
  return run(idInput, input, async (tx, { id }) => {
    const [project] = await tx
      .update(projects)
      .set({ archivedAt: null })
      .where(eq(projects.id, id))
      .returning({ clientId: projects.clientId });
    if (project) {
      await tx.update(clients).set({ archivedAt: null }).where(eq(clients.id, project.clientId));
    }
  });
}

/** Archives a client along with its projects, using one timestamp so Undo brings back exactly those. */
export async function archiveClient(input: unknown) {
  return run(idInput, input, async (tx, { id }) => {
    const archivedAt = new Date();
    await tx
      .update(clients)
      .set({ archivedAt })
      .where(and(eq(clients.id, id), isNull(clients.archivedAt)));
    await tx
      .update(projects)
      .set({ archivedAt })
      .where(and(eq(projects.clientId, id), isNull(projects.archivedAt)));
  });
}

export async function restoreClient(input: unknown) {
  return run(idInput, input, async (tx, { id }) => {
    const [client] = await tx.select().from(clients).where(eq(clients.id, id)).for("update");
    if (!client?.archivedAt) return;
    await tx
      .update(projects)
      .set({ archivedAt: null })
      .where(and(eq(projects.clientId, id), eq(projects.archivedAt, client.archivedAt)));
    await tx.update(clients).set({ archivedAt: null }).where(eq(clients.id, id));
  });
}

export async function renameClient(input: unknown) {
  return run(renameClientInput, input, async (tx, { id, name }) => {
    await tx.update(clients).set({ name }).where(eq(clients.id, id));
  });
}

export async function clubProjects(input: unknown) {
  return run(clubInput, input, async (tx, data) => ({
    sharesCleared: await billing.clubProjects(tx, data.projectIds, data.amount),
  }));
}

export async function separateProject(input: unknown) {
  return run(separateInput, input, async (tx, data) => ({
    sharesCleared: await billing.separateProject(tx, data),
  }));
}

export async function splitAmount(input: unknown) {
  return run(splitInput, input, async (tx, data) =>
    billing.splitBilling(tx, data.billingId, data.shares),
  );
}

export async function setOpeningBalance(input: unknown) {
  return run(openingBalanceInput, input, async (tx, { amount }) => {
    await tx
      .insert(settings)
      .values({ openingBalance: amount })
      .onConflictDoUpdate({
        target: settings.singleton,
        set: { openingBalance: sql`excluded.opening_balance` },
      });
  });
}
