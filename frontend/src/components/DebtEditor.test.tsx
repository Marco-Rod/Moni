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
  holdList = undefined;
  payments = { items: [], total: "0.00" };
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

/** Demora o falla la lista de deudas. */
let holdList: (() => Promise<Response> | undefined) | undefined;

/** Abonos de cualquier deuda. */
let payments: object = { items: [], total: "0.00" };

/** API simulada: `respond` contesta al guardar; por defecto, guarda. */
function show(
  items: object[],
  respond?: (sent: Sent) => Response | Promise<Response>,
  institutions = () => Response.json(INSTITUTIONS),
) {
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
      const kept = init.method === "POST" ? items : items.filter((item) => item !== STORED);
      items = [...kept, { ...STORED, ...request.body, id: init.method === "POST" ? "n" : "d1" }];
      return Response.json(items.at(-1));
    }
    if (path === "/creditor-institutions") return institutions();
    if (path.endsWith("/payments")) return Response.json(payments);
    const one = path.match(/^\/debts\/(\w+)$/)?.[1];
    if (one) {
      const found = items.find((item) => "id" in item && item.id === one);
      return found
        ? Response.json(found)
        : Response.json({ detail: "No existe." }, { status: 404 });
    }
    if (path.includes("status=overdue")) {
      return Response.json({ items: [], total: "0.00", filtered: true, has_debts: true });
    }
    const held = await holdList?.();
    if (held) return held;
    const total = `${items.length}00.00`;
    return Response.json({ items, total, filtered: false, has_debts: items.length > 0 });
  });
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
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
/** Abre el detalle de una deuda y, desde ahí, el formulario. */
const edit = async (who: string) => {
  fireEvent.click(await screen.findByRole("button", { name: `Ver deuda con ${who}` }));
  press("Editar");
};
const formClosed = () =>
  waitFor(
    () => expect(screen.queryByRole("dialog", { name: /^(Editar|Registrar) deuda$/ })).toBeNull(),
    { timeout: 4500 },
  );
const submit = () => fireEvent.submit(document.querySelector("form")!);

test("registra la primera deuda solo con acreedor y saldo", async () => {
  const sent = show([]);
  await openNew();
  expect(screen.getByLabelText("Notas").closest("[hidden]")).toBeTruthy();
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
  await formClosed();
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
  expect((await screen.findByRole("alert")).textContent).toContain("Revisa tu lista");
  up = true;
  submit();
  await formClosed();
  expect(sent).toHaveLength(2);
});

test("edita con los datos guardados, sin abrir los opcionales", async () => {
  const sent = show([STORED]);
  await edit("Mamá, Mudanza");
  await screen.findByRole("option", { name: "BBVA" });
  expect(screen.getByLabelText<HTMLInputElement>(/Nombre de la persona/).value).toBe("Mamá");
  expect(screen.getByLabelText<HTMLInputElement>(/Cuánto debes/).value).toBe("1500.00");
  expect(screen.getByLabelText("Notas").closest("[hidden]")).toBeTruthy();
  press("Datos opcionales (3 con información)");
  expect(screen.getByLabelText<HTMLInputElement>(/Interés/).value).toBe("45.5");
  type("Nombre de la deuda", "");
  type(/A quién/, "id-klar");
  submit();
  await formClosed();
  // Solo lo que cambió: enviar todo podría deshacer algo guardado en otra pestaña.
  expect(sent[0]).toEqual({
    method: "PATCH",
    path: "/debts/d1",
    body: { creditor_id: "id-klar", custom_creditor_name: null, name: null },
  });
});

const OTHER_DEBT = { ...STORED, id: "d2", creditor: "Beto", custom_creditor_name: "Beto" };
const openDelete = async () => {
  await edit("Mamá, Mudanza");
  press("Eliminar deuda");
  return within(screen.getByRole("alertdialog", { name: "¿Eliminar la deuda con Mamá?" }));
};
/** El botón se activa un momento después de abrir la confirmación. */
const readyToDelete = async (dialog: Awaited<ReturnType<typeof openDelete>>) => {
  const button = dialog.getByRole("button", { name: "Eliminar deuda" });
  await waitFor(() => expect(button.getAttribute("aria-disabled")).toBe("false"));
  return button;
};

