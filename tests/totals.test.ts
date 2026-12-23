import "../scripts/setup";
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { eq } from "drizzle-orm";
import { insertSampleData } from "../scripts/sample-data";
import { closeDb, getDb, type Tx } from "../src/db";
import { payments } from "../src/db/schema";
import { clubProjects, separateProject, splitBilling } from "../src/server/billing";
import { selectBillings, selectProjects, selectTotals } from "../src/server/queries/sql";
import { newId } from "../src/lib/id";

const skip = process.env.DATABASE_URL ? false : "DATABASE_URL is not set";
const rupees = (value: number) => value * 100;

class RollBack extends Error {}

/** Always undone, so nothing is left in Neon. Figures are compared with what was there before. */
async function rolledBack(work: (tx: Tx) => Promise<void>) {
  await assert.rejects(
    getDb().transaction(async (tx) => {
      await work(tx);
      throw new RollBack();
    }),
    RollBack,
  );
}

after(closeDb);

test("totals match the worked example", { skip }, () =>
  rolledBack(async (tx) => {
    const before = await selectTotals(tx);
    const ids = await insertSampleData(tx);
    const after = await selectTotals(tx);
    const received = after.received - before.received;
    const spentInAll = after.spent - before.spent;
    assert.equal(received, rupees(2_10_000));
    assert.equal(spentInAll, rupees(70_000));
    assert.equal(after.toCollect - before.toCollect, rupees(1_90_000));
    assert.equal(rupees(25_000) + received - spentInAll, rupees(1_65_000));

    const spent = async (id: string) => (await selectProjects(tx)).find((p) => p.id === id)!;
    assert.equal(rupees(1_00_000) - (await spent(ids.website)).spent, rupees(88_000));
    const app = await spent(ids.app);
    const dashboard = await spent(ids.dashboard);
    assert.equal(rupees(3_00_000) - app.spent - dashboard.spent, rupees(2_50_000));
    assert.equal(app.splitAmount, null);

    await splitBilling(tx, ids.clubbedBilling, [
      { projectId: ids.app, amount: rupees(2_00_000) },
      { projectId: ids.dashboard, amount: rupees(1_00_000) },
    ]);
    const splitApp = await spent(ids.app);
    const splitDashboard = await spent(ids.dashboard);
    assert.equal(splitApp.splitAmount! - splitApp.spent, rupees(1_60_000));
    assert.equal(splitDashboard.splitAmount! - splitDashboard.spent, rupees(90_000));
  }),
);

test("deleted rows don't count, and overpaying never makes To collect negative", { skip }, () =>
  rolledBack(async (tx) => {
    const before = (await selectTotals(tx)).toCollect;
    const ids = await insertSampleData(tx);
    const id = newId();
    await tx.insert(payments).values({
      id,
      billingId: ids.websiteBilling,
      amount: rupees(90_000),
      receivedOn: "2026-01-01",
    });
    assert.equal((await selectTotals(tx)).toCollect - before, rupees(1_50_000));
    await tx.update(payments).set({ deletedAt: new Date() }).where(eq(payments.id, id));
    assert.equal((await selectTotals(tx)).toCollect - before, rupees(1_90_000));
  }),
);

test("clubbing moves payments across, separating leaves them with the group", { skip }, () =>
  rolledBack(async (tx) => {
    const ids = await insertSampleData(tx);
    await splitBilling(tx, ids.clubbedBilling, [
      { projectId: ids.app, amount: rupees(2_00_000) },
      { projectId: ids.dashboard, amount: rupees(1_00_000) },
    ]);
    assert.equal(await clubProjects(tx, [ids.website, ids.app], rupees(4_00_000)), true);
    const own = async () => (await selectBillings(tx)).filter((b) => b.clientId === ids.client);
    const [merged, ...rest] = await own();
    assert.equal(rest.length, 0);
    assert.equal(merged.id, ids.websiteBilling);
    assert.equal(merged.received, rupees(2_10_000));
    const members = (await selectProjects(tx)).filter((p) => p.clientId === ids.client);
    assert.equal(members.length, 3);
    assert.ok(members.every((p) => p.billingId === merged.id && p.splitAmount === null));

    const newBillingId = newId();
    await separateProject(tx, {
      projectId: ids.website,
      newBillingId,
      projectAmount: rupees(1_00_000),
      groupAmount: rupees(3_00_000),
    });
    const after = await own();
    assert.equal(after.find((b) => b.id === newBillingId)?.received, 0);
    assert.equal(after.find((b) => b.id === merged.id)?.received, rupees(2_10_000));
  }),
);
