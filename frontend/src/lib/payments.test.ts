import { expect, test, vi } from "vitest";

import { ApiError } from "./api";
import {
  findPaymentErrors,
  newRequestId,
  paymentErrorsFromApi,
  todayInMexico,
  toPaymentBody,
} from "./payments";

const form = { amount: "$1,500.50", paid_on: "2026-12-20", notes: " " };

test("envía el importe como texto y la nota vacía como null", () => {
  expect(findPaymentErrors(form)).toEqual({});
  expect(toPaymentBody(form, "x")).toEqual({
    request_id: "x",
    amount: "1500.50",
    paid_on: "2026-12-20",
    notes: null,
  });
});

test("señala lo que falta o no se entiende", () => {
  expect(Object.keys(findPaymentErrors({ amount: " ", paid_on: "", notes: "" }))).toEqual([
    "amount",
    "paid_on",
  ]);
  expect(findPaymentErrors({ ...form, amount: "1,5" }).amount).toContain("solo números");
  expect(findPaymentErrors({ ...form, paid_on: "0026-12-20" }).paid_on).toContain("cuatro dígitos");
});

test("hoy es la fecha de Ciudad de México, aunque en UTC ya sea mañana", () => {
  expect(todayInMexico(new Date("2026-12-25T05:59:00Z"))).toBe("2026-12-24");
  expect(todayInMexico(new Date("2026-12-25T06:00:00Z"))).toBe("2026-12-25");
});

test("genera identificadores distintos sin crypto.randomUUID", () => {
  vi.stubGlobal("crypto", { getRandomValues: crypto.getRandomValues.bind(crypto) });
  const ids = [newRequestId(), newRequestId()];
  vi.unstubAllGlobals();
  for (const id of ids) {
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  }
  expect(ids[0]).not.toBe(ids[1]);
});

test("explica los errores de la API", () => {
  expect(paymentErrorsFromApi(new ApiError(422, "", { amount: "No puede" }))).toEqual({
    amount: "No puede",
  });
  expect(paymentErrorsFromApi(new ApiError(409, "Ya está liquidada."))).toEqual({
    form: "Ya está liquidada.",
  });
  expect(paymentErrorsFromApi(new TypeError("red")).form).toContain("no se registrará dos veces");
});
