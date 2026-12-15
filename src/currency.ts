/** Nepal Rastra Bank's published order, used for every bank. */
const ORDER = "INR USD EUR GBP CHF AUD CAD SGD JPY CNY SAR QAR THB AED MYR KRW SEK DKK HKD KWD BHD OMR".split(" ");

const NAMES = new Intl.DisplayNames("en", { type: "currency" });

/** Sorts into NRB order; currencies NRB doesn't list keep their source order at the end. */
export function inNrbOrder<T extends { code: string }>(items: T[]): T[] {
  const rank = ({ code }: T) => (ORDER.includes(code) ? ORDER.indexOf(code) : ORDER.length);
  return [...items].sort((a, b) => rank(a) - rank(b));
}

/** `"JPY (10)"` → `"JPY"`; `""` when there is no ISO-like code. */
export function normalizeCode(raw: string): string {
  return raw.trim().toUpperCase().match(/^[A-Z]{3}/)?.[0] ?? "";
}

export function currencyName(code: string): string {
  return NAMES.of(code) ?? code;
}

/** Parses `"147.58"` or `"1,474.76"`; `NaN` for empty or invalid input. */
export function toNumber(value: unknown): number {
  if (typeof value === "number") return value;
  if (typeof value !== "string") return NaN;
  const cleaned = value.replace(/,/g, "").trim();
  return cleaned ? Number(cleaned) : NaN;
}

export function isPositive(value: number): boolean {
  return Number.isFinite(value) && value > 0;
}
