import { currencyName, isPositive, normalizeCode, toNumber } from "../currency.ts";
import { request } from "../http.ts";
import type { Rate, RateSheet } from "../types.ts";

const text = (html: string) => html.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim();

/**
 * Parses the bank's table: Currency | Unit | Buying (<50) | Buying (≥50) | Selling.
 * Plain matching instead of an HTML parser keeps this within the Workers free plan's CPU limit.
 */
export function parseLaxmi(html: string): RateSheet {
  const rates: Rate[] = [];
  for (const [, row] of html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const cells = [...row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => text(m[1]));
    if (cells.length < 5) continue;
    const code = normalizeCode(cells[0]);
    const [unit, buySmall, buy, sell] = cells.slice(1, 5).map(toNumber);
    if (!code || !isPositive(buy) || !isPositive(sell) || rates.some((r) => r.code === code)) continue;
    rates.push({
      code,
      name: currencyName(code),
      unit: isPositive(unit) ? unit : 1,
      buy,
      ...(isPositive(buySmall) && buySmall !== buy ? { buySmallNotes: buySmall } : {}),
      sell,
    });
  }

  // e.g. <h5>As of 2026-12-11 09:23 AM</h5>. Without a date the rates can't be labelled, so never assume today.
  const publishedAt = html.match(/As of\s*(\d{4}-\d{2}-\d{2}(?:\s+\d{1,2}:\d{2}\s*[AP]M)?)/i)?.[1];
  if (!publishedAt) throw new Error("Page has no publication date");
  return { publishedAt, rates };
}

export async function fetchLaxmi(): Promise<RateSheet> {
  const response = await request("https://www.laxmisunrise.com/rates/forex/");
  return parseLaxmi(await response.text());
}
