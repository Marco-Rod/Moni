import type { Debt } from "./debts";

export const SORTS = {
  default: "Orden inicial",
  balance_desc: "Mayor saldo",
  balance_asc: "Menor saldo",
  due_date_asc: "Vence antes",
  due_date_desc: "Vence después",
} as const;

export const STATUSES = { "": "Todas", active: "Activas", overdue: "Vencidas" } as const;

export type Filters = {
  search: string;
  status: keyof typeof STATUSES;
  /** `value` de una de las opciones de `creditorOptions`; vacío es «todos». */
  creditor: string;
  sort: keyof typeof SORTS;
};

export const NO_FILTERS: Filters = { search: "", status: "", creditor: "", sort: "default" };

/** Parámetros para `GET /debts`. La API es la que busca, filtra, ordena y suma. */
export function toParams(filters: Filters): string {
  const params = new URLSearchParams(filters.creditor);
  if (filters.search.trim()) params.set("search", filters.search.trim());
  if (filters.status) params.set("status", filters.status);
  if (filters.sort !== "default") params.set("sort", filters.sort);
  return params.toString();
}

/** Acreedores que aparecen en las deudas, sin repetir y en orden alfabético. */
export function creditorOptions(debts: Debt[]): { value: string; label: string }[] {
  const options = new Map<string, { value: string; label: string; custom: boolean }>();
  for (const debt of debts) {
    const custom = !debt.creditor_id;
    // Igual que la API: «Mamá» y «mama» son el mismo acreedor.
    const key = debt.creditor_id ?? `otro:${normalize(debt.creditor)}`;
    if (options.has(key)) continue;
    options.set(key, {
      value: new URLSearchParams([
        debt.creditor_id
          ? ["creditor_id", debt.creditor_id]
          : ["custom_creditor_name", debt.creditor],
      ]).toString(),
      label: debt.creditor,
      custom,
    });
  }
  const all = [...options.values()];
  const inCatalog = new Set(all.filter((o) => !o.custom).map((o) => normalize(o.label)));
  return all
    .map(({ value, label, custom }) => ({
      value,
      label: custom && inCatalog.has(normalize(label)) ? `${label} (Otros)` : label,
    }))
    .sort((a, b) => a.label.localeCompare(b.label, "es"));
}

function normalize(text: string): string {
  return text.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().trim();
}
