import { expect, test } from "vitest";

import type { Debt } from "./debts";
import { creditorOptions, NO_FILTERS, SORTS, toParams } from "./filters";

test("distingue una institución de alguien con el mismo nombre en «Otros»", () => {
  const debts = [
    { creditor: "Klar", creditor_id: null },
    { creditor: "Klar", creditor_id: "id-klar" },
  ] as Debt[];
  const options = creditorOptions(debts);
  expect(options.map((option) => option.label)).toEqual(["Klar", "Klar (Otros)"]);
  expect(options.map(({ value }) => toParams({ ...NO_FILTERS, creditor: value }, options))).toEqual(
    ["creditor_id=id-klar", "custom_creditor_name=Klar"],
  );
});

test.each(["Ángel & hijos", "Tía ❤️", "हिन्दी", "100% + #1"])(
  "envía «%s» tal como se escribió",
  (name) => {
    const options = creditorOptions([{ creditor: name, creditor_id: null }] as Debt[]);
    const params = new URLSearchParams(
      toParams({ ...NO_FILTERS, creditor: options[0].value }, options),
    );
    expect(params.get("custom_creditor_name")).toBe(name);
  },
);

test("sin filtros no envía parámetros", () => {
  expect(toParams({ ...NO_FILTERS, search: "   " })).toBe("");
});

test("cada orden dice lo que hace", () => {
  expect(SORTS).toEqual({
    default: "Orden inicial",
    balance_desc: "Mayor saldo",
    balance_asc: "Menor saldo",
    due_date_asc: "Vence antes",
    due_date_desc: "Vence después",
  });
});
