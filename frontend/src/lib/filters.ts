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
  const params = new URLSearchParams();
  if (isCustom(filters.creditor)) {
    params.set("custom_creditor_name", filters.creditor.slice(CUSTOM.length));
  } else if (filters.creditor) {
    params.set("creditor_id", filters.creditor);
  }
  if (filters.search.trim()) params.set("search", filters.search.trim());
  if (filters.status) params.set("status", filters.status);
  if (filters.sort !== "default") params.set("sort", filters.sort);
  return params.toString();
}

/** Acreedores que aparecen en las deudas, sin repetir y en orden alfabético. */
export function creditorOptions(debts: Debt[]): { value: string; label: string }[] {
  const options = new Map<string, string>();
  for (const debt of debts) {
    // Igual que la API: «Mamá» y «mama» son el mismo acreedor.
    const value = debt.creditor_id ?? CUSTOM + normalize(debt.creditor);
    if (!options.has(value)) options.set(value, debt.creditor);
  }
  const all = [...options].map(([value, label]) => ({ value, label }));
  const inCatalog = new Set(all.filter((o) => !isCustom(o.value)).map((o) => normalize(o.label)));
  return all
    .map(({ value, label }) => ({
      value,
      label: isCustom(value) && inCatalog.has(normalize(label)) ? `${label} (Otros)` : label,
    }))
    .sort((a, b) => a.label.localeCompare(b.label, "es"));
}

/** Distingue los acreedores escritos en «Otros» de los ids del catálogo. */
const CUSTOM = "otro:";
const isCustom = (value: string) => value.startsWith(CUSTOM);

function normalize(text: string): string {
  return text.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().trim();
}
