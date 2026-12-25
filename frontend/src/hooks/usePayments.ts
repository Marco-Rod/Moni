import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api, ApiError } from "../lib/api";
import type { Debt } from "../lib/debts";
import type { PaymentList, PaymentSaved } from "../lib/payments";
import { debtKey, keepDebt, useRefreshDebts } from "./useDebts";

/** Reintenta una vez, salvo que la deuda ya no exista. */
const retry = (failures: number, error: Error) => failures < 1 && !isGone(error);

/** La deuda al día. Empieza con lo que ya mostraba la lista. */
export function useDebt(debt: Debt) {
  return useQuery({
    queryKey: debtKey(debt.id),
    queryFn: () => api<Debt>(`/debts/${debt.id}`),
    initialData: debt,
    initialDataUpdatedAt: 0,
    // Al volver a abrirla se empieza por la lista, no por lo que se vio la vez anterior.
    gcTime: 0,
    retry,
  });
}

export const isGone = (error: unknown) => error instanceof ApiError && error.status === 404;

export function usePayments(debtId: string) {
  return useQuery({
    queryKey: [...debtKey(debtId), "payments"],
    queryFn: () => api<PaymentList>(`/debts/${debtId}/payments`),
    retry,
    staleTime: 1000,
    gcTime: 0,
  });
}

export function useSavePayment(debtId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: object) =>
      api<PaymentSaved>(`/debts/${debtId}/payments`, {
        method: "POST",
        body: JSON.stringify(body),
      }),
    onSuccess: ({ debt }) => keepDebt(client, debt),
    onSettled: useRefreshDebts(),
  });
}
