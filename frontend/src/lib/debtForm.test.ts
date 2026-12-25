import { expect, test } from "vitest";

import { ApiError } from "./api";
import type { Debt } from "./debts";
import { changes, findErrors, fromApi, OTHER, toBody, toForm } from "./debtForm";

const form = (fields = {}) => ({ ...toForm(), creditor: "banco", current_balance: "1", ...fields });

test.each([
  ["1234.50", "1234.50"],
  [" $1,234.50 ", "1234.50"],
  ["12,345,678", "12345678"],
  ["999999999999.99", "999999999999.99"],
])("el importe «%s» se envía como %s", (typed, sent) => {
  expect(findErrors(form({ current_balance: typed }))).toEqual({});
  expect(toBody(form({ current_balance: typed })).current_balance).toBe(sent);
});

test.each(["1,5", "1,23", "12,34.5", "mil", "1.2.3", ".", "1e5", "0,500", "1 5", "50%"])(
  "rechaza «%s»",
  (typed) => {
    expect(findErrors(form({ current_balance: typed })).current_balance).toContain("solo números");
  },
);

test("exige acreedor y saldo, y nada más", () => {
  expect(Object.keys(findErrors(toForm()))).toEqual(["creditor", "current_balance"]);
  expect(Object.keys(findErrors(form({ creditor: OTHER })))).toEqual(["custom_creditor_name"]);
  expect(findErrors(form())).toEqual({});
});

test("envía un solo acreedor, aunque antes se haya escrito otro", () => {
  const custom_creditor_name = " Mamá ";
  expect(toBody(form({ creditor: OTHER, custom_creditor_name }))).toMatchObject({
    creditor_id: null,
    custom_creditor_name: "Mamá",
  });
  expect(toBody(form({ custom_creditor_name }))).toMatchObject({
    creditor_id: "banco",
    custom_creditor_name: null,
  });
});

test("los datos opcionales vacíos se envían como null", () => {
  const { creditor_id, custom_creditor_name, current_balance, ...optional } = toBody(form());
  expect(Object.values(optional)).toEqual(Array(7).fill(null));
});

test("explica los errores de la API en su campo", () => {
  const fields = { creditor_id: "No está en el catálogo.", due_date: "La fecha no existe." };
  expect(fromApi(new ApiError(422, "", fields), true)).toEqual({
    creditor: "No está en el catálogo.",
    due_date: "La fecha no existe.",
  });
  const gone = new ApiError(404, "No se encontró la deuda.");
  expect(fromApi(gone, false)).toEqual({ form: "No se encontró la deuda." });
});

test.each([new TypeError("Failed to fetch"), new ApiError(502, "API 502")])(
  "ante «%s», no afirma que una deuda nueva no se guardó",
  (error) => {
    expect(fromApi(error, true).form).toContain("Revisa tu lista");
    expect(fromApi(error, false).form).toContain("Revisa que la API");
  },
);

const FULL: Debt = {
  id: "d1",
  status: "active",
  creditor: "Mamá",
  creditor_id: null,
  custom_creditor_name: "Mamá",
  current_balance: "1000.00",
  name: "Mudanza",
  description: "Dos\nrenglones",
  original_amount: "0.10",
  acquired_on: "2026-01-02",
  due_date: "2027-01-08",
  annual_rate_pct: "100.0000",
  notes: "Nota",
};

test("editar sin tocar nada no cambia nada", () => {
  expect(changes(FULL, toForm(FULL))).toEqual({});
  expect(Object.values(toForm(FULL))).not.toContain("");
});

test("editar envía solo lo que cambió", () => {
  expect(changes(FULL, { ...toForm(FULL), notes: "Otra" })).toEqual({ notes: "Otra" });
  expect(changes(FULL, { ...toForm(FULL), due_date: "" })).toEqual({ due_date: null });
  expect(changes(FULL, { ...toForm(FULL), creditor: "banco" })).toEqual({
    creditor_id: "banco",
    custom_creditor_name: null,
  });
});

test("tras un intento fallido, volver al valor anterior también se envía", () => {
  expect(changes(FULL, toForm(FULL), ["current_balance"])).toEqual({ current_balance: "1000.00" });
});

test.each(["0,500", "1,234", "45,5"])("la tasa «%s» se rechaza", (typed) => {
  expect(findErrors(form({ annual_rate_pct: typed })).annual_rate_pct).toContain("solo números");
});

test("la tasa admite el signo de porcentaje", () => {
  expect(toBody(form({ annual_rate_pct: " 45.5 % " })).annual_rate_pct).toBe("45.5");
});

test("rechaza un año de dos dígitos", () => {
  expect(findErrors(form({ due_date: "0027-08-01" })).due_date).toContain("cuatro dígitos");
});
