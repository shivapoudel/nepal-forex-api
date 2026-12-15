import { currencyName, isPositive, normalizeCode, toNumber } from "../currency.ts";
import { LOOKBACK_DAYS, recentNepalDates } from "../dates.ts";
import { request } from "../http.ts";
import type { Rate, RateSheet } from "../types.ts";

interface NmbBlock {
  effective_at?: string;
  rates?: Array<{
    code?: string;
    currency_name?: string;
    unit?: number | string;
    buying_below_50?: string | number;
    buying_above_50?: string | number;
    selling_rate?: string | number;
  }>;
}

/**
 * Extracts the JSON array that follows `"groupBlocks":` in NMB's React Server Components payload,
 * using bracket matching so nested arrays and strings with brackets don't cut it short.
 */
function extractGroupBlocks(payload: string): NmbBlock[] {
  const key = '"groupBlocks":';
  const start = payload.indexOf(key);
  if (start === -1) return [];
  const i = start + key.length;
  if (payload[i] !== "[") return [];

  let depth = 0;
  let inString = false;
  for (let j = i; j < payload.length; j++) {
    const ch = payload[j];
    if (inString) {
      if (ch === "\\") j++;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === "[" || ch === "{") depth++;
    else if (ch === "]" || ch === "}") {
      depth--;
      if (depth === 0) {
        try {
          const parsed = JSON.parse(payload.slice(i, j + 1));
          return Array.isArray(parsed) ? parsed : [];
        } catch {
          return [];
        }
      }
    }
  }
  return [];
}

function toRates(block: NmbBlock): Rate[] {
  const rates: Rate[] = [];
  for (const r of block.rates ?? []) {
    const code = normalizeCode(String(r.code ?? ""));
    const buy = toNumber(r.buying_above_50 ?? r.buying_below_50);
    const buySmall = toNumber(r.buying_below_50);
    const sell = toNumber(r.selling_rate);
    if (!code || !isPositive(buy) || !isPositive(sell)) continue;
    rates.push({
      code,
      name: currencyName(code),
      unit: Number(r.unit) || 1,
      buy,
      ...(isPositive(buySmall) && buySmall !== buy ? { buySmallNotes: buySmall } : {}),
      sell,
    });
  }
  return rates;
}

/**
 * NMB Bank embeds rates in its page payload, one page per date, and has none on Saturdays, holidays or before the
 * morning update. Walks back from today, one request at a time, to the newest day with rates.
 */
export async function fetchNmb(): Promise<RateSheet> {
  for (const date of recentNepalDates(LOOKBACK_DAYS)) {
    const response = await request(`https://www.nmb.com.np/en/forex?date=${date}`, { RSC: "1" });
    // Several blocks are published when rates change during the day; the latest one wins.
    const time = (b: NmbBlock) => Date.parse(b.effective_at ?? "") || 0;
    const [latest] = extractGroupBlocks(await response.text())
      .filter((b) => b.rates?.length)
      .sort((a, b) => time(b) - time(a));
    if (latest) return { publishedAt: latest.effective_at || date, rates: toRates(latest) };
  }
  throw new Error(`No rates published in the last ${LOOKBACK_DAYS} days`);
}
