import { useId, useRef, useState } from "react";
import { flushSync } from "react-dom";

import { useInstitutions, useSaveDebt } from "../hooks/useDebts";
import {
  changes,
  type DebtForm,
  type Errors,
  findErrors,
  fromApi,
  OPTIONAL,
  OTHER,
  toBody,
  toForm,
} from "../lib/debtForm";
import type { Debt } from "../lib/debts";
import { Button } from "./Button";
import { Chevron } from "./Chevron";
import { DeleteDebt } from "./DeleteDebt";
import { Dialog } from "./Dialog";
import { Field, INPUT } from "./Field";

type Props = { debt?: Debt; onClose: () => void; onSaved: (debt: Debt) => void };

export function DebtEditor({ debt, onClose, onSaved }: Props) {
  const titleId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [form, setForm] = useState(() => toForm(debt));
  const [errors, setErrors] = useState<Errors>({});
  const [deleting, setDeleting] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const save = useSaveDebt(debt?.id);
  // `isPending` llega un instante tarde: sin esto, un doble clic registraría dos deudas.
  const sending = useRef(false);
  const tried = useRef<string[]>([]);
  const filled = OPTIONAL.filter((field) => form[field].trim()).length;

  /** Muestra los errores y lleva el foco al primero, abriendo la sección opcional si hace falta. */
  function reject(found: Errors) {
    flushSync(() => {
      if (OPTIONAL.some((field) => found[field])) setExpanded(true);
      setErrors(found);
    });
    formRef.current?.querySelector<HTMLElement>("[aria-invalid=true], [role=alert]")?.focus();
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (sending.current) return;
    const found = findErrors(form);
    for (const field of ["due_date", "acquired_on"] as const) {
      const input = formRef.current?.elements.namedItem(field);
      if (input instanceof HTMLInputElement && input.validity.badInput) {
        found[field] = "Completa la fecha o bórrala.";
      }
    }
    if (Object.keys(found).length) return reject(found);
    const body = debt ? changes(debt, form, tried.current) : toBody(form);
    if (!Object.keys(body).length) return onClose();
    sending.current = true;
    try {
      onSaved(await save.mutateAsync(body));
    } catch (error) {
      tried.current.push(...Object.keys(body));
      reject(fromApi(error, !debt));
    } finally {
      sending.current = false;
    }
  }

  const bind = (name: keyof DebtForm) => ({
    name,
    value: form[name],
    onChange: (
      event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
    ) => {
      setForm((now) => ({ ...now, [name]: event.target.value }));
      setErrors((now) => ({ ...now, [name]: undefined }));
    },
  });

  return (
    <Dialog
      labelledBy={titleId}
      busy={save.isPending}
      onClose={onClose}
      className="mr-0 ml-auto h-dvh max-h-none w-[500px] max-w-full border-linea bg-panel md:border-l"
    >
      <form
        ref={formRef}
        noValidate
        onSubmit={submit}
        className="flex min-h-full flex-col gap-5 px-[18px] py-5 md:px-8 md:py-7"
      >
        <div className="flex items-center justify-between gap-4">
          <h2
            id={titleId}
            className="min-w-0 text-[1.6875rem] wrap-anywhere leading-[1.1] font-bold tracking-[-0.03em]"
          >
            {debt ? "Editar deuda" : "Registrar deuda"}
          </h2>
          <button
            type="button"
            aria-label="Cerrar"
            aria-disabled={save.isPending}
            onClick={() => !save.isPending && onClose()}
            className="-mr-[10px] grid size-[44px] flex-none cursor-pointer place-items-center"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 18 18"
              className="w-[18px] fill-none stroke-current stroke-[1.8]"
            >
              <path d="M2 2l14 14M16 2L2 16" />
            </svg>
          </button>
        </div>

        <CreditorField debt={debt} error={errors.creditor} {...bind("creditor")} />
        {form.creditor === OTHER && (
          <Field label="Nombre de la persona o institución" error={errors.custom_creditor_name}>
            {(field) => (
              <input
                {...field}
                {...bind("custom_creditor_name")}
                autoComplete="off"
                maxLength={120}
                className={INPUT}
              />
            )}
          </Field>
        )}
        <Field label="¿Cuánto debes hoy? (MXN)" error={errors.current_balance}>
          {(field) => (
            <input
              {...field}
              {...bind("current_balance")}
              inputMode="decimal"
              autoComplete="off"
              placeholder="$0.00"
              className={`${INPUT} min-h-[68px] text-[2rem] font-bold tracking-[-0.03em] placeholder:text-tenue`}
            />
          )}
        </Field>

        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
          className="flex min-h-12 flex-none cursor-pointer items-center justify-between gap-3 rounded-[5px] border border-linea bg-panel-alto px-4 text-left text-[0.9375rem] font-semibold"
        >
          Datos opcionales{filled > 0 && ` (${filled} con información)`}
          <Chevron className={expanded ? "rotate-180" : ""} />
        </button>
        {/* Se oculta sin quitarla, para poder validar una fecha a medias. */}
        <div
          hidden={!expanded}
          className="grid grid-cols-[repeat(auto-fit,minmax(min(10.5rem,100%),1fr))] gap-x-3 gap-y-4"
        >
          <Field label="Nombre de la deuda" error={errors.name} className="col-span-full">
            {(field) => <input {...field} {...bind("name")} maxLength={120} className={INPUT} />}
          </Field>
          <Field label="Fecha límite de pago" error={errors.due_date}>
            {(field) => (
              <input
                {...field}
                {...bind("due_date")}
                type="date"
                max="9999-12-31"
                className={INPUT}
              />
            )}
          </Field>
          <Field label="Desde cuándo la tienes" error={errors.acquired_on}>
            {(field) => (
              <input
                {...field}
                {...bind("acquired_on")}
                type="date"
                max="9999-12-31"
                className={INPUT}
              />
            )}
          </Field>
          <Field label="Importe original (MXN)" error={errors.original_amount}>
            {(field) => (
              <input
                {...field}
                {...bind("original_amount")}
                inputMode="decimal"
                className={INPUT}
              />
            )}
          </Field>
          <Field label="Interés anual (%)" error={errors.annual_rate_pct}>
            {(field) => (
              <input
                {...field}
                {...bind("annual_rate_pct")}
                inputMode="decimal"
                className={INPUT}
              />
            )}
          </Field>
          <Field label="Descripción" error={errors.description} className="col-span-full">
            {(field) => (
              <textarea
                {...field}
                {...bind("description")}
                rows={2}
                className={`${INPUT} py-2.5`}
              />
            )}
          </Field>
          <Field label="Notas" error={errors.notes} className="col-span-full">
            {(field) => (
              <textarea {...field} {...bind("notes")} rows={2} className={`${INPUT} py-2.5`} />
            )}
          </Field>
        </div>

        <div className="mt-auto flex flex-wrap gap-2.5 pt-1">
          {errors.form && (
            <p role="alert" tabIndex={-1} className="w-full font-medium text-error">
              {errors.form}
            </p>
          )}
          <Button
            type="submit"
            look="primary"
            aria-disabled={save.isPending}
            className="min-h-[52px] flex-[2_1_180px]"
          >
            {save.isPending ? "Guardando…" : debt ? "Guardar cambios" : "Registrar deuda"}
          </Button>
          <Button
            aria-disabled={save.isPending}
            onClick={() => !save.isPending && onClose()}
            className="min-h-[52px] flex-[1_1_110px]"
          >
            Cancelar
          </Button>
          {debt && (
            <button
              type="button"
              aria-disabled={save.isPending}
              onClick={() => !save.isPending && setDeleting(true)}
              className="min-h-[46px] w-full cursor-pointer font-semibold text-error aria-disabled:opacity-60"
            >
              Eliminar deuda
            </button>
          )}
        </div>
      </form>
      {debt && deleting && (
        <DeleteDebt debt={debt} onKeep={() => setDeleting(false)} onDeleted={onClose} />
      )}
    </Dialog>
  );
}

