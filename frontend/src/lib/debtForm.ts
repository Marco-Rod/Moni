import { ApiError } from "./api";
import type { Debt } from "./debts";

/** Valor del selector para «Otros». No es una institución del catálogo. */
export const OTHER = "otros";

export type DebtForm = {
  creditor: string;
  custom_creditor_name: string;
  current_balance: string;
  name: string;
  due_date: string;
  acquired_on: string;
  original_amount: string;
  annual_rate_pct: string;
  description: string;
  notes: string;
};

export type Errors = Partial<Record<keyof DebtForm | "form", string>>;

export const OPTIONAL = [
  "name",
  "due_date",
  "acquired_on",
  "original_amount",
  "annual_rate_pct",
  "description",
  "notes",
] as const satisfies (keyof DebtForm)[];

export function toForm(debt?: Debt): DebtForm {
  return {
    creditor: debt ? (debt.creditor_id ?? OTHER) : "",
    custom_creditor_name: debt?.custom_creditor_name ?? "",
    current_balance: debt?.current_balance ?? "",
    name: debt?.name ?? "",
    due_date: debt?.due_date ?? "",
    acquired_on: debt?.acquired_on ?? "",
    original_amount: debt?.original_amount ?? "",
    // "45.5000" → "45.5"
    annual_rate_pct: debt?.annual_rate_pct?.replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "") ?? "",
    description: debt?.description ?? "",
    notes: debt?.notes ?? "",
  };
}

/** Lo que espera la API. Los importes viajan como texto; un campo vacío, como `null`. */
export function toBody(form: DebtForm): Record<string, string | null> {
  const other = form.creditor === OTHER;
  const body: Record<string, string | null> = {
    creditor_id: other ? null : form.creditor,
    custom_creditor_name: other ? form.custom_creditor_name.trim() : null,
    current_balance: cleanNumber(form.current_balance),
  };
  for (const field of OPTIONAL) body[field] = form[field].trim() || null;
  if (body.original_amount) body.original_amount = cleanNumber(body.original_amount);
  if (body.annual_rate_pct) body.annual_rate_pct = cleanNumber(body.annual_rate_pct);
  return body;
}

/** Lo que falta o no es un número. Las demás reglas las aplica la API. */
export function findErrors(form: DebtForm): Errors {
  const errors: Errors = {};
  if (!form.creditor) errors.creditor = "Elige a quién le debes.";
  if (form.creditor === OTHER && !form.custom_creditor_name.trim()) {
    errors.custom_creditor_name = "Escribe el nombre de la persona o institución.";
  }
  if (!form.current_balance.trim()) errors.current_balance = "Escribe cuánto debes.";
  for (const field of ["current_balance", "original_amount", "annual_rate_pct"] as const) {
    if (form[field].trim() && !/^-?\d+(\.\d+)?$/.test(cleanNumber(form[field]))) {
      errors[field] =
        `Escribe solo números, por ejemplo ${field === "annual_rate_pct" ? "45.5" : "1234.50"}.`;
    }
  }
  return errors;
}

/**
 * Quita `$`, `%`, espacios y comas de miles. «1,5» se deja como está, para que se rechace en vez
 * de convertirse en 15.
 */
function cleanNumber(text: string): string {
  const clean = text.replace(/[$%\s]/g, "");
  return /^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(clean) ? clean.replaceAll(",", "") : clean;
}

/** Errores de la API, con los nombres de campo del formulario. */
export function fromApi(error: unknown): Errors {
  if (!(error instanceof ApiError) || error.status >= 500) {
    return { form: "No pudimos guardar la deuda. Revisa que la API de Moni esté encendida." };
  }
  const { creditor_id, ...fields } = error.fields;
  const errors: Errors = { ...fields };
  if (creditor_id) errors.creditor = creditor_id;
  if (error.message || !Object.keys(errors).length) {
    errors.form = error.message || "No pudimos guardar la deuda.";
  }
  return errors;
}
