import type { Debt } from "./debts";

export const SORTS = {
  default: "Orden inicial",
  balance_desc: "Mayor saldo",
  balance_asc: "Menor saldo",
  due_date_asc: "Vence antes",
  due_date_desc: "Vence después",
} as const;

/** «Todas» son las que tienen saldo; las liquidadas se consultan aparte. */
export const STATUSES = {
  "": "Todas",
  active: "Activas",
  overdue: "Vencidas",
  settled: "Liquidadas",
} as const;

export type Filters = {
  search: string;
  status: keyof typeof STATUSES;
  /** `value` de una de las opciones de `creditorOptions`; vacío es «todos». */
  creditor: string;
  sort: keyof typeof SORTS;
};

export const NO_FILTERS: Filters = { search: "", status: "", creditor: "", sort: "default" };

/** Parámetros para `GET /debts`. La API es la que busca, filtra, ordena y suma. */
export function toParams(filters: Filters, creditors: CreditorOption[] = []): string {
  const params = new URLSearchParams();
  const creditor = creditors.find((option) => option.value === filters.creditor);
  if (creditor?.custom) params.set("custom_creditor_name", creditor.name);
  else if (creditor) params.set("creditor_id", creditor.value);
  if (filters.search.trim()) params.set("search", filters.search.trim());
  if (filters.status) params.set("status", filters.status);
  if (filters.sort !== "default") params.set("sort", filters.sort);
  return params.toString();
}

export type CreditorOption = {
  value: string;
  label: string;
  /** Como está escrito en la deuda; `label` puede llevar una aclaración. */
  name: string;
  custom: boolean;
};

/** Acreedores que aparecen en las deudas, sin repetir y en orden alfabético. */
export function creditorOptions(debts: Debt[]): CreditorOption[] {
  const options = new Map<string, CreditorOption>();
  for (const debt of debts) {
    const name = debt.creditor;
    const custom = !debt.creditor_id;
    // Igual que la API: «Mamá» y «mama» son el mismo acreedor.
    const value = debt.creditor_id ?? `otro:${normalize(name)}`;
    if (!options.has(value)) options.set(value, { value, label: name, name, custom });
  }
  const all = [...options.values()];
  const inCatalog = new Set(all.filter((o) => !o.custom).map((o) => normalize(o.name)));
  return all
    .map((option) =>
      option.custom && inCatalog.has(normalize(option.name))
        ? { ...option, label: `${option.name} (Otros)` }
        : option,
    )
    .sort((a, b) => a.label.localeCompare(b.label, "es"));
}

/** Solo sirve para agrupar: a la API se le manda siempre el nombre original. */
function normalize(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}
