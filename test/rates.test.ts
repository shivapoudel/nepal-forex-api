import assert from "node:assert/strict";
import { test } from "node:test";
import { createLoader, RatesUnavailable } from "../src/rates.ts";
import type { Bank, BankFile } from "../src/types.ts";

const file: BankFile = {
  bank: "nmb",
  name: "NMB",
  sourceUrl: "",
  base: "NPR",
  date: "2026-12-14",
  publishedAt: "Dec 14, 2026 10:00 AM",
  fetchedAt: "2026-12-14T05:00:00.000Z",
  rates: [{ code: "USD", name: "US Dollar", unit: 1, buy: 147.5, sell: 148.1 }],
};

const bank: Bank = { id: "nmb", name: "NMB", sourceUrl: "", fetch: async () => ({ publishedAt: "", rates: [] }) };

test("reuses rates, then keeps the last good ones when a fetch fails", async () => {
  let clock = 0;
  let calls = 0;
  let fail = false;
  const load = createLoader(
    async () => {
      calls++;
      if (fail) throw new Error("down");
      return file;
    },
    () => clock,
  );

  assert.deepEqual(await load(bank), { file, stale: false });
  await load(bank);
  assert.equal(calls, 1);

  clock += 31 * 60_000;
  fail = true;
  assert.deepEqual(await load(bank), { file, stale: true });
  assert.equal(calls, 2);

  clock += 61_000;
  fail = false;
  assert.deepEqual(await load(bank), { file, stale: false });
  assert.equal(calls, 3);
});

test("shares one fetch between concurrent requests and throws with nothing to serve", async () => {
  let calls = 0;
  const shared = createLoader(async () => {
    calls++;
    return file;
  });
  await Promise.all([shared(bank), shared(bank), shared(bank)]);
  assert.equal(calls, 1);

  const failing = createLoader(async () => {
    throw new Error("down");
  });
  await assert.rejects(failing(bank), (error) => error instanceof RatesUnavailable && /right now: down\.$/.test(error.message));
});
