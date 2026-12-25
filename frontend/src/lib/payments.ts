import { ApiError } from "./api";
import { cleanMoney, DECIMAL } from "./debtForm";
import type { Debt } from "./debts";

export type Payment = { id: string; amount: string; paid_on: string; notes: string | null };
export type PaymentList = { items: Payment[]; total: string };
export type PaymentSaved = { payment: Payment; debt: Debt };

export type PaymentForm = { amount: string; paid_on: string; notes: string };
export type PaymentErrors = Partial<Record<keyof PaymentForm | "form", string>>;

/** Lo que falta o no se entiende. Las demás reglas las aplica la API. */
export function findPaymentErrors(form: PaymentForm): PaymentErrors {
  const errors: PaymentErrors = {};
  if (!form.amount.trim()) errors.amount = "Escribe cuánto abonaste.";
  else if (!DECIMAL.test(cleanMoney(form.amount))) {
    errors.amount = "Escribe solo números, por ejemplo 1234.50.";
  }
  if (!form.paid_on) errors.paid_on = "Escribe la fecha del abono.";
  else if (form.paid_on < "1900") errors.paid_on = "Escribe el año con cuatro dígitos.";
  return errors;
}

export function toPaymentBody(form: PaymentForm, requestId: string) {
  return {
    request_id: requestId,
    amount: cleanMoney(form.amount),
    paid_on: form.paid_on,
    notes: form.notes.trim() || null,
  };
}

/** Sin una respuesta clara, el abono pudo guardarse. */
export const isUncertain = (error: unknown) => !(error instanceof ApiError) || error.status >= 500;

export function paymentErrorsFromApi(error: unknown): PaymentErrors {
  if (!(error instanceof ApiError) || isUncertain(error)) {
    return {
      form: "No pudimos confirmar si el abono se guardó. Vuelve a intentarlo: no se registrará dos veces.",
    };
  }
  const errors: PaymentErrors = { ...error.fields };
  if (error.message || !Object.keys(errors).length) {
    errors.form = error.message || "No pudimos registrar el abono.";
  }
  return errors;
}

/** La fecha de hoy en Ciudad de México, como la calcula la API. */
export function todayInMexico(now = new Date()): string {
  // El formato de Canadá es AAAA-MM-DD.
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Mexico_City" }).format(now);
}

/** Como `crypto.randomUUID`, que no existe al abrir Moni desde el celular por http. */
export function newRequestId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
}