function CreditorField(
  props: { debt?: Debt; error?: string } & Pick<
    React.ComponentProps<"select">,
    "name" | "value" | "onChange"
  >,
) {
  const { debt, error, ...select } = props;
  const institutions = useInstitutions();
  const all = institutions.data ?? [];
  // Si el catálogo no está disponible, la deuda que se edita conserva su acreedor.
  const missing = debt?.creditor_id && !all.some((item) => item.id === debt.creditor_id);
  const group = (kind: string) =>
    all
      .filter((item) => item.kind === kind)
      .map((item) => (
        <option key={item.id} value={item.id}>
          {item.name}
        </option>
      ));
  return (
    <Field label="¿A quién le debes?" error={error}>
      {(field) => (
        <>
          <span className="relative">
            <select
              {...field}
              {...select}
              data-autofocus=""
              className={`${INPUT} cursor-pointer appearance-none pr-9 text-ellipsis`}
            >
              <option value="">
                {institutions.isPending ? "Cargando instituciones…" : "Elige un acreedor"}
              </option>
              <option value={OTHER}>Otros (persona u otra institución)</option>
              {missing && <option value={debt.creditor_id!}>{debt.creditor}</option>}
              <optgroup label="Bancos">{group("bank")}</optgroup>
              <optgroup label="Financieras">{group("financial")}</optgroup>
            </select>
            <Chevron className="absolute top-1/2 right-4 -translate-y-1/2 text-tenue" />
          </span>
          {institutions.isError && (
            <p className="text-tenue">
              No pudimos cargar las instituciones. Puedes escribir el nombre en «Otros».
            </p>
          )}
        </>
      )}
    </Field>
  );
}
