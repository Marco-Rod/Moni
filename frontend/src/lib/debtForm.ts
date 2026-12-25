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

export type Body = Record<string, string | null>;

/** Lo que espera la API. Los importes viajan como texto; un campo vacío, como `null`. */
export function toBody(form: DebtForm): Body {
  const other = form.creditor === OTHER;
  const body: Body = {
    creditor_id: other ? null : form.creditor,
    custom_creditor_name: other ? form.custom_creditor_name.trim() : null,
    current_balance: cleanMoney(form.current_balance),
  };
  for (const field of OPTIONAL) body[field] = form[field].trim() || null;
  body.original_amount = cleanMoney(form.original_amount) || null;
  body.annual_rate_pct = cleanRate(form.annual_rate_pct) || null;
  return body;
}

/**
 * Solo lo que cambió, para no deshacer cambios guardados después de cargar la lista. `tried` son
 * los campos de un intento fallido: pudieron guardarse, así que se envían siempre.
 */
export function changes(debt: Debt, form: DebtForm, tried: string[] = []): Body {
  const before = toBody(toForm(debt));
  const after = toBody(form);
  const changed = Object.entries(after).filter(
    ([field, value]) => value !== before[field] || tried.includes(field),
  );
  const body = Object.fromEntries(changed);
  // El acreedor son dos campos que siempre viajan juntos.
  if ("creditor_id" in body || "custom_creditor_name" in body) {
    body.creditor_id = after.creditor_id;
    body.custom_creditor_name = after.custom_creditor_name;
  }
  return body;
}

export const DECIMAL = /^-?\d+(\.\d+)?$/;

/** Lo que falta o no se entiende. Las demás reglas las aplica la API. */
export function findErrors(form: DebtForm): Errors {
  const errors: Errors = {};
  if (!form.creditor) errors.creditor = "Elige a quién le debes.";
  if (form.creditor === OTHER && !form.custom_creditor_name.trim()) {
    errors.custom_creditor_name = "Escribe el nombre de la persona o institución.";
  }
  if (!form.current_balance.trim()) errors.current_balance = "Escribe cuánto debes.";
  for (const field of ["current_balance", "original_amount"] as const) {
    if (form[field].trim() && !DECIMAL.test(cleanMoney(form[field]))) {
      errors[field] = "Escribe solo números, por ejemplo 1234.50.";
    }
  }
  if (form.annual_rate_pct.trim() && !DECIMAL.test(cleanRate(form.annual_rate_pct))) {
    errors.annual_rate_pct = "Escribe solo números, por ejemplo 45.5.";
  }
  for (const field of ["due_date", "acquired_on"] as const) {
    // Al teclear «27», el navegador entrega el año 0027.
    if (form[field] && form[field] < "1900") errors[field] = "Escribe el año con cuatro dígitos.";
  }
  return errors;
}

/**
 * Quita `$` al inicio y comas de miles. Lo que podría leerse de dos formas, como «1,5», «0,500» o
 * «1 5», se deja igual para que se rechace en vez de adivinar.
 */
export function cleanMoney(text: string): string {
  const clean = text.trim().replace(/^\$\s*/, "");
  return /^-?[1-9]\d{0,2}(,\d{3})+(\.\d+)?$/.test(clean) ? clean.replaceAll(",", "") : clean;
}

const cleanRate = (text: string) => text.trim().replace(/\s*%$/, "");

/** Errores de la API, con los nombres de campo del formulario. */
export function fromApi(error: unknown, creating: boolean): Errors {
  if (!(error instanceof ApiError) || error.status >= 500) {
    // Pudo guardarse aunque se perdiera la respuesta: repetir a ciegas duplicaría la deuda.
    return {
      form: creating
        ? "No pudimos confirmar si la deuda se guardó. Revisa tu lista antes de volver a intentarlo."
        : "No pudimos guardar los cambios. Revisa que la API de Moni esté encendida.",
    };
  }
  const { creditor_id, ...fields } = error.fields;
  const errors: Errors = { ...fields };
  if (creditor_id) errors.creditor = creditor_id;
  if (error.message || !Object.keys(errors).length) {
    errors.form = error.message || "No pudimos guardar la deuda.";
  }
  return errors;
}
