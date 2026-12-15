import type { BankFile } from "./types.ts";

const MIN_CURRENCIES = 10;
/** A bigger move than this between two sheets is far likelier to be a parsing error than a real change. */
const MAX_CHANGE = 0.25;

/** Throws when freshly scraped rates look wrong, so they never replace the last good rates. */
export function validate(next: BankFile, previous: BankFile | undefined, today: string): void {
  if (next.rates.length < MIN_CURRENCIES) throw new Error(`Only ${next.rates.length} currencies found`);
  if (!next.rates.some((r) => r.code === "USD")) throw new Error("USD is missing");
  if (next.date > today) throw new Error(`Rate date ${next.date} is in the future`);
  if (previous && next.date < previous.date) {
    throw new Error(`Rate date ${next.date} is older than the previous ${previous.date}`);
  }

  for (const rate of next.rates) {
    if (rate.buy > rate.sell) throw new Error(`${rate.code} buy ${rate.buy} is above sell ${rate.sell}`);
    const before = previous?.rates.find((r) => r.code === rate.code);
    if (!before) continue;
    const change = Math.abs(rate.sell / rate.unit / (before.sell / before.unit) - 1);
    if (change > MAX_CHANGE) throw new Error(`${rate.code} sell moved ${Math.round(change * 100)}%`);
  }
}