test("un doble clic en «Eliminar deuda» no se salta la confirmación", async () => {
  const sent = show([STORED]);
  const dialog = await openDelete();
  fireEvent.click(dialog.getByRole("button", { name: "Eliminar deuda" }));
  await readyToDelete(dialog);
  expect(sent).toHaveLength(0);
});

test("mientras elimina no se puede conservar", async () => {
  show([STORED], () => new Promise(() => {}));
  const dialog = await openDelete();
  fireEvent.click(await readyToDelete(dialog));
  await dialog.findByRole("button", { name: "Eliminando…" });
  fireEvent.click(dialog.getByRole("button", { name: "Conservar" }));
  expect(screen.getByRole("alertdialog")).toBeTruthy();
});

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
  const confirm = await readyToDelete(dialog);
  fireEvent.click(confirm);
  fireEvent.click(confirm);
  await formClosed();
  expect(screen.queryByRole("alertdialog")).toBeNull();
  expect(screen.queryByRole("button", { name: /^Ver .*Mamá/ })).toBeNull();
  expect(screen.getByRole("button", { name: /^Ver .*Beto/ })).toBeTruthy();
  expect(screen.getByText("$100.00")).toBeTruthy();
  expect(document.activeElement).toBe(screen.getByRole("main"));
  expect(sent).toEqual([{ method: "DELETE", path: "/debts/d1", body: null }]);
});

test("al eliminar la última deuda vuelve la bienvenida", async () => {
  show([STORED]);
  const dialog = await openDelete();
  fireEvent.click(await readyToDelete(dialog));
  expect(await screen.findByText("Todavía no tienes deudas registradas")).toBeTruthy();
});

test("si no se pudo eliminar, lo explica y conserva la confirmación", async () => {
  show([STORED], () => new Response(null, { status: 502 }));
  const dialog = await openDelete();
  fireEvent.click(await readyToDelete(dialog));
  expect((await dialog.findByRole("alert")).textContent).toContain("No pudimos eliminar");
  expect(dialog.getByRole("button", { name: "Eliminar deuda" })).toBeTruthy();
});

test("eliminar una deuda que ya no existe se da por hecho", async () => {
  show([STORED], () => Response.json({ detail: "No se encontró la deuda." }, { status: 404 }));
  const dialog = await openDelete();
  fireEvent.click(await readyToDelete(dialog));
  await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
});

const openEdit = async () => await edit("Mamá, Mudanza");

test("guardar sin cambios cierra sin llamar a la API", async () => {
  const sent = show([STORED]);
  await openEdit();
  submit();
  await formClosed();
  expect(sent).toHaveLength(0);
});

test("una fecha a medias no se pierde, aunque la sección esté cerrada", async () => {
  const sent = show([STORED]);
  await openEdit();
  type(/Fecha límite/, "");
  const field = screen.getByLabelText(/Fecha límite/);
  Object.defineProperty(field, "validity", { value: { badInput: true } });
  submit();
  expect(await screen.findByText("Completa la fecha o bórrala.")).toBeTruthy();
  expect(field.closest("[hidden]")).toBeNull();
  expect(sent).toHaveLength(0);
});

test("si el catálogo no carga, conserva el acreedor y ofrece «Otros»", async () => {
  const debt = { ...STORED, creditor: "BBVA", creditor_id: "id-bbva", custom_creditor_name: null };
  show([debt], undefined, () => new Response(null, { status: 500 }));
  await edit("BBVA, Mudanza");
  const select = screen.getByLabelText<HTMLSelectElement>(/A quién/);
  expect(select.selectedOptions[0].textContent).toBe("BBVA");
  await waitFor(
    () => expect(screen.getByText(/No pudimos cargar las instituciones/)).toBeTruthy(),
    {
      timeout: 3000,
    },
  );
});

test("mientras guarda, ni Esc ni el navegador cierran el formulario", async () => {
  show([], () => new Promise(() => {}));
  await openNew();
  type(/A quién/, "id-bbva");
  type(/Cuánto debes/, "10");
  submit();
  await screen.findByRole("button", { name: "Guardando…" });
  const dialog = screen.getByRole<HTMLDialogElement>("dialog");
  expect(fireEvent.keyDown(dialog, { key: "Escape" })).toBe(false);
  fireEvent(dialog, new Event("cancel", { cancelable: true }));
  dialog.close();
  fireEvent(dialog, new Event("close"));
  expect(dialog.open).toBe(true);
});

