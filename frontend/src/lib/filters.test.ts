import { expect, test } from "vitest";

import type { Debt } from "./debts";
import { creditorOptions, NO_FILTERS, toParams } from "./filters";

test("distingue una institución de alguien con el mismo nombre en «Otros»", () => {
  const debts = [
    { creditor: "Klar", creditor_id: null },
    { creditor: "Klar", creditor_id: "id-klar" },
    { creditor: "Ángel & hijos", creditor_id: null },
  ] as Debt[];
  expect(creditorOptions(debts).map((option) => option.label)).toEqual([
    "Ángel & hijos",
    "Klar",
    "Klar (Otros)",
  ]);
  const [angel] = creditorOptions(debts);
  expect(
    new URLSearchParams(toParams({ ...NO_FILTERS, creditor: angel.value })).get(
      "custom_creditor_name",
    ),
  ).toBe("Ángel & hijos");
});

test("sin filtros no envía parámetros", () => {
  expect(toParams({ ...NO_FILTERS, search: "   " })).toBe("");
});
