import { sql } from "drizzle-orm";
import type { Tx } from "../src/db";
import { billings, clients, expenses, payments, projects, settings, user } from "../src/db/schema";
import { todayInIndia } from "../src/lib/dates";
import { newId } from "../src/lib/id";

const rupees = (value: number) => value * 100;

export async function hasData(tx: Tx): Promise<boolean> {
  const result = await tx.execute<{ found: boolean }>(sql`
    select exists (select 1 from ${clients}) or exists (select 1 from ${expenses})
      or exists (select 1 from ${payments}) or exists (select 1 from ${settings}) as found
  `);
  return result.rows[0].found;
}

/** The sample client from the acceptance check. The totals test uses it too. */
export async function insertSampleData(tx: Tx) {
  const today = todayInIndia();
  const ids = {
    client: newId(),
    websiteBilling: newId(),
    clubbedBilling: newId(),
    website: newId(),
    app: newId(),
    dashboard: newId(),
  };
  const [someone] = await tx.select({ id: user.id }).from(user).orderBy(user.createdAt).limit(1);
  const createdBy = someone?.id ?? null;

  await tx.insert(settings).values({ openingBalance: rupees(25_000) }).onConflictDoNothing();
  await tx.insert(clients).values({ id: ids.client, name: "Sample Client" });
  await tx.insert(billings).values([
    { id: ids.websiteBilling, clientId: ids.client, amount: rupees(100_000) },
    { id: ids.clubbedBilling, clientId: ids.client, amount: rupees(300_000) },
  ]);
  await tx.insert(projects).values([
    { id: ids.website, clientId: ids.client, billingId: ids.websiteBilling, name: "Website" },
    { id: ids.app, clientId: ids.client, billingId: ids.clubbedBilling, name: "App" },
    { id: ids.dashboard, clientId: ids.client, billingId: ids.clubbedBilling, name: "Dashboard" },
  ]);
  await tx.insert(payments).values([
    { id: newId(), billingId: ids.websiteBilling, amount: rupees(60_000), receivedOn: today, createdBy },
    { id: newId(), billingId: ids.clubbedBilling, amount: rupees(150_000), receivedOn: today, createdBy },
  ]);
  const spend = { spentOn: today, createdBy };
  await tx.insert(expenses).values([
    { ...spend, id: newId(), projectId: ids.website, amount: rupees(12_000), description: "Design", category: "people" },
    { ...spend, id: newId(), projectId: ids.app, amount: rupees(40_000), description: "App development", category: "people" },
    { ...spend, id: newId(), projectId: ids.dashboard, amount: rupees(10_000), description: "Hosting", category: "ai_hosting" },
    { ...spend, id: newId(), projectId: null, amount: rupees(8_000), description: "Office rent", category: "office" },
  ]);
  return ids;
}
