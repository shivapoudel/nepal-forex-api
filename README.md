# Nepal Forex API

Buy and sell exchange rates from Nepali banks, as a [Hono](https://hono.dev) API on Vercel. No key needed.

> Unofficial. Not affiliated with any bank. Rates are indicative; confirm with the bank before a transaction.

## Endpoints

| Path | Contents |
| --- | --- |
| `/` | Documentation page |
| `/openapi.json` | OpenAPI 3.1 description |
| `/v1/banks` | Available banks and the date of their rates |
| `/v1/rates` | Every bank's rates in one response |
| `/v1/banks/{bank}/rates` | One bank's rates: `nrb`, `nmb` or `laxmi` |
| `/v1/banks/{bank}/rates/{currency}` | One currency at one bank, e.g. `/v1/banks/nmb/rates/USD` |

| Bank | Source |
| --- | --- |
| Nepal Rastra Bank | [Official public API](https://www.nrb.org.np/api-docs-v1) |
| NMB Bank | Collected from the [bank's website](https://www.nmb.com.np/en/forex) |
| Laxmi Sunrise Bank | Collected from the [bank's website](https://www.laxmisunrise.com/rates/forex/) |

Responses are `{ "data": …, "meta": … }`; errors are `{ "error": { "code", "message" } }`.

## Response

| Field | Meaning |
| --- | --- |
| `meta.date` | Day the rates apply to, in Nepal (`YYYY-MM-DD`) |
| `meta.publishedAt` | Publication time exactly as the source gives it |
| `meta.fetchedAt` | When the rates were read from the bank (ISO 8601, UTC) |
| `meta.stale` | `true` when the latest read failed and earlier rates are served |
| `rates[].unit` | Number of foreign units the rates are quoted for |
| `rates[].buy` | NPR the bank pays for `unit` (notes of 50 and above, or the standard rate) |
| `rates[].buySmallNotes` | NPR the bank pays for notes below 50, only when it differs |
| `rates[].sell` | NPR the bank charges for `unit` |

## Freshness

Banks are read live. Each server instance reuses a bank's rates for 30 minutes, and Vercel's CDN caches responses for
30 minutes, serving the previous response while it refreshes. New rates are checked before they are served: too few
currencies, a missing USD rate, buy above sell, a future date or a move of more than 25% are rejected.

## Development

```bash
pnpm install
pnpm dev
pnpm test
pnpm typecheck
```

Needs Node 24 or later. `pnpm dev` serves the API on <http://localhost:3000>.

## Deploy

Import the repository in Vercel. It detects the Hono app exported from `src/index.ts`. `vercel.json` runs the function
in Mumbai (`bom1`), the region closest to Nepal.

NMB Bank's server doesn't accept connections from Vercel, so on Vercel `nmb` answers `503 rates_unavailable`. It works
when the API runs in Nepal, e.g. with `pnpm dev`.
