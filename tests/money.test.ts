import assert from "node:assert/strict";
import { test } from "node:test";
import {
  formatAmountInput,
  formatMoney,
  formatSigned,
  MAX_AMOUNT,
  parseAmount,
  splitEqually,
} from "../src/lib/money";

const paise = (input: string, options = {}) => {
  const result = parseAmount(input, options);
  return result.ok ? result.paise : result.error;
};

test("reads plain, grouped and shorthand amounts", () => {
  assert.equal(paise("2500"), 2_500_00);
  assert.equal(paise("₹1,50,000"), 1_50_000_00);
  assert.equal(paise("50k"), 50_000_00);
  assert.equal(paise("1.5L"), 1_50_000_00);
  assert.equal(paise("1.5 lakh"), 1_50_000_00);
  assert.equal(paise("2cr"), 2_00_00_000_00);
  assert.equal(paise(".5k"), 500_00);
  assert.equal(paise("007"), 7_00);
});

test("keeps paise exact, where floats would drift", () => {
  assert.equal(paise("0.29"), 29);
  assert.equal(paise("1.1"), 110);
  assert.equal(paise("4.35"), 435);
  assert.equal(paise("1.00500"), "Use at most two decimal places.");
  assert.equal(paise("1.23456k"), 1_234_56);
});

test("refuses what it can't read", () => {
  for (const input of ["", "abc", "1.2.3", "5x", ".", "k", "-5", "0", "1e5"]) {
    assert.equal(typeof paise(input), "string", input);
  }
  assert.equal(paise("0", { allowZero: true }), 0);
  assert.equal(paise("-5k", { allowNegative: true }), -5_000_00);
});

test("accepts up to ₹99,99,99,999", () => {
  assert.equal(paise("99,99,99,999"), MAX_AMOUNT);
  assert.equal(typeof paise("100cr"), "string");
  assert.equal(typeof paise("9".repeat(40)), "string");
});

test("formats the Indian way", () => {
  assert.equal(formatMoney(MAX_AMOUNT), "₹99,99,99,999");
  assert.equal(formatMoney(-1_65_000_00), "−₹1,65,000");
  assert.equal(formatMoney(100_05), "₹100.05");
  assert.equal(formatSigned(2_500_00, "in"), "+₹2,500");
  assert.equal(formatSigned(2_500_00, "out"), "−₹2,500");
});

test("groups while typing", () => {
  assert.equal(formatAmountInput("150000"), "1,50,000");
  assert.equal(formatAmountInput("1,50,0000"), "15,00,000");
  assert.equal(formatAmountInput("1.5L"), "1.5L");
  assert.equal(formatAmountInput("2500."), "2,500.");
});

test("equal shares always add up", () => {
  assert.deepEqual(splitEqually(3_00_000_00, 2), [1_50_000_00, 1_50_000_00]);
  for (const [total, parts] of [[100_00, 3], [1, 2], [99_99, 7], [0, 2]]) {
    assert.equal(splitEqually(total, parts).reduce((a, b) => a + b, 0), total);
  }
});
