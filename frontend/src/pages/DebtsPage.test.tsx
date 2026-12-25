import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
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

const list = (items: Debt[], total = "0.00", fields: Partial<DebtList> = {}): DebtList => ({
  items,
  total,
  filtered: false,
  has_debts: items.length > 0,
  ...fields,
});

function show(
  debts: (params: string) => Response | Promise<Response>,
  institutions = () => Response.json([]),
) {
  vi.stubGlobal("fetch", (url: string) =>
    Promise.resolve(url.startsWith("/api/debts") ? debts(url.split("?")[1] ?? "") : institutions()),
  );
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const refresh = () => act(() => client.refetchQueries({ queryKey: ["debts"] }));
  render(
    <QueryClientProvider client={client}>
      <DebtsPage />
    </QueryClientProvider>,
  );
  return refresh;
}

const color = (element: Element) => element.className.match(/bg-\S+/)?.[0];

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
  const expected = ["bg-banco", "bg-financiera", "bg-otro", "bg-vencida"];
  await rows();
  await vi.waitFor(() => {
    expect([...screen.getByTestId("franja").children].map(color)).toEqual(expected);
  });
  expect((await rows()).map((row) => color(row.children[0]))).toEqual(expected);
  const legend = screen.getByRole("list", { name: "Significado de los colores" });
  expect([...legend.children].map((li) => [li.textContent, color(li.children[0])])).toEqual([
    ["Bancos", "bg-banco"],
    ["Financieras", "bg-financiera"],
    ["Otros", "bg-otro"],
    ["Vencidas", "bg-vencida"],
  ]);
});

test("la lista se muestra aunque falle el catálogo", async () => {
  show(
    () => Response.json(list([debt({ creditor_id: "banco", creditor: "Nubank" })])),
    () => new Response(null, { status: 500 }),
  );
  const [row] = await rows();
  expect(row.textContent).toContain("Nubank");
  expect(color(row.children[0])).toBe("bg-sin-tipo");
});

test("la franja usa el saldo como proporción y los lectores de pantalla la omiten", async () => {
  show(() => Response.json(list([debt({}), debt({ id: "2", current_balance: "120.35" })])));
  await rows();
  const wall = screen.getByTestId("franja");
  expect([...wall.children].map((plane) => (plane as HTMLElement).style.flexGrow)).toEqual([
    "8500",
    "120.35",
  ]);
  expect(wall.getAttribute("aria-hidden")).toBe("true");
});

test("si falla una actualización, conserva las deudas y avisa", async () => {
  let up = true;
  const refresh = show(() =>
    up ? Response.json(list([debt({})])) : new Response(null, { status: 502 }),
  );
  await rows();
  expect(screen.queryByRole("alert")).toBeNull();
  up = false;
  await refresh();
  expect((await screen.findByRole("alert")).textContent).toContain("pueden no estar al día");
  expect(await rows()).toHaveLength(1);
  up = true;
  await refresh();
  await vi.waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
});

test("sin deudas muestra la bienvenida", async () => {
  show(() => Response.json(list([])));
  expect(screen.getByRole("status").textContent).toBe("Cargando tus deudas…");
  expect(await screen.findByText("Todavía no tienes deudas registradas")).toBeTruthy();
});

test("si la API falla, lo explica y permite reintentar", async () => {
  let answer: Response | Promise<Response> = new Response(null, { status: 502 });
  show(() => answer);
  expect((await screen.findByRole("alert")).textContent).toContain("No pudimos cargar tus deudas");
  let finish = (_: Response) => {};
  answer = new Promise((resolve) => (finish = resolve));
  const button = screen.getByRole("button", { name: "Reintentar" });
  button.focus();
  fireEvent.click(button);
  await vi.waitFor(() => expect(button.textContent).toBe("Reintentando…"));
  expect(document.activeElement).toBe(button);
  finish(Response.json(list([debt({})])));
  expect(await rows()).toHaveLength(1);
});

test("busca, filtra y ordena con la API, todo combinado", async () => {
  const asked: string[] = [];
  const all = [
    debt({ id: "1" }),
    debt({ id: "2", creditor: "mama", custom_creditor_name: "mama" }),
    debt({ id: "3", creditor: "Nubank", creditor_id: "banco", custom_creditor_name: null }),
  ];
  show((params) => {
    asked.push(params);
    return Response.json(
      params ? list([all[2]], "77.00", { filtered: true }) : list(all, "300.00"),
    );
  });
  await rows();
  const creditor = screen.getByRole("combobox", { name: "Acreedor" });
  expect([...creditor.children].map((option) => option.textContent)).toEqual([
    "Acreedor: todos",
    "Mamá",
    "Nubank",
  ]);
  fireEvent.change(creditor, { target: { value: "creditor_id=banco" } });
  fireEvent.click(screen.getByRole("button", { name: "Vencidas" }));
  fireEvent.change(screen.getByRole("combobox", { name: "Orden" }), {
    target: { value: "balance_desc" },
  });
  const search = screen.getByRole("searchbox", { name: "Buscar deudas" });
  for (const value of ["t", "ta", " tarjeta & más "])
    fireEvent.change(search, { target: { value } });

  await vi.waitFor(() =>
    expect(Object.fromEntries(new URLSearchParams(asked.at(-1)))).toEqual({
      creditor_id: "banco",
      search: "tarjeta & más",
      status: "overdue",
      sort: "balance_desc",
    }),
  );
  // Las teclas intermedias no consultan la API.
  expect(asked.some((params) => /search=ta?(&|$)/.test(params))).toBe(false);
  expect(await screen.findByText("Total de la deuda filtrada")).toBeTruthy();
  expect(screen.getByText("$77.00")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Vencidas" }).getAttribute("aria-pressed")).toBe(
    "true",
  );
});

test("sin coincidencias, lo dice y permite quitar los filtros", async () => {
  show((params) =>
    Response.json(
      params ? list([], "0.00", { filtered: true, has_debts: true }) : list([debt({})]),
    ),
  );
  await rows();
  fireEvent.click(screen.getByRole("button", { name: "Vencidas" }));
  expect(await screen.findByText("Ninguna deuda coincide")).toBeTruthy();
  expect(screen.getByText("Total de las deudas filtradas")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Quitar filtros" }));
  expect(await rows()).toHaveLength(1);
  expect(screen.getByText("Total de tus deudas")).toBeTruthy();
  expect(document.activeElement).toBe(screen.getByRole("searchbox"));
});

test("si falla un filtro, no muestra un total que no corresponde", async () => {
  show((params) =>
    params ? new Response(null, { status: 502 }) : Response.json(list([debt({})], "300.00")),
  );
  await rows();
  fireEvent.click(screen.getByRole("button", { name: "Vencidas" }));
  expect((await screen.findByRole("alert")).textContent).toContain("esta búsqueda");
  expect(screen.queryByText("$300.00")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Todas" }));
  expect(await screen.findByText("$300.00")).toBeTruthy();
  expect(screen.queryByRole("alert")).toBeNull();
});
