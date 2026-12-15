import type { Bank } from "../types.ts";
import { fetchNrb } from "./nrb.ts";

export const BANKS: Bank[] = [
  { id: "nrb", name: "Nepal Rastra Bank", sourceUrl: "https://www.nrb.org.np/forex/", fetch: fetchNrb },
];
