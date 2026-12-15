const NEPAL_DATE = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kathmandu",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Dashain and Tihar closures can run past a week, so two weeks always reaches a working day. */
export const LOOKBACK_DAYS = 14;

/** `YYYY-MM-DD` for the given instant, in Nepal time. */
export function nepalDate(date: Date = new Date()): string {
  return NEPAL_DATE.format(date);
}

/** Nepal dates from today going back `count` days: `[today, yesterday, …]`. */
export function recentNepalDates(count: number, from: Date = new Date()): string[] {
  return Array.from({ length: count }, (_, i) => nepalDate(new Date(from.getTime() - i * 86_400_000)));
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

/** Reads the day from `2026-12-11 09:23 AM` or `Dec 11, 2026 10:00 AM`. */
export function toDay(raw: string): string | undefined {
  const iso = raw.match(/\d{4}-\d{2}-\d{2}/);
  if (iso) return iso[0];
  const written = raw.match(/([A-Za-z]{3})[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})/);
  if (!written) return undefined;
  const month = MONTHS.indexOf(written[1].toLowerCase()) + 1;
  if (month === 0) return undefined;
  return `${written[3]}-${String(month).padStart(2, "0")}-${written[2].padStart(2, "0")}`;
}
