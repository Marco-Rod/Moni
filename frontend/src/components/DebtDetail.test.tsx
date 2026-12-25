import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import type { Debt } from "../lib/debts";
import { DebtsPage } from "../pages/DebtsPage";

beforeEach(() => {
  // jsdom no implementa los diálogos modales.
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const DEBT: Debt = {
  id: "d1",
  status: "active",
  creditor: "Mamá",
  creditor_id: null,
  custom_creditor_name: "Mamá",
  current_balance: "2000.00",
  name: "Mudanza",
  description: "Dos\nrenglones",
  original_amount: "5000.00",
  acquired_on: null,
  due_date: "2027-01-08",
  annual_rate_pct: "45.5000",
  notes: null,
};
const PAID = { ...DEBT, current_balance: "1500.00" };
const SETTLED: Debt = { ...DEBT, status: "settled", current_balance: "0.00" };
const PAYMENT = { id: "p1", amount: "500.00", paid_on: "2026-12-20", notes: "Efectivo" };

type Body = Record<string, string | null>;
type State = {
  /** Lo que tiene guardado la API; puede cambiar sin que la pantalla se entere. */
  debt: Debt;
  gone: boolean;
  /** Demora o falla una consulta, según su ruta. */
  hold?: (path: string) => Promise<Response> | Response | undefined;
};

/**
 * API simulada. `pay` contesta al abonar; al devolver una deuda, esa pasa a ser la guardada. Los
 * importes no cuadran con sumas a propósito: el frontend solo debe mostrar lo que recibe.
 */
function show(debt: Debt, pay?: (body: Body) => Debt | Response | Promise<never>) {
  const sent: Body[] = [];
  let history = { items: [] as object[], total: "0.00" };
  const state: State = { debt, gone: false };
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    const [path, query = ""] = url.replace("/api", "").split("?");
    if (init?.method === "POST") {
      sent.push(JSON.parse(String(init.body)));
      const result = await pay!(sent.at(-1)!);
      if (result instanceof Response) return result;
      state.debt = result;
      history = { items: [PAYMENT], total: "777.00" };
      return Response.json({ payment: PAYMENT, debt: result }, { status: 201 });
    }
    if (init?.method === "PATCH") {
      sent.push(JSON.parse(String(init.body)));
      state.debt = { ...state.debt, ...sent.at(-1) } as Debt;
      return Response.json(state.debt);
    }
    if (path === "/creditor-institutions") return Response.json([]);
    const before = { debt: state.debt, history };
    const held = await state.hold?.(path);
    if (held) return held;
    if (path !== "/debts" && state.gone) return Response.json({ detail: "No" }, { status: 404 });
    if (path.endsWith("/payments")) return Response.json(before.history);
    if (path === "/debts/d1") return Response.json(before.debt);
    const wantsSettled = query.includes("status=settled");
    const search = new URLSearchParams(query).get("search") ?? "";
    const matches =
      (state.debt.status === "settled") === wantsSettled && state.debt.creditor.includes(search);
    const items = matches ? [state.debt] : [];
    return Response.json({
      items,
      total: items[0]?.current_balance ?? "0.00",
      filtered: Boolean(query),
      has_debts: true,
    });
  });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <DebtsPage />
    </QueryClientProvider>,
  );
  const refresh = () => act(() => client.refetchQueries({ queryKey: ["debts"] }));
  return { sent, state, refresh };
}

const press = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
const openDetail = async () => {
  fireEvent.click(await screen.findByRole("button", { name: "Ver deuda con Mamá, Mudanza" }));
  return within(screen.getByRole("dialog", { name: "Mamá" }));
};
const openPayment = async () => {
  fireEvent.click(await screen.findByRole("button", { name: "Abonar a Mamá, Mudanza" }));
  return screen.findByRole("dialog", { name: "Abonar a Mamá" });
};
const amount = () => screen.getByLabelText<HTMLInputElement>(/Cuánto abonaste/);
const type = (value: string) => fireEvent.change(amount(), { target: { value } });
const payAll = async () => {
  const button = screen.getByRole("button", { name: "Pagué todo" });
  await waitFor(() => expect(button.getAttribute("aria-disabled")).toBe("false"));
  fireEvent.click(button);
};
/** Las consultas se reintentan una vez, al segundo. */
const SLOW = { timeout: 3000 };
const never = () => new Promise<Response>(() => {});
const failed = () => new Response(null, { status: 500 });
const submit = () => fireEvent.submit(document.querySelector("form")!);

