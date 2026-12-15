/** Exchange rate of one foreign currency against NPR, as published by a bank. */
export interface Rate {
  /** ISO 4217 code, e.g. `USD`. */
  code: string;
  name: string;
  /** Number of foreign units the rates are quoted for, e.g. 100 for INR at NRB. */
  unit: number;
  /** NPR the bank pays for `unit` foreign units (notes of 50 and above, or the standard rate). */
  buy: number;
  /** NPR the bank pays for notes below 50, when it publishes a different rate. */
  buySmallNotes?: number;
  /** NPR the bank charges for `unit` foreign units. */
  sell: number;
}

/** What a bank scraper returns. */
export interface RateSheet {
  /** Publication time exactly as the source gives it. */
  publishedAt: string;
  rates: Rate[];
}

export interface Bank {
  /** Used in URLs, e.g. `nmb` in `/v1/banks/nmb/rates`. */
  id: string;
  name: string;
  sourceUrl: string;
  fetch: () => Promise<RateSheet>;
}

/** A bank's rates, with where and when they were read. */
export interface BankFile {
  bank: string;
  name: string;
  sourceUrl: string;
  base: "NPR";
  /** `YYYY-MM-DD` the rates apply to, in Nepal. */
  date: string;
  publishedAt: string;
  /** ISO 8601 time of the last successful fetch. */
  fetchedAt: string;
  rates: Rate[];
}
