import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import type { Debt, DebtList } from "../lib/debts";
import { DebtsPage } from "./DebtsPage";

const debt = (fields: Partial<Debt>): Debt => ({
  id: "1",
  status: "active",
  creditor: "Mamá",
  creditor_id: null,
  custom_creditor_name: "Mamá",
  current_balance: "8500.00",
  name: null,
  description: null,
  original_amount: null,
  acquired_on: null,
  due_date: null,
  annual_rate_pct: null,
  notes: null,
  ...fields,
});

const list = (items: Debt[], total = "0.00"): DebtList => ({
  items,
  total,
  filtered: false,
  has_debts: items.length > 0,
});

function show(debts: () => Response, institutions = () => Response.json([])) {
  vi.stubGlobal("fetch", (url: string) =>
    Promise.resolve(url === "/api/debts" ? debts() : institutions()),
  );
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <DebtsPage />
    </QueryClientProvider>,
  );
}

const rows = async () =>
  within(await screen.findByRole("list", { name: "Deudas" })).getAllByRole("listitem");

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test("muestra las deudas en el orden de la API y el total que calculó el backend", async () => {
  // El total no coincide con la suma a propósito: el frontend no debe recalcularlo.
  show(() =>
    Response.json(
      list(
        [
          debt({ id: "1" }),
          debt({ id: "2", creditor: "Nubank", name: "Tarjeta", due_date: "2027-01-08" }),
          debt({ id: "3", creditor: "Beto", status: "overdue", due_date: "2026-12-20" }),
        ],
        "123456.70",
      ),
    ),
  );
  const [first, second, third] = await rows();
  expect(first.textContent).toBe("Mamá$8,500.00Sin fecha límite");
  expect(second.textContent).toBe("NubankTarjeta$8,500.00Vence el 8 ene 2027");
  expect(third.textContent).toBe("BetoVencida$8,500.00Venció el 20 dic 2026");
  expect(screen.getByText("$123,456.70")).toBeTruthy();
});

test("el color indica el tipo de acreedor, y vencida pesa más", async () => {
  show(
    () =>
      Response.json(
        list([
          debt({ id: "1", creditor_id: "banco" }),
          debt({ id: "2", creditor_id: "financiera" }),
          debt({ id: "3" }),
          debt({ id: "4", creditor_id: "banco", status: "overdue", due_date: "2026-12-20" }),
        ]),
      ),
    () =>
      Response.json([
        { id: "banco", code: "b", name: "B", kind: "bank" },
        { id: "financiera", code: "f", name: "F", kind: "financial" },
      ]),
  );
  await rows();
  await vi.waitFor(() => {
    const colors = [...screen.getByTestId("franja").children].map(
      (plane) => plane.className.match(/bg-\S+/)?.[0],
    );
    expect(colors).toEqual(["bg-banco", "bg-financiera", "bg-otro", "bg-vencida"]);
  });
});

test("la lista se muestra aunque falle el catálogo", async () => {
  show(
    () => Response.json(list([debt({ creditor_id: "banco", creditor: "Nubank" })])),
    () => new Response(null, { status: 500 }),
  );
  expect((await rows())[0].textContent).toContain("Nubank");
});

test("sin deudas muestra la bienvenida", async () => {
  show(() => Response.json(list([])));
  expect(await screen.findByText("Todavía no tienes deudas registradas")).toBeTruthy();
});

test("si la API falla, lo explica y permite reintentar", async () => {
  let up = false;
  show(() => (up ? Response.json(list([debt({})])) : new Response(null, { status: 502 })));
  expect((await screen.findByRole("alert")).textContent).toContain("No pudimos cargar tus deudas");
  up = true;
  fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
  expect(await rows()).toHaveLength(1);
});
