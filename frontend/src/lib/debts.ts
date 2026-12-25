export type Debt = {
  id: string;
  status: "active" | "overdue" | "settled";
  creditor: string;
  creditor_id: string | null;
  custom_creditor_name: string | null;
  current_balance: string;
  name: string | null;
  description: string | null;
  original_amount: string | null;
  acquired_on: string | null;
  due_date: string | null;
  annual_rate_pct: string | null;
  notes: string | null;
};

export type DebtList = {
  items: Debt[];
  total: string;
  filtered: boolean;
  has_debts: boolean;
};

export type Institution = {
  id: string;
  code: string;
  name: string;
  kind: "bank" | "financial";
};

/** Qué representa el color de una deuda. Estar vencida pesa más que el tipo de acreedor. */
export type DebtTone = "bank" | "financial" | "other" | "overdue" | "settled" | "unknown";

export function debtTone(debt: Debt, kinds: Map<string, Institution["kind"]>): DebtTone {
  if (debt.status !== "active") return debt.status;
  if (!debt.creditor_id) return "other";
  return kinds.get(debt.creditor_id) ?? "unknown";
}

export function dueText(debt: Debt): string {
  if (debt.status === "settled") return "Sin saldo pendiente";
  if (!debt.due_date) return "Sin fecha límite";
  return `${debt.status === "overdue" ? "Venció" : "Vence"} el ${formatDate(debt.due_date)}`;
}

/** "2027-01-08" → "8 ene 2027". En UTC, para que la zona horaria no cambie el día. */
export function formatDate(iso: string): string {
  const parts = new Intl.DateTimeFormat("es-MX", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).formatToParts(new Date(`${iso}T00:00:00Z`));
  return parts
    .filter((part) => part.type !== "literal")
    .map((part) => part.value.replace(".", ""))
    .join(" ");
}
