import { useQuery } from "@tanstack/react-query";

import { api } from "../lib/api";
import type { DebtList, Institution } from "../lib/debts";

export function useDebts() {
  return useQuery({ queryKey: ["debts"], queryFn: () => api<DebtList>("/debts") });
}

/** El catálogo es fijo: basta con pedirlo una vez por sesión. */
export function useInstitutions() {
  return useQuery({
    queryKey: ["institutions"],
    queryFn: () => api<Institution[]>("/creditor-institutions"),
    staleTime: Infinity,
  });
}
