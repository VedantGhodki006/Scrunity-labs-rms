import "server-only";
import { getDb } from "@/db";
import { todayInIndia } from "@/lib/dates";
import { isId } from "@/lib/id";
import type { ExpensePage, Ledger, Movement } from "@/lib/types";
import { requireUser } from "../require-user";
import {
  selectBillings,
  selectClients,
  selectExpensePage,
  selectMovements,
  selectProjectActivity,
  selectProjects,
  selectTotals,
} from "./sql";

export const MOVEMENT_COUNT = 8;
const ACTIVITY_COUNT = 100;

export async function getLedger(): Promise<Ledger> {
  const user = await requireUser();
  const db = getDb();
  const [totals, clients, billings, projects, movements] = await Promise.all([
    selectTotals(db),
    selectClients(db),
    selectBillings(db),
    selectProjects(db),
    selectMovements(db, MOVEMENT_COUNT),
  ]);
  return {
    user: { name: user.name, email: user.email },
    today: todayInIndia(),
    totals,
    clients,
    billings,
    projects,
    movements,
  };
}

type Params = Record<string, string | string[] | undefined>;
const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

export async function getProjectActivity(
  params: Params,
): Promise<{ projectId: string; movements: Movement[] } | null> {
  await requireUser();
  const projectId = first(params.project);
  if (!isId(projectId)) return null;
  return { projectId, movements: await selectProjectActivity(getDb(), projectId, ACTIVITY_COUNT) };
}

export async function getExpensePage(params: Params): Promise<ExpensePage> {
  await requireUser();
  const filter = first(params.filter);
  return selectExpensePage(
    getDb(),
    {
      search: (first(params.q) ?? "").trim().slice(0, 100),
      project: filter === "general" || isId(filter) ? filter : "all",
    },
    first(params.after),
  );
}
