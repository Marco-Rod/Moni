import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { DebtsPage } from "../pages/DebtsPage";

// jsdom no implementa los diálogos modales.
beforeEach(() => {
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

const INSTITUTIONS = [
  { id: "id-bbva", code: "bbva", name: "BBVA", kind: "bank" },
  { id: "id-klar", code: "klar", name: "Klar", kind: "financial" },
];
const STORED = {
  id: "d1",
  status: "active",
  creditor: "Mamá",
  creditor_id: null,
  custom_creditor_name: "Mamá",
  current_balance: "1500.00",
  name: "Mudanza",
  description: null,
  original_amount: null,
  acquired_on: null,
  due_date: "2027-01-08",
  annual_rate_pct: "45.5000",
  notes: null,
};

type Sent = { method: string; path: string; body: Record<string, string | null> };

/** API simulada: `respond` contesta al guardar; por defecto, guarda. */
function show(items: object[], respond?: (sent: Sent) => Response | Promise<Response>) {
  const sent: Sent[] = [];
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    const path = url.replace("/api", "");
    if (init?.method) {
      const request = { method: init.method, path, body: JSON.parse(String(init.body ?? null)) };
      sent.push(request);
      const response = await respond?.(request);
      if (response) return response;
      if (init.method === "DELETE") {
        items = items.filter((item) => item !== STORED);
        return new Response(null, { status: 204 });
      }
      items = [...items.filter((item) => item !== STORED), { ...STORED, ...request.body, id: "n" }];
      return Response.json(items.at(-1));
    }
    if (path === "/creditor-institutions") return Response.json(INSTITUTIONS);
    const total = `${items.length}00.00`;
    return Response.json({ items, total, filtered: false, has_debts: items.length > 0 });
  });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <DebtsPage />
    </QueryClientProvider>,
  );
  return sent;
}