test("el detalle muestra saldo, datos y que no hay abonos", async () => {
  show(DEBT);
  const detail = await openDetail();
  expect(detail.getByText("$2,000.00")).toBeTruthy();
  expect(detail.getByText("$5,000.00")).toBeTruthy();
  expect(detail.getByText("45.5%")).toBeTruthy();
  expect(detail.getByText(/Dos\s+renglones/)).toBeTruthy();
  expect(detail.queryByText("Notas")).toBeNull();
  expect(await detail.findByText("Todavía no hay abonos.")).toBeTruthy();
});

test("abonar desde la lista lleva al detalle, con el saldo y el historial de la API", async () => {
  const { sent } = show(DEBT, () => PAID);
  await openPayment();
  expect(document.activeElement).toBe(amount());
  type("$500");
  submit();
  const detail = within(await screen.findByRole("dialog", { name: "Mamá" }));
  await waitFor(() => expect(screen.queryByRole("dialog", { name: /Abonar/ })).toBeNull());
  expect(detail.getByRole("status").textContent).toContain("Abono registrado");
  expect(detail.getByText("$1,500.00")).toBeTruthy();
  expect(await detail.findByText("Has abonado $777.00")).toBeTruthy();
  expect(detail.getByRole("list", { name: "Historial de abonos" }).textContent).toBe(
    "20 dic 2026$500.00Efectivo",
  );
  expect(sent).toHaveLength(1);
  expect(sent[0]).toMatchObject({ amount: "500", notes: null });
  expect(sent[0].paid_on).toMatch(/^\d{4}-\d\d-\d\d$/);
});

test("«Pagué todo» usa el saldo, y al liquidar lo dice y deja de ofrecer abonar", async () => {
  const { sent } = show(DEBT, () => SETTLED);
  await openPayment();
  await payAll();
  submit();
  const detail = within(screen.getByRole("dialog", { name: "Mamá" }));
  await waitFor(() =>
    expect(detail.getByRole("status").textContent).toContain("Terminaste de pagar"),
  );
  expect(sent[0].amount).toBe("2000.00");
  expect(detail.getByText("Liquidada")).toBeTruthy();
  expect(detail.queryByRole("button", { name: "Abonar" })).toBeNull();
  press("Cerrar");
  expect(await screen.findByText("Todas tus deudas están liquidadas")).toBeTruthy();
  press("Ver liquidadas");
  expect(await screen.findByRole("button", { name: /^Ver deuda con Mamá/ })).toBeTruthy();
  expect(screen.queryByRole("button", { name: /^Abonar a/ })).toBeNull();
  expect(screen.getByText("Saldo de tus deudas liquidadas")).toBeTruthy();
});

test("reintentar tras perder la respuesta usa el mismo identificador", async () => {
  let up = false;
  const { sent } = show(DEBT, () => (up ? PAID : Promise.reject(new TypeError("sin red"))));
  await openPayment();
  type("500");
  submit();
  expect((await screen.findByRole("alert")).textContent).toContain("no se registrará dos veces");
  up = true;
  submit();
  await waitFor(() => expect(screen.queryByRole("dialog", { name: /Abonar/ })).toBeNull());
  expect(sent).toHaveLength(2);
  expect(sent[0]).toEqual(sent[1]);
  press("Abonar");
  type("1");
  submit();
  await waitFor(() => expect(sent).toHaveLength(3));
  expect(sent[2].request_id).not.toBe(sent[0].request_id);
});

test("un doble envío registra un solo abono", async () => {
  const { sent } = show(DEBT, () => new Promise(() => {}));
  await openPayment();
  type("500");
  submit();
  submit();
  await screen.findByRole("button", { name: "Guardando…" });
  submit();
  press("Cancelar");
  expect(screen.getByRole("dialog", { name: "Abonar a Mamá" })).toBeTruthy();
  expect(sent).toHaveLength(1);
});

test("explica por qué se rechaza un abono, y no llama a la API si falta algo", async () => {
  const detail = [{ field: "amount", message: "No puede ser mayor que lo que debes: $2,000.00." }];
  const { sent } = show(DEBT, () => Response.json({ detail }, { status: 422 }));
  await openPayment();
  submit();
  expect(screen.getByText("Escribe cuánto abonaste.")).toBeTruthy();
  expect(sent).toHaveLength(0);
  type("2000.01");
  submit();
  expect(await screen.findByText(/No puede ser mayor/)).toBeTruthy();
  expect(document.activeElement).toBe(amount());
});

