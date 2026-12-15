import { inNrbOrder } from "./currency.ts";
import { nepalDate, toDay } from "./dates.ts";
import type { Bank, BankFile } from "./types.ts";
import { validate } from "./validate.ts";

/** How long fetched rates are reused before the bank is asked again. Banks publish once or twice a day. */
const REFRESH_MS = 30 * 60_000;
/** After a failed fetch, wait this long before trying the bank again. */
const RETRY_MS = 60_000;

/** A bank's rates, and whether they are older rates kept because the latest fetch failed. */
export interface Loaded {
  file: BankFile;
  stale: boolean;
}

export type Loader = (bank: Bank) => Promise<Loaded>;

/** Thrown when a bank can't be read and there are no earlier rates to fall back on. */
export class RatesUnavailable extends Error {
  constructor(bank: Bank, options?: { cause?: unknown }) {
    const reason = options?.cause instanceof Error ? ` (${options.cause.message})` : "";
    super(`No rates available from ${bank.name} right now${reason}.`, options);
    this.name = "RatesUnavailable";
  }
}

/** Fetches a bank's current rates and checks them against the last good ones. Throws instead of returning bad data. */
export async function refresh(bank: Bank, previous: BankFile | undefined): Promise<BankFile> {
  const sheet = await bank.fetch();
  const date = toDay(sheet.publishedAt);
  if (!date) throw new Error(`Unreadable publication date "${sheet.publishedAt}"`);

  const file: BankFile = {
    bank: bank.id,
    name: bank.name,
    sourceUrl: bank.sourceUrl,
    base: "NPR",
    date,
    publishedAt: sheet.publishedAt,
    fetchedAt: new Date().toISOString(),
    rates: inNrbOrder(sheet.rates),
  };
  validate(file, previous, nepalDate());
  return file;
}

interface Entry {
  file?: BankFile;
  error?: unknown;
  nextCheck: number;
  pending?: Promise<void>;
}

/**
 * Loads rates live from the banks, reusing them for {@link REFRESH_MS}. Concurrent requests share one fetch.
 * When a fetch fails, the last good rates in this instance are served as stale; with none, it throws.
 */
export function createLoader(fetchFile: typeof refresh = refresh, now: () => number = Date.now): Loader {
  const cache = new Map<string, Entry>();

  return async (bank) => {
    let entry = cache.get(bank.id);
    if (!entry) cache.set(bank.id, (entry = { nextCheck: 0 }));

    if (now() >= entry.nextCheck) {
      const current = entry;
      current.pending ??= fetchFile(bank, current.file)
        .then(
          (file) => {
            current.file = file;
            current.error = undefined;
            current.nextCheck = now() + REFRESH_MS;
          },
          (error: unknown) => {
            current.error = error;
            current.nextCheck = now() + RETRY_MS;
            console.error(`${bank.id}: ${error instanceof Error ? error.message : String(error)}`);
          },
        )
        .finally(() => {
          current.pending = undefined;
        });
      await current.pending;
    }

    if (!entry.file) throw new RatesUnavailable(bank, { cause: entry.error });
    return { file: entry.file, stale: entry.error !== undefined };
  };
}
