import { expect, test } from "vitest";

import { ApiError } from "./api";
import { findErrors, fromApi, OTHER, toBody, toForm } from "./debtForm";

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

test.each(["1,5", "1,23", "12,34.5", "mil", "1.2.3", ".", "1e5"])("rechaza «%s»", (typed) => {
  expect(findErrors(form({ current_balance: typed })).current_balance).toContain("solo números");
});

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
  expect(fromApi(new ApiError(422, "", fields))).toEqual({
    creditor: "No está en el catálogo.",
    due_date: "La fecha no existe.",
  });
  expect(fromApi(new ApiError(404, "No se encontró la deuda.")).form).toBe(
    "No se encontró la deuda.",
  );
  expect(fromApi(new TypeError("Failed to fetch")).form).toContain("Revisa que la API");
  expect(fromApi(new ApiError(502, "API 502")).form).toContain("Revisa que la API");
});
