import "server-only";
import { revalidatePath } from "next/cache";
import type { z } from "zod";
import { getDb, type Tx } from "@/db";
import type { ActionResult } from "@/lib/validation";
import { UserError } from "../errors";
import { requireUser, SignedOutError } from "../require-user";

type Done = { sharesCleared?: boolean } | void;

/** Every write goes through here: check the session, validate, run in one transaction, refresh the screen. */
export async function run<Schema extends z.ZodType>(
  schema: Schema,
  input: unknown,
  write: (tx: Tx, data: z.output<Schema>, userId: string) => Promise<Done>,
): Promise<ActionResult> {
  try {
    const user = await requireUser("throw");
    const parsed = schema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the details and try again." };
    }
    const done = await getDb().transaction((tx) => write(tx, parsed.data, user.id));
    revalidatePath("/", "layout");
    return { ok: true, ...(done ?? {}) };
  } catch (error) {
    if (error instanceof SignedOutError || error instanceof UserError) {
      return { ok: false, error: error.message };
    }
    console.error("Write failed:", error);
    return { ok: false, error: "The database didn't respond. Check your connection and try again." };
  }
}
