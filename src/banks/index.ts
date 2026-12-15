import type { Bank } from "../types.ts";
import { fetchNmb } from "./nmb.ts";
import { fetchNrb } from "./nrb.ts";

export const BANKS: Bank[] = [
  { id: "nrb", name: "Nepal Rastra Bank", sourceUrl: "https://www.nrb.org.np/forex/", fetch: fetchNrb },
  { id: "nmb", name: "NMB Bank Limited", sourceUrl: "https://www.nmb.com.np/en/forex", fetch: fetchNmb },
];
