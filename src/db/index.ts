import "server-only";
import { neonConfig, Pool } from "@neondatabase/serverless";
import { drizzle, type NeonDatabase } from "drizzle-orm/neon-serverless";
import ws from "ws";
import { requireEnv } from "@/lib/env";
import * as schema from "./schema";

if (typeof WebSocket === "undefined") neonConfig.webSocketConstructor = ws;

export type Db = NeonDatabase<typeof schema>;
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
/** Anything that can run a query: the database itself or an open transaction. */
export type Executor = Db | Tx;

const store = globalThis as unknown as { __rmsDb?: { db: Db; pool: Pool } };

function connect() {
  const pool = new Pool({ connectionString: requireEnv("DATABASE_URL"), max: 5 });
  // Neon closes idle connections when it pauses. Without a listener that would crash the process.
  pool.on("error", (error: Error) => console.error("Idle database connection closed:", error.message));
  return { pool, db: drizzle(pool, { schema }) };
}

/** Opened on first use, so building the app never touches the database. */
export function getDb(): Db {
  store.__rmsDb ??= connect();
  return store.__rmsDb.db;
}

/** For scripts and tests, which have to exit. */
export async function closeDb() {
  await store.__rmsDb?.pool.end();
  store.__rmsDb = undefined;
}