test("cancelar regresa a donde se pulsó «Abonar»", async () => {
  show(DEBT);
  const button = await screen.findByRole("button", { name: "Abonar a Mamá, Mudanza" });
  button.focus();
  await openPayment();
  press("Cancelar");
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(document.activeElement).toBe(button);
  const detail = await openDetail();
  fireEvent.click(detail.getByRole("button", { name: "Abonar" }));
  press("Cancelar");
  expect(screen.getByRole("dialog", { name: "Mamá" })).toBeTruthy();
});

test("si la deuda ya no existe, lo dice y no ofrece acciones", async () => {
  const { state } = show(DEBT);
  await screen.findByRole("button", { name: /^Ver deuda/ });
  state.gone = true;
  const detail = await openDetail();
  expect((await detail.findByRole("alert")).textContent).toBe("Esta deuda ya no existe.");
  expect(detail.queryByRole("button", { name: "Abonar" })).toBeNull();
  expect(detail.queryByRole("button", { name: "Editar" })).toBeNull();
});

test("editar otra cosa no deshace un abono hecho en otra pestaña", async () => {
  const { sent, state, refresh } = show(DEBT);
  await openDetail();
  press("Editar");
  state.debt = PAID;
  await refresh();
  expect(
    await within(screen.getByRole("dialog", { name: "Mamá" })).findByText("$1,500.00"),
  ).toBeTruthy();
  fireEvent.change(screen.getByLabelText("Notas"), { target: { value: "hola" } });
  submit();
  await waitFor(() => expect(sent).toEqual([{ notes: "hola" }]));
  expect(state.debt.current_balance).toBe("1500.00");
});

test("una respuesta anterior al abono no oculta el abono", async () => {
  let finish = () => {};
  const { state } = show(DEBT, () => PAID);
  // La primera consulta del historial tarda más que el abono.
  let first = true;
  state.hold = (path) => {
    if (!path.endsWith("/payments") || !first) return undefined;
    first = false;
    return new Promise((resolve) => (finish = () => resolve(undefined!)));
  };
  await openPayment();
  type("500");
  submit();
  await waitFor(() => expect(screen.queryByRole("dialog", { name: /Abonar/ })).toBeNull());
  finish();
  expect(await screen.findByText("Has abonado $777.00")).toBeTruthy();
  expect(screen.queryByText("Todavía no hay abonos.")).toBeNull();
});

test("si todo tarda tras abonar, muestra el saldo nuevo y no dice que no hay abonos", async () => {
  const { state } = show(DEBT, () => PAID);
  const detail = await openDetail();
  await detail.findByText("Todavía no hay abonos.");
  fireEvent.click(detail.getByRole("button", { name: "Abonar" }));
  type("500");
  state.hold = never;
  submit();
  await waitFor(() => expect(screen.queryByRole("dialog", { name: /Abonar/ })).toBeNull(), {
    timeout: 4500,
  });
  expect(detail.getByText("$1,500.00")).toBeTruthy();
  expect(detail.getAllByText("Actualizando…")).toHaveLength(2);
  expect(detail.queryByText("Todavía no hay abonos.")).toBeNull();
}, 8000);

test("sin confirmar el saldo, lo dice y no ofrece «Pagué todo»", async () => {
  const { state } = show(DEBT);
  await screen.findByRole("button", { name: /^Abonar a/ });
  let answer: (response: Response) => void = () => {};
  state.hold = (path) =>
    path === "/debts/d1" ? new Promise((resolve) => (answer = resolve)) : undefined;
  await openPayment();
  expect(screen.getByText("Consultando tu saldo…")).toBeTruthy();
  press("Pagué todo");
  expect(amount().value).toBe("");
  state.hold = (path) => (path === "/debts/d1" ? failed() : undefined);
  await act(async () => answer(failed()));
  expect(await screen.findByText(/No pudimos confirmar tu saldo/, {}, SLOW)).toBeTruthy();
  press("Pagué todo");
  expect(amount().value).toBe("");
});