const type = (label: string | RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
const openNew = async () => {
  fireEvent.click(await screen.findByRole("button", { name: "Registrar mi primera deuda" }));
  await screen.findByRole("option", { name: "BBVA" });
};
const submit = () => fireEvent.submit(document.querySelector("form")!);

test("registra la primera deuda solo con acreedor y saldo", async () => {
  const sent = show([]);
  await openNew();
  expect(screen.queryByLabelText("Notas")).toBeNull();
  type(/A quién/, "id-bbva");
  type(/Cuánto debes/, "$1,500.50");
  submit();
  expect(await screen.findByText("Total de tus deudas")).toBeTruthy();
  expect(screen.getByText("$100.00")).toBeTruthy();
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(document.activeElement).toBe(screen.getByRole("main"));
  expect(sent).toHaveLength(1);
  expect(sent[0]).toMatchObject({
    method: "POST",
    path: "/debts",
    body: { creditor_id: "id-bbva", custom_creditor_name: null, current_balance: "1500.50" },
  });
});

test("sin acreedor ni saldo no guarda, y señala cada campo", async () => {
  const sent = show([]);
  await openNew();
  submit();
  const creditor = screen.getByLabelText(/A quién/);
  expect(creditor.getAttribute("aria-invalid")).toBe("true");
  expect(document.activeElement).toBe(creditor);
  expect(screen.getByText("Escribe cuánto debes.")).toBeTruthy();
  type(/A quién/, "id-bbva");
  expect(screen.queryByText("Elige a quién le debes.")).toBeNull();
  expect(sent).toHaveLength(0);
});

test("«Otros» pide un nombre, y deja de usarse al elegir una institución", async () => {
  const sent = show([]);
  await openNew();
  expect(screen.queryByLabelText(/Nombre de la persona/)).toBeNull();
  type(/A quién/, "otros");
  type(/Nombre de la persona/, "Beto");
  type(/A quién/, "id-klar");
  expect(screen.queryByLabelText(/Nombre de la persona/)).toBeNull();
  type(/Cuánto debes/, "10");
  submit();
  await waitFor(() => expect(sent).toHaveLength(1));
  expect(sent[0].body).toMatchObject({ creditor_id: "id-klar", custom_creditor_name: null });
});

test("un doble envío registra una sola deuda, y mientras guarda no se cierra", async () => {
  let finish = () => {};
  const sent = show([], () => new Promise((resolve) => (finish = () => resolve(undefined!))));
  await openNew();
  type(/A quién/, "id-bbva");
  type(/Cuánto debes/, "10");
  submit();
  submit();
  await screen.findByRole("button", { name: "Guardando…" });
  press("Cancelar");
  press("Cerrar");
  submit();
  expect(screen.getByRole("dialog")).toBeTruthy();
  expect(sent).toHaveLength(1);
  finish();
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});

test("un error de la API en un dato opcional abre la sección y conserva lo escrito", async () => {
  const detail = [{ field: "original_amount", message: "Debe ser mayor que 0." }];
  show([], () => Response.json({ detail }, { status: 422 }));
  await openNew();
  type(/A quién/, "id-bbva");
  type(/Cuánto debes/, "10");
  press("Datos opcionales");
  type(/Importe original/, "0");
  press(/Datos opcionales/);
  submit();
  expect(await screen.findByText("Debe ser mayor que 0.")).toBeTruthy();
  const field = screen.getByLabelText<HTMLInputElement>(/Importe original/);
  expect(document.activeElement).toBe(field);
  expect(field.value).toBe("0");
});

test("si la API no responde, lo explica y permite volver a intentar", async () => {
  let up = false;
  const sent = show([], () => (up ? undefined! : Promise.reject(new TypeError("sin conexión"))));
  await openNew();
  type(/A quién/, "id-bbva");
  type(/Cuánto debes/, "10");
  submit();
  expect((await screen.findByRole("alert")).textContent).toContain("No pudimos guardar");
  up = true;
  submit();
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(sent).toHaveLength(2);
});

test("edita con los datos guardados, sin abrir los opcionales", async () => {
  const sent = show([STORED]);
  fireEvent.click(await screen.findByRole("button", { name: "Editar deuda con Mamá, Mudanza" }));
  await screen.findByRole("option", { name: "BBVA" });
  expect(screen.getByLabelText<HTMLInputElement>(/Nombre de la persona/).value).toBe("Mamá");
  expect(screen.getByLabelText<HTMLInputElement>(/Cuánto debes/).value).toBe("1500.00");
  expect(screen.queryByLabelText("Notas")).toBeNull();
  press("Datos opcionales (3 con información)");
  expect(screen.getByLabelText<HTMLInputElement>(/Interés/).value).toBe("45.5");
  type("Nombre de la deuda", "");
  type(/A quién/, "id-klar");
  submit();
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(sent[0]).toEqual({
    method: "PATCH",
    path: "/debts/d1",
    body: {
      creditor_id: "id-klar",
      custom_creditor_name: null,
      current_balance: "1500.00",
      name: null,
      due_date: "2027-01-08",
      acquired_on: null,
      original_amount: null,
      annual_rate_pct: "45.5",
      description: null,
      notes: null,
    },
  });
});

const OTHER_DEBT = { ...STORED, id: "d2", creditor: "Beto", custom_creditor_name: "Beto" };
const openDelete = async () => {
  fireEvent.click(await screen.findByRole("button", { name: "Editar deuda con Mamá, Mudanza" }));
  press("Eliminar deuda");
  return within(screen.getByRole("alertdialog", { name: "¿Eliminar la deuda con Mamá?" }));
};

test("eliminar pide confirmación, y conservar no borra nada", async () => {
  const sent = show([STORED]);
  const dialog = await openDelete();
  expect(document.activeElement).toBe(dialog.getByRole("button", { name: "Conservar" }));
  expect(dialog.getByText("$1,500.00")).toBeTruthy();
  fireEvent.click(dialog.getByRole("button", { name: "Conservar" }));
  expect(screen.queryByRole("alertdialog")).toBeNull();
  expect(screen.getByRole("dialog", { name: "Editar deuda" })).toBeTruthy();
  expect(sent).toHaveLength(0);
});

test("Esc cierra solo la confirmación, no el formulario", async () => {
  show([STORED]);
  await openDelete();
  fireEvent(screen.getByRole("alertdialog"), new Event("cancel", { cancelable: true }));
  expect(screen.queryByRole("alertdialog")).toBeNull();
  expect(screen.getByRole("dialog", { name: "Editar deuda" })).toBeTruthy();
});

test("al confirmar, la deuda desaparece y el total se actualiza", async () => {
  const sent = show([STORED, OTHER_DEBT]);
  const dialog = await openDelete();
  const confirm = dialog.getByRole("button", { name: "Eliminar deuda" });
  fireEvent.click(confirm);
  fireEvent.click(confirm);
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(screen.queryByRole("alertdialog")).toBeNull();
  expect(screen.queryByRole("button", { name: /Mamá/ })).toBeNull();
  expect(screen.getByRole("button", { name: /Beto/ })).toBeTruthy();
  expect(screen.getByText("$100.00")).toBeTruthy();
  expect(document.activeElement).toBe(screen.getByRole("main"));
  expect(sent).toEqual([{ method: "DELETE", path: "/debts/d1", body: null }]);
});

test("al eliminar la última deuda vuelve la bienvenida", async () => {
  show([STORED]);
  const dialog = await openDelete();
  fireEvent.click(dialog.getByRole("button", { name: "Eliminar deuda" }));
  expect(await screen.findByText("Todavía no tienes deudas registradas")).toBeTruthy();
});

test("si no se pudo eliminar, lo explica y conserva la confirmación", async () => {
  show([STORED], () => new Response(null, { status: 502 }));
  const dialog = await openDelete();
  fireEvent.click(dialog.getByRole("button", { name: "Eliminar deuda" }));
  expect((await dialog.findByRole("alert")).textContent).toContain("No pudimos eliminar");
  expect(dialog.getByRole("button", { name: "Eliminar deuda" })).toBeTruthy();
});

test("eliminar una deuda que ya no existe se da por hecho", async () => {
  show([STORED], () => Response.json({ detail: "No se encontró la deuda." }, { status: 404 }));
  const dialog = await openDelete();
  fireEvent.click(dialog.getByRole("button", { name: "Eliminar deuda" }));
  await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
});
