import "./setup";
import { closeDb } from "../src/db";
import { MIN_PASSWORD_LENGTH } from "../src/lib/auth-options";
import { createAdminAuth } from "./admin-auth";
import { ask, askNewPassword, main } from "./terminal";

void main(async () => {
  const { internalAdapter, password } = await createAdminAuth().$context;
  const email = (await ask("Email: ")).toLowerCase();
  const found = await internalAdapter.findUserByEmail(email, { includeAccounts: true });
  if (!found) throw new Error("No one uses that email. To add them: npm run user:add");

  const hash = await password.hash(await askNewPassword(MIN_PASSWORD_LENGTH));
  await internalAdapter.updatePassword(found.user.id, hash);
  await internalAdapter.deleteUserSessions(found.user.id);
  console.log(`New password set for ${found.user.name}. They are signed out everywhere.`);
}, closeDb);
