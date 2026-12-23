import assert from "node:assert/strict";
import { test } from "node:test";
import { changeExpensePage, changeLedger } from "../src/lib/ledger";
import { safePath } from "../src/lib/safe-path";
import type { Ledger, Movement } from "../src/lib/types";

const ledger: Ledger = {
  user: { name: "", email: "" },
  today: "2026-01-02",
  totals: { opening: 0, received: 60, spent: 12, toCollect: 40 },
  clients: [{ id: "c", name: "C", archived: false }],
  billings: [{ id: "b", clientId: "c", amount: 100, received: 60 }],
  projects: [
    { id: "p", clientId: "c", billingId: "b", name: "P", status: "active", splitAmount: null, archived: false, spent: 12 },
  ],
  movements: [],
};
const payment = (amount: number): Movement => ({
  kind: "payment",
  at: "2026-01-02T00:00:00Z",
  payment: { id: "m", billingId: "b", amount, receivedOn: "2026-01-02", note: "", addedBy: null },
});
const expense = (amount: number, projectId: string | null): Movement => ({
  kind: "expense",
  at: "2026-01-02T00:00:00Z",
  expense: { id: "e", projectId, amount, spentOn: "2026-01-02", description: "Fonts", category: "software", addedBy: null },
});

test("an unsaved payment changes the totals the way the server will", () => {
  const next = changeLedger(ledger, [{ before: null, after: payment(70) }]);
  assert.deepEqual(next.totals, { opening: 0, received: 130, spent: 12, toCollect: 0 });
  const undone = changeLedger(next, [{ before: payment(70), after: null }]);
  assert.deepEqual(undone.totals, ledger.totals);
});

test("moving an expense between projects moves its spend", () => {
  const next = changeLedger(ledger, [{ before: expense(12, "p"), after: expense(20, null) }]);
  assert.equal(next.projects[0].spent, 0);
  assert.equal(next.totals.spent, 20);
});

test("a filtered list only takes what matches", () => {
  const page = { filter: { search: "font", project: "general" as const }, rows: [], total: 0, count: 0, next: null, older: false };
  assert.equal(changeExpensePage(page, [{ before: null, after: expense(5, null) }]).total, 5);
  assert.equal(changeExpensePage(page, [{ before: null, after: expense(5, "p") }]).count, 0);
});

test("sign-in only returns to paths inside the app", () => {
  assert.equal(safePath("/projects?project=1"), "/projects?project=1");
  for (const bad of ["https://evil.test", "//evil.test", "/\\evil.test", "/\t/evil.test", "javascript:alert(1)", "/sign-in", "/api/x", null]) {
    assert.equal(safePath(bad), "/", String(bad));
  }
});
