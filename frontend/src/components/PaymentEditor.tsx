import { useEffect, useId, useRef, useState } from "react";
import { flushSync } from "react-dom";

import { useSavePayment } from "../hooks/usePayments";
import type { Debt } from "../lib/debts";
import { formatMoney } from "../lib/money";
import {
  findPaymentErrors,
  isUncertain,
  newRequestId,
  type PaymentErrors,
  paymentErrorsFromApi,
  type PaymentForm,
  type PaymentSaved,
  todayInMexico,
  toPaymentBody,
} from "../lib/payments";
import { Button } from "./Button";
import { Dialog } from "./Dialog";
import { DialogHeader } from "./DialogHeader";
import { Field, INPUT } from "./Field";

type Props = {
  debt: Debt;
  /** Si el saldo de `debt` está confirmado, por confirmar o no se pudo consultar. */
  balance: "known" | "pending" | "failed";
  /** `uncertain`: un intento falló sin respuesta y el abono pudo guardarse. */
  onClose: (uncertain: boolean) => void;
  onSaved: (saved: PaymentSaved) => void;
};

export function PaymentEditor({ debt, balance, onClose, onSaved }: Props) {
  const titleId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [form, setForm] = useState<PaymentForm>(() => ({
    amount: "",
    paid_on: todayInMexico(),
    notes: "",
  }));
  const [errors, setErrors] = useState<PaymentErrors>({});
  const save = useSavePayment(debt.id);
  // Uno por formulario: al reintentar, la API reconoce que es el mismo abono.
  const [requestId] = useState(newRequestId);
  const sending = useRef(false);
  const uncertain = useRef(false);
  // El saldo que se copió con «Pagué todo», mientras no se escriba otro importe.
  const [copied, setCopied] = useState<string | null>(null);
  const close = () => onClose(uncertain.current);

  useEffect(() => {
    if (copied === null || copied === debt.current_balance) return;
    // El cambio puede venir de este mismo abono: al reintentar debe enviarse lo mismo.
    if (save.isPending || uncertain.current) return;
    setCopied(null);
    setForm((now) => ({ ...now, amount: "" }));
    setErrors((now) => ({ ...now, amount: "Tu saldo cambió. Revisa cuánto abonaste." }));
  }, [copied, debt.current_balance, save.isPending]);

  function reject(found: PaymentErrors) {
    flushSync(() => setErrors(found));
    formRef.current?.querySelector<HTMLElement>("[aria-invalid=true], [role=alert]")?.focus();
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (sending.current) return;
    const found = findPaymentErrors(form);
    if (Object.keys(found).length) return reject(found);
    sending.current = true;
    try {
      onSaved(await save.mutateAsync(toPaymentBody(form, requestId)));
    } catch (error) {
      uncertain.current ||= isUncertain(error);
      reject(paymentErrorsFromApi(error));
    } finally {
      sending.current = false;
    }
  }

  function change(values: Partial<PaymentForm>) {
    if (values.amount !== undefined) setCopied(null);
    setForm((now) => ({ ...now, ...values }));
    const cleared = Object.fromEntries(Object.keys(values).map((field) => [field, undefined]));
    setErrors((now) => ({ ...now, ...cleared }));
  }

  return (
    <Dialog
      labelledBy={titleId}
      busy={save.isPending}
      onClose={close}
      className="m-auto w-[480px] max-w-[calc(100%-32px)] rounded-lg border border-linea-fuerte bg-panel-alto"
    >
      <form
        ref={formRef}
        noValidate
        onSubmit={submit}
        className="flex flex-col gap-5 p-[18px] md:p-[26px]"
      >
        <DialogHeader
          id={titleId}
          title={`Abonar a ${debt.creditor}`}
          busy={save.isPending}
          onClose={close}
        />
        <Field label="¿Cuánto abonaste? (MXN)" error={errors.amount}>
          {(field) => (
            <input
              {...field}
              data-autofocus=""
              value={form.amount}
              onChange={(event) => change({ amount: event.target.value })}
              inputMode="decimal"
              autoComplete="off"
              placeholder="$0.00"
              className={`${INPUT} min-h-[68px] text-[2rem] font-bold tracking-[-0.03em] placeholder:text-tenue`}
            />
          )}
        </Field>
        <p className="-mt-3 flex flex-wrap items-center justify-between gap-x-3 text-[0.9375rem] text-tenue">
          <span className="wrap-anywhere">
            {balance === "pending"
              ? "Consultando tu saldo…"
              : balance === "failed"
                ? `No pudimos confirmar tu saldo. El último que vimos es ${formatMoney(debt.current_balance)}.`
                : `Debes ${formatMoney(debt.current_balance)}`}
          </span>
          <button
            type="button"
            aria-disabled={balance !== "known"}
            onClick={() => {
              if (balance !== "known") return;
              change({ amount: debt.current_balance });
              setCopied(debt.current_balance);
            }}
            className="aria-disabled:opacity-50 min-h-11 cursor-pointer font-semibold text-texto underline underline-offset-4"
          >
            Pagué todo
          </button>
        </p>
        <Field label="Fecha del abono" error={errors.paid_on}>
          {(field) => (
            <input
              {...field}
              type="date"
              value={form.paid_on}
              onChange={(event) => change({ paid_on: event.target.value })}
              max="9999-12-31"
              className={INPUT}
            />
          )}
        </Field>
        <Field label="Nota (opcional)" error={errors.notes}>
          {(field) => (
            <input
              {...field}
              value={form.notes}
              onChange={(event) => change({ notes: event.target.value })}
              className={INPUT}
            />
          )}
        </Field>
        {errors.form && (
          <p role="alert" tabIndex={-1} className="font-medium text-error">
            {errors.form}
          </p>
        )}
        <div className="flex flex-wrap gap-2.5">
          <Button
            type="submit"
            look="primary"
            aria-disabled={save.isPending}
            className="min-h-[50px] flex-[2_1_170px]"
          >
            {save.isPending ? "Guardando…" : "Registrar abono"}
          </Button>
          <Button
            aria-disabled={save.isPending}
            onClick={() => !save.isPending && close()}
            className="min-h-[50px] flex-[1_1_110px]"
          >
            Cancelar
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
