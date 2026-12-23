import assert from "node:assert/strict";
import { test } from "node:test";
import { safePath } from "../src/lib/safe-path";
import { checkSignUpCode } from "../src/server/check-sign-up-code";

test("sign-up is closed when no code is set", () => {
  for (const unset of [undefined, "", "  "]) {
    assert.equal(checkSignUpCode("", unset), "SIGN_UP_CLOSED");
    assert.equal(checkSignUpCode("anything", unset), "SIGN_UP_CLOSED");
  }
});

test("only the team code is accepted", () => {
  for (const wrong of [null, undefined, "", "team", "TEAM-CODE", "%E0%A4%A"]) {
    assert.equal(checkSignUpCode(wrong, "team-code"), "WRONG_SIGN_UP_CODE");
  }
  assert.equal(checkSignUpCode(" team-code ", "team-code"), null);
  assert.equal(checkSignUpCode(encodeURIComponent("पैसा 100%"), "पैसा 100%"), null);
});

test("signing up never leads back to an auth page", () => {
  assert.equal(safePath("/sign-up"), "/");
  assert.equal(safePath("/sign-in?next=/"), "/");
  assert.equal(safePath("/projects?project=1"), "/projects?project=1");
});