test("avisa si la deuda guardada queda oculta por los filtros", async () => {
  show([STORED]);
  await openEdit();
  press("Cancelar");
  press("Cerrar");
  press("Vencidas");
  await screen.findByRole("heading", { name: "Ninguna deuda coincide" });
  press("Registrar deuda");
  await screen.findByRole("option", { name: "BBVA" });
  type(/A quién/, "id-bbva");
  type(/Cuánto debes/, "10");
  submit();
  expect(await screen.findByText(/se guardó, pero no coincide con los filtros/)).toBeTruthy();
  press("Ver todas");
  expect(await screen.findByText("$200.00")).toBeTruthy();
  expect(screen.queryByText(/se guardó, pero/)).toBeNull();
});

test("si la respuesta se pierde, la lista se actualiza por si se guardó", async () => {
  const items: object[] = [];
  show(items, () => {
    items.push(STORED);
    return Promise.reject(new TypeError("sin conexión"));
  });
  await openNew();
  type(/A quién/, "id-bbva");
  type(/Cuánto debes/, "10");
  submit();
  expect((await screen.findByRole("alert")).textContent).toContain("Revisa tu lista");
  expect(screen.getByRole("button", { name: "Ver deuda con Mamá, Mudanza" })).toBeTruthy();
});

test("si se perdió la respuesta, volver al saldo anterior sí se guarda", async () => {
  let up = false;
  const sent = show([STORED], () => (up ? undefined! : Promise.reject(new TypeError("sin red"))));
  await openEdit();
  type(/Cuánto debes/, "400");
  submit();
  await screen.findByRole("alert");
  up = true;
  type(/Cuánto debes/, "1500.00");
  submit();
  await formClosed();
  expect(sent.map((request) => request.body)).toEqual([
    { current_balance: "400" },
    { current_balance: "1500.00" },
  ]);
});

test("si la lista tarda, el formulario cierra y no aparece la bienvenida", async () => {
  show([]);
  await openNew();
  type(/A quién/, "id-bbva");
  type(/Cuánto debes/, "10");
  holdList = () => new Promise(() => {});
  submit();
  await formClosed();
  expect(screen.getByText(/La deuda se guardó. Actualizando/)).toBeTruthy();
  expect(screen.queryByText("Todavía no tienes deudas registradas")).toBeNull();
}, 8000);

test("si la lista tarda tras editar, el total se marca como pendiente", async () => {
  show([STORED]);
  await openEdit();
  type(/Cuánto debes/, "10");
  holdList = () => new Promise(() => {});
  submit();
  expect(await screen.findByText("Actualizando…")).toBeTruthy();
});

test("sin filtros, un fallo al actualizar no se atribuye a los filtros", async () => {
  show([STORED]);
  fireEvent.click(await screen.findByRole("button", { name: "Registrar deuda" }));
  await screen.findByRole("option", { name: "Klar" });
  type(/A quién/, "id-klar");
  type(/Cuánto debes/, "10");
  holdList = () => Promise.resolve(new Response(null, { status: 500 }));
  submit();
  await formClosed();
  expect((await screen.findByRole("alert")).textContent).toContain("No pudimos actualizar");
  expect(screen.queryByText(/no coincide con los filtros/)).toBeNull();
});

test.each([
  [0, "Se borrará el registro y no podrás recuperarlo."],
  [1, "Se borrará el registro junto con su abono, y no podrás recuperarlos."],
  [3, "Se borrará el registro junto con sus 3 abonos, y no podrás recuperarlos."],
])("la confirmación dice cuántos abonos se pierden: %i", async (count, text) => {
  payments = {
    items: Array.from({ length: count }, (_, id) => ({
      id: String(id),
      amount: "1.00",
      paid_on: "2026-12-01",
      notes: null,
    })),
    total: "0.00",
  };
  show([STORED]);
  const dialog = await openDelete();
  expect(await dialog.findByText(text)).toBeTruthy();
});
