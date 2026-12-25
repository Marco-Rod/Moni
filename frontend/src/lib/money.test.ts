import { expect, test } from "vitest";

import { formatMoney } from "./money";

test("no pierde centavos en importes enormes", () => {
  expect(formatMoney("99999999999999.99")).toBe("$99,999,999,999,999.99");
});
