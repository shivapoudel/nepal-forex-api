import type { Bank } from "../types.ts";
import { fetchLaxmi } from "./laxmi.ts";
import { fetchNmb } from "./nmb.ts";
import { fetchNrb } from "./nrb.ts";

export const BANKS: Bank[] = [
  { id: "nrb", name: "Nepal Rastra Bank", sourceUrl: "https://www.nrb.org.np/forex/", fetch: fetchNrb },
  { id: "nmb", name: "NMB Bank Limited", sourceUrl: "https://www.nmb.com.np/en/forex", fetch: fetchNmb },
  { id: "laxmi", name: "Laxmi Sunrise Bank", sourceUrl: "https://www.laxmisunrise.com/rates/forex/", fetch: fetchLaxmi },
];
