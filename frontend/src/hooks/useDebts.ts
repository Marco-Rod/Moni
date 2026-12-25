import {
  keepPreviousData,
  type QueryClient,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { api, ApiError } from "../lib/api";
import type { Body } from "../lib/debtForm";
import type { Debt, DebtList, Institution } from "../lib/debts";

/** `params` sale de `toParams`. Mientras llega otra consulta, se conserva el resultado anterior. */
export function useDebts(params = "") {
  return useQuery({
    queryKey: ["debts", params],
    queryFn: () => api<DebtList>(params ? `/debts?${params}` : "/debts"),
    placeholderData: keepPreviousData,
    // Evita repetir la consulta cuando la lista y sus filtros se montan juntos.
    staleTime: 1000,
  });
}

/** El catálogo es fijo: basta con pedirlo una vez por sesión. */
export function useInstitutions() {
  return useQuery({
    queryKey: ["institutions"],
    queryFn: () => api<Institution[]>("/creditor-institutions"),
    staleTime: Infinity,
  });
}

/** Una deuda y, debajo, sus abonos. Cuelga de "debts" para actualizarse junto con la lista. */
export const debtKey = (id: string) => ["debts", "one", id];

/** Muestra de inmediato lo que respondió la API al guardar, aunque la actualización tarde. */
export async function keepDebt(client: QueryClient, debt: Debt) {
  // Una consulta que ya iba en camino traería datos anteriores.
  await client.cancelQueries({ queryKey: ["debts"] });
  client.setQueryData(debtKey(debt.id), debt);
}

/** Registra una deuda o, con `id`, guarda sus cambios. */
export function useSaveDebt(id?: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: Body) =>
      api<Debt>(id ? `/debts/${id}` : "/debts", {
        method: id ? "PATCH" : "POST",
        body: JSON.stringify(body),
      }),
    onSuccess: (debt) => keepDebt(client, debt),
    onSettled: useRefreshDebts(),
  });
}

export function useDeleteDebt(id: string) {
  return useMutation({
    mutationFn: () =>
      api<void>(`/debts/${id}`, { method: "DELETE" }).catch((error: unknown) => {
        // Si ya no existe, el resultado es el que se pidió.
        if (!(error instanceof ApiError && error.status === 404)) throw error;
      }),
    onSettled: useRefreshDebts(id),
  });
}

const MAX_WAIT = 3000;

/**
 * Espera a que la lista y el total estén al día. También se usa si algo falló, porque el cambio
 * pudo guardarse aunque no llegara la respuesta. Las consultas que no están a la vista se
 * descartan, para que no reaparezcan con totales viejos. `deleted` ya no se puede consultar.
 */
export function useRefreshDebts(deleted?: string) {
  const client = useQueryClient();
  return async () => {
    await client.cancelQueries({ queryKey: ["debts"] });
    client.removeQueries({ queryKey: ["debts"], type: "inactive" });
    // El cambio ya está hecho: si la lista tarda, se sigue y la pantalla la marca como pendiente.
    return Promise.race([
      client.invalidateQueries({
        queryKey: ["debts"],
        predicate: ({ queryKey }) => !deleted || queryKey[2] !== deleted,
      }),
      new Promise<void>((resolve) => setTimeout(resolve, MAX_WAIT)),
    ]);
  };
}
