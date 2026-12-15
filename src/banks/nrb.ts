import { currencyName, isPositive, normalizeCode, toNumber } from "../currency.ts";
import { LOOKBACK_DAYS, recentNepalDates } from "../dates.ts";
import { request } from "../http.ts";
import type { RateSheet } from "../types.ts";

interface NrbResponse {
  data?: {
    payload?: Array<{
      date: string;
      rates?: Array<{ currency: { iso3: string; unit: number }; buy: string; sell: string }>;
    }> | null;
  };
}

/** Nepal Rastra Bank's official public API. Uses the newest day published in the lookback window. */
export async function fetchNrb(): Promise<RateSheet> {
  const dates = recentNepalDates(LOOKBACK_DAYS);
  const url = new URL("https://www.nrb.org.np/api/forex/v1/rates");
  url.searchParams.set("page", "1");
  url.searchParams.set("per_page", String(LOOKBACK_DAYS + 1));
  url.searchParams.set("from", dates[dates.length - 1]);
  url.searchParams.set("to", dates[0]);

  const response = await request(url.toString(), { Accept: "application/json" });
  const json = (await response.json()) as NrbResponse;
  const [latest] = (json.data?.payload ?? [])
    .filter((day) => day.rates?.length && day.date <= dates[0])
    .sort((a, b) => b.date.localeCompare(a.date));
  if (!latest?.rates) throw new Error(`No rates published in the last ${LOOKBACK_DAYS} days`);

  const rates = latest.rates
    .map((r) => {
      const code = normalizeCode(r.currency.iso3);
      return { code, name: currencyName(code || "XXX"), unit: r.currency.unit || 1, buy: toNumber(r.buy), sell: toNumber(r.sell) };
    })
    .filter((r) => r.code && isPositive(r.buy) && isPositive(r.sell));
  return { publishedAt: latest.date, rates };
}
