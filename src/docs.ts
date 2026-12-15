import { BANKS } from "./banks/index.ts";

const NOTE =
  "Unofficial. NMB Bank and Laxmi Sunrise Bank rates are collected from their public websites; Nepal Rastra Bank rates come from its official API. Not affiliated with any bank. Rates are indicative.";

const rate = {
  type: "object",
  required: ["code", "name", "unit", "buy", "sell"],
  properties: {
    code: { type: "string", example: "USD" },
    name: { type: "string", example: "US Dollar" },
    unit: { type: "number", description: "Foreign units the rates are quoted for" },
    buy: { type: "number", description: "NPR the bank pays for `unit`" },
    buySmallNotes: { type: "number", description: "NPR paid for notes below 50, only when it differs" },
    sell: { type: "number", description: "NPR the bank charges for `unit`" },
  },
};

const meta = {
  type: "object",
  properties: {
    bank: { type: "string" },
    name: { type: "string" },
    sourceUrl: { type: "string" },
    base: { type: "string", enum: ["NPR"] },
    date: { type: "string", format: "date", description: "Day the rates apply to, in Nepal" },
    publishedAt: { type: "string", description: "Publication time exactly as the source gives it" },
    fetchedAt: { type: "string", format: "date-time", description: "Last successful refresh" },
    stale: { type: "boolean", description: "True when the latest fetch failed and earlier rates are served" },
  },
};

const bankSummary = {
  type: "object",
  properties: {
    id: { type: "string" },
    name: { type: "string" },
    sourceUrl: { type: "string" },
    date: { type: ["string", "null"], format: "date" },
    fetchedAt: { type: ["string", "null"], format: "date-time" },
    stale: { type: "boolean" },
  },
};

const object = (properties: object) => ({ type: "object", properties });
const content = (schema: object) => ({ content: { "application/json": { schema } } });
const error = (description: string) => ({
  description,
  ...content(object({ error: object({ code: { type: "string" }, message: { type: "string" } }) })),
});
const bankParam = { name: "bank", in: "path", required: true, schema: { type: "string", enum: BANKS.map((b) => b.id) } };
const currencyParam = { name: "currency", in: "path", required: true, schema: { type: "string", example: "USD" } };

export function openApi(origin: string): object {
  return {
    openapi: "3.1.0",
    info: { title: "Nepal Forex API", version: "1.0.0", description: NOTE },
    servers: [{ url: origin }],
    paths: {
      "/v1/banks": {
        get: {
          summary: "List banks",
          responses: { 200: { description: "Banks", ...content(object({ data: { type: "array", items: bankSummary } })) } },
        },
      },
      "/v1/rates": {
        get: {
          summary: "All rates of every bank",
          description: "Banks that can't be read are left out of `data` and listed in `errors`.",
          responses: {
            200: {
              description: "Rates per bank",
              ...content(
                object({
                  data: { type: "array", items: { ...meta, properties: { ...meta.properties, rates: { type: "array", items: rate } } } },
                  errors: { type: "array", items: object({ bank: { type: "string" }, code: { type: "string" }, message: { type: "string" } }) },
                }),
              ),
            },
            503: error("No bank could be read"),
          },
        },
      },
      "/v1/banks/{bank}/rates": {
        get: {
          summary: "All rates of a bank",
          parameters: [bankParam],
          responses: {
            200: { description: "Rates", ...content(object({ data: { type: "array", items: rate }, meta })) },
            404: error("Unknown bank"),
            503: error("Bank can't be read right now"),
          },
        },
      },
      "/v1/banks/{bank}/rates/{currency}": {
        get: {
          summary: "One currency's rate at a bank",
          parameters: [bankParam, currencyParam],
          responses: {
            200: { description: "Rate", ...content(object({ data: rate, meta })) },
            404: error("Unknown bank or currency"),
            503: error("Bank can't be read right now"),
          },
        },
      },
    },
  };
}

export function docsPage(origin: string): string {
  const link = (path: string) => `<a href="${path}"><code>${path}</code></a>`;
  return `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Nepal Forex API</title>
<style>
  :root { color-scheme: light dark; }
  body { font: 16px/1.6 system-ui, sans-serif; max-width: 44rem; margin: 3rem auto; padding: 0 1rem; }
  pre { padding: 1rem; overflow-x: auto; border: 1px solid #8885; border-radius: 6px; }
  td, th { text-align: left; padding: .4rem 1rem .4rem 0; vertical-align: top; }
</style>
<h1>Nepal Forex API</h1>
<p>Buy and sell exchange rates from Nepali banks, read live and cached for up to 30 minutes. No key needed.</p>
<pre>curl ${origin}/v1/banks/nmb/rates/USD</pre>
<h2>Endpoints</h2>
<table>
  <tr><td>${link("/v1/banks")}<td>Banks and how fresh their rates are
  <tr><td>${link("/v1/rates")}<td>Every bank, all currencies
  ${BANKS.map((b) => `<tr><td>${link(`/v1/banks/${b.id}/rates`)}<td>${b.name}, all currencies`).join("\n  ")}
  <tr><td>${link("/v1/banks/nmb/rates/USD")}<td>One currency
  <tr><td>${link("/openapi.json")}<td>OpenAPI 3.1 description
</table>
<h2>About the data</h2>
<p>${NOTE}</p>
<p>If a bank can't be read, its last good rates are served with <code>"stale": true</code> when available.</p>
<p><a href="https://github.com/shivapoudel/nepal-forex-api">Source code</a></p>
</html>`;
}
