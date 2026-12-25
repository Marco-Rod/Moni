import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { api } from "../lib/api";
import type { DebtList, Institution } from "../lib/debts";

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
