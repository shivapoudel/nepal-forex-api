import assert from "node:assert/strict";
import { test } from "node:test";
import { toDay } from "../src/dates.ts";
import type { BankFile } from "../src/types.ts";
import { validate } from "../src/validate.ts";

const CODES = ["USD", "EUR", "GBP", "CHF", "AUD", "CAD", "SGD", "JPY", "CNY", "SAR"];
const TODAY = "2026-12-15";

function file(changes: Partial<BankFile> = {}): BankFile {
  return {
    bank: "x",
    name: "X",
    sourceUrl: "",
    base: "NPR",
    date: "2026-12-14",
    publishedAt: "2026-12-14",
    fetchedAt: "",
    rates: CODES.map((code) => ({ code, name: code, unit: 1, buy: 100, sell: 101 })),
    ...changes,
  };
}

test("accepts a normal sheet", () => {
  validate(file(), undefined, TODAY);
  validate(file(), file({ date: "2026-12-13" }), TODAY);
});

test("rejects bad sheets", () => {
  const rates = file().rates;
  assert.throws(() => validate(file({ rates: rates.slice(0, 3) }), undefined, TODAY), /Only 3/);
  assert.throws(() => validate(file({ rates: rates.map((r) => ({ ...r, buy: 102 })) }), undefined, TODAY), /above sell/);
  assert.throws(() => validate(file({ date: "2026-12-16" }), undefined, TODAY), /future/);
  assert.throws(() => validate(file({ date: "2026-12-10" }), file(), TODAY), /older/);
  assert.throws(() => validate(file({ rates: rates.map((r) => ({ ...r, buy: 10, sell: 10.1 })) }), file(), TODAY), /moved/);
});

test("compares per unit, so a changed unit is not a price move", () => {
  const rates = file().rates.map((r) => ({ ...r, unit: 10, buy: 1000, sell: 1010 }));
  validate(file({ rates }), file(), TODAY);
});

test("reads both publication date formats", () => {
  assert.equal(toDay("2026-12-11 09:23 AM"), "2026-12-11");
  assert.equal(toDay("Dec 1, 2026 10:00 AM"), "2026-12-01");
  assert.equal(toDay("soon"), undefined);
});
