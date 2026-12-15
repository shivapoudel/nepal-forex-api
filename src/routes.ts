import { Hono } from "hono";
import type { Context } from "hono";
import { cors } from "hono/cors";
import { BANKS } from "./banks/index.ts";
import { docsPage, openApi } from "./docs.ts";
import { createLoader, type Loaded, type Loader, RatesUnavailable } from "./rates.ts";
import type { Bank } from "./types.ts";

/** Browsers may keep a response 5 minutes; Vercel's CDN keeps it 30 and serves it stale for up to a day while it refreshes. */
const CACHE_FRESH = "public, max-age=300, s-maxage=1800, stale-while-revalidate=86400";
/** Rates kept from before a failed fetch are cached briefly, so the CDN asks again soon. */
const CACHE_STALE = "public, max-age=60, s-maxage=60";

type ContentfulStatus = 400 | 404 | 405 | 500 | 503;

function failure(c: Context, status: ContentfulStatus, code: string, message: string) {
  c.header("Cache-Control", "no-store");
  return c.json({ error: { code, message } }, status);
}

function meta({ file, stale }: Loaded) {
  const { rates: _rates, ...details } = file;
  return { ...details, stale };
}

/** Loads every bank at once; one failing doesn't stop the others. */
async function loadAll(load: Loader) {
  const results = await Promise.allSettled(BANKS.map(load));
  return BANKS.map((bank, i) => ({ bank, result: results[i] }));
}

function findBank(id: string): Bank | undefined {
  return BANKS.find((bank) => bank.id === id);
}

export function createApp(load: Loader = createLoader()) {
  const app = new Hono();

  app.use(cors({ origin: "*", allowMethods: ["GET", "HEAD", "OPTIONS"] }));
  app.use(async (c, next) => {
    await next();
    c.header("X-Content-Type-Options", "nosniff");
  });

  app.get("/", (c) => c.html(docsPage(new URL(c.req.url).origin)));
  app.get("/openapi.json", (c) => c.json(openApi(new URL(c.req.url).origin)));

  app.get("/v1/banks", async (c) => {
    const all = await loadAll(load);
    const data = all.map(({ bank, result }) => {
      const loaded = result.status === "fulfilled" ? result.value : undefined;
      return {
        id: bank.id,
        name: bank.name,
        sourceUrl: bank.sourceUrl,
        date: loaded?.file.date ?? null,
        fetchedAt: loaded?.file.fetchedAt ?? null,
        stale: loaded ? loaded.stale : true,
      };
    });
    c.header("Cache-Control", data.some((bank) => bank.stale) ? CACHE_STALE : CACHE_FRESH);
    return c.json({ data });
  });

  app.get("/v1/rates", async (c) => {
    const all = await loadAll(load);
    const data = all.flatMap(({ result }) =>
      result.status === "fulfilled" ? [{ ...meta(result.value), rates: result.value.file.rates }] : [],
    );
    const errors = all.flatMap(({ bank, result }) =>
      result.status === "rejected" ? [{ bank: bank.id, code: "rates_unavailable", message: unavailable(result.reason) }] : [],
    );
    if (data.length === 0) return failure(c, 503, "rates_unavailable", "No bank could be read right now.");
    c.header("Cache-Control", errors.length > 0 || data.some((bank) => bank.stale) ? CACHE_STALE : CACHE_FRESH);
    return c.json(errors.length > 0 ? { data, errors } : { data });
  });

  app.get("/v1/banks/:bank/rates/:currency?", async (c) => {
    const bank = findBank(c.req.param("bank"));
    if (!bank) {
      return failure(c, 404, "bank_not_found", `Unknown bank. Use one of: ${BANKS.map((b) => b.id).join(", ")}.`);
    }

    let loaded: Loaded;
    try {
      loaded = await load(bank);
    } catch (error) {
      if (!(error instanceof RatesUnavailable)) throw error;
      c.header("Retry-After", "60");
      return failure(c, 503, "rates_unavailable", error.message);
    }

    const currency = c.req.param("currency");
    let data: unknown = loaded.file.rates;
    if (currency !== undefined) {
      data = loaded.file.rates.find((r) => r.code === currency.toUpperCase());
      if (!data) return failure(c, 404, "currency_not_found", "This bank has no rate for that currency.");
    }
    c.header("Cache-Control", loaded.stale ? CACHE_STALE : CACHE_FRESH);
    return c.json({ data, meta: meta(loaded) });
  });

  app.on(["POST", "PUT", "PATCH", "DELETE"], "*", (c) => {
    c.header("Allow", "GET, HEAD, OPTIONS");
    return failure(c, 405, "method_not_allowed", "Only GET is supported.");
  });

  app.notFound((c) => failure(c, 404, "not_found", "No such endpoint. See / for the documentation."));

  app.onError((error, c) => {
    console.error(error);
    return failure(c, 500, "internal_error", "Something went wrong.");
  });

  return app;
}

function unavailable(reason: unknown): string {
  return reason instanceof Error ? reason.message : "Rates unavailable.";
}