test("si el saldo cambia después de «Pagué todo», vacía el importe y avisa", async () => {
  const { state, refresh } = show(DEBT);
  await openPayment();
  await payAll();
  state.debt = PAID;
  await refresh();
  expect(await screen.findByText("Tu saldo cambió. Revisa cuánto abonaste.")).toBeTruthy();
  expect(amount().value).toBe("");
});

test("si se pierde la respuesta de «Pagué todo», reintentar envía lo mismo", async () => {
  let up = false;
  const { sent, state, refresh } = show(DEBT, () => {
    state.debt = SETTLED;
    return up ? SETTLED : Promise.reject(new TypeError("sin red"));
  });
  await openPayment();
  await payAll();
  submit();
  await screen.findByRole("alert");
  await refresh();
  up = true;
  submit();
  await waitFor(() => expect(sent).toHaveLength(2));
  expect(sent[1]).toEqual(sent[0]);
});

test("cancelar tras perder la respuesta lleva al historial, para no repetir el abono", async () => {
  show(DEBT, () => Promise.reject(new TypeError("sin red")));
  await openPayment();
  type("500");
  submit();
  await screen.findByRole("alert");
  press("Cancelar");
  const detail = within(screen.getByRole("dialog", { name: "Mamá" }));
  expect(detail.getByRole("status").textContent).toContain("Revisa si ya está en el historial");
});

test("avisa si la deuda o sus abonos no se pudieron actualizar", async () => {
  const { state } = show(DEBT);
  await screen.findByRole("button", { name: /^Ver deuda/ });
  state.hold = failed;
  const detail = await openDetail();
  expect(await detail.findByText(/No pudimos actualizar esta deuda/, {}, SLOW)).toBeTruthy();
  expect(await detail.findByText("No pudimos cargar los abonos.", {}, SLOW)).toBeTruthy();
  state.hold = undefined;
  fireEvent.click(detail.getByRole("button", { name: "Reintentar" }));
  expect(await detail.findByText("Todavía no hay abonos.")).toBeTruthy();
});

/** Edita la nota desde el detalle. */
async function editNotes() {
  press("Editar");
  fireEvent.change(screen.getByLabelText("Notas"), { target: { value: "hola" } });
  submit();
  await waitFor(() => expect(screen.queryByRole("dialog", { name: "Editar deuda" })).toBeNull());
}

/** Busca «Mamá», abona todo y cierra el abono; el detalle queda abierto. */
async function settleSearching(before = async () => {}) {
  show(DEBT, () => SETTLED);
  await screen.findByRole("button", { name: /^Ver deuda/ });
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "Mamá" } });
  const detail = await openDetail();
  await before();
  fireEvent.click(detail.getByRole("button", { name: "Abonar" }));
  await payAll();
  submit();
  await waitFor(() => expect(screen.queryByRole("dialog", { name: /Abonar/ })).toBeNull());
  return detail;
}

test("al liquidar desde el detalle, el foco queda en el mensaje", async () => {
  const detail = await settleSearching();
  expect(document.activeElement).toBe(detail.getByRole("status"));
});

test("si se edita una liquidada que no coincide con la búsqueda, lleva a «Liquidadas»", async () => {
  await settleSearching();
  await editNotes();
  press("Cerrar");
  expect(await screen.findByText(/no coincide con/)).toBeTruthy();
  fireEvent.click(screen.getAllByRole("button", { name: "Ver liquidadas" })[0]);
  expect(await screen.findByRole("button", { name: "Ver deuda con Mamá, Mudanza" })).toBeTruthy();
  // Los acreedores para elegir son los de las liquidadas.
  expect(screen.getByRole("option", { name: "Mamá" })).toBeTruthy();
});

test("tras abonar ya no se habla de la edición anterior", async () => {
  await settleSearching(editNotes);
  press("Cerrar");
  await screen.findByText("Ninguna deuda coincide");
  await waitFor(() => expect(document.querySelector("[aria-busy=true]")).toBeNull());
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
  expect(screen.queryByText(/no coincide con/)).toBeNull();
});

test("al eliminar, no dice que no hay abonos si no se pudo saber", async () => {
  const { state } = show(DEBT);
  await screen.findByRole("button", { name: /^Ver deuda/ });
  state.hold = (path) => (path.endsWith("/payments") ? failed() : undefined);
  await openDetail();
  press("Editar");
  press("Eliminar deuda");
  const dialog = within(screen.getByRole("alertdialog"));
  expect(dialog.getByText(/abonos/).textContent).not.toMatch(/no tiene|sin abonos/i);
});
