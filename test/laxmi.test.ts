import assert from "node:assert/strict";
import { test } from "node:test";
import { parseLaxmi } from "../src/banks/laxmi.ts";

test("parses the Laxmi Sunrise table", () => {
  const row = "<tr class='x'><td><b>USD</b></td><td>1</td><td>146.56</td><td>147.30</td><td>147.90</td></tr>";
  const sheet = parseLaxmi(`<h5>As of 2026-12-14 09:24 AM</h5><table><tbody>${row}</tbody></table>`);
  assert.equal(sheet.publishedAt, "2026-12-14 09:24 AM");
  assert.deepEqual(sheet.rates, [{ code: "USD", name: "US Dollar", unit: 1, buy: 147.3, buySmallNotes: 146.56, sell: 147.9 }]);
  assert.throws(() => parseLaxmi(row), /publication date/);
});
