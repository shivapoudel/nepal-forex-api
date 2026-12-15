import assert from "node:assert/strict";
import { test } from "node:test";
import { createApp } from "../src/routes.ts";
import { type Loaded, RatesUnavailable } from "../src/rates.ts";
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

/** An app whose banks answer from `loaded`; a bank missing from it can't be read. */
function app(loaded: Record<string, Loaded> = { nmb: { file, stale: false } }) {
  return createApp(async (bank: Bank) => {
    const value = loaded[bank.id];
    if (!value) throw new RatesUnavailable(bank);
    return value;
  });
}

async function call(path: string, loaded?: Record<string, Loaded>, method = "GET") {
  const response = await app(loaded).request(path, { method });
  const body = response.headers.get("Content-Type")?.includes("json") ? ((await response.json()) as any) : undefined;
  return { status: response.status, headers: response.headers, body };
}

test("serves all rates and a single currency", async () => {
  const all = await call("/v1/banks/nmb/rates");
  assert.equal(all.status, 200);
  assert.deepEqual(all.body.data, file.rates);
  assert.equal(all.body.meta.stale, false);
  assert.equal(all.body.meta.rates, undefined);
  assert.match(all.headers.get("Cache-Control") ?? "", /s-maxage=1800/);
  assert.equal(all.headers.get("Access-Control-Allow-Origin"), "*");
  assert.equal((await call("/v1/banks/nmb/rates/usd")).body.data.sell, 148.1);
});

test("caches stale rates briefly", async () => {
  const { body, headers } = await call("/v1/banks/nmb/rates", { nmb: { file, stale: true } });
  assert.equal(body.meta.stale, true);
  assert.equal(headers.get("Cache-Control"), "public, max-age=60, s-maxage=60");
});

test("lists every bank, marking unreadable ones", async () => {
  const { body } = await call("/v1/banks");
  assert.deepEqual(
    body.data.map((b: any) => [b.id, b.date, b.stale]),
    [
      ["nrb", null, true],
      ["nmb", "2026-12-14", false],
      ["laxmi", null, true],
    ],
  );
});

test("serves every bank's rates, with errors for the unreadable ones", async () => {
  const { status, body } = await call("/v1/rates");
  assert.equal(status, 200);
  assert.deepEqual(body.data.map((b: any) => b.bank), ["nmb"]);
  assert.deepEqual(body.data[0].rates, file.rates);
  assert.deepEqual(body.errors.map((e: any) => e.bank), ["nrb", "laxmi"]);
  assert.equal((await call("/v1/rates", {})).status, 503);
});

test("returns JSON errors", async () => {
  const code = async (...args: Parameters<typeof call>) => {
    const { status, body } = await call(...args);
    return `${status} ${body.error.code}`;
  };
  assert.equal(await code("/v1/banks/nope/rates"), "404 bank_not_found");
  assert.equal(await code("/v1/banks/nmb/rates/XYZ"), "404 currency_not_found");
  assert.equal(await code("/v1/banks/laxmi/rates"), "503 rates_unavailable");
  assert.equal(await code("/nope"), "404 not_found");
  assert.equal(await code("/v1/banks", undefined, "POST"), "405 method_not_allowed");
});

test("serves the docs page and OpenAPI description", async () => {
  const page = await app().request("/");
  assert.match(await page.text(), /\/v1\/banks\/laxmi\/rates/);
  const spec = await call("/openapi.json");
  assert.ok(spec.body.paths["/v1/rates"]);
});
