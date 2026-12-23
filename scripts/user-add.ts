import "./setup";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { closeDb, getDb } from "../src/db";
import { user } from "../src/db/auth-schema";
import { MIN_PASSWORD_LENGTH } from "../src/lib/auth-options";
import { createAdminAuth } from "./admin-auth";
import { ask, askNewPassword, main } from "./terminal";

void main(async () => {
  const auth = createAdminAuth();
  const name = await ask("Name: ");
  if (!name) throw new Error("Enter a name.");
  const email = (await ask("Email: ")).toLowerCase();
  if (!z.email().safeParse(email).success) throw new Error("That doesn't look like an email address.");
  const [existing] = await getDb().select({ id: user.id }).from(user).where(eq(user.email, email));
  if (existing) {
    throw new Error("Someone already uses that email. To change their password: npm run user:reset-password");
  }
  const password = await askNewPassword(MIN_PASSWORD_LENGTH);
  await auth.api.signUpEmail({ body: { name, email, password } });
  console.log(`Added ${name}. They can sign in now.`);
}, closeDb);
