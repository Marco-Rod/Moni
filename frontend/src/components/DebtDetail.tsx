import { useEffect, useId, useState } from "react";

import { useDebounced } from "../hooks/useDebounced";
import { isGone, useDebt, usePayments } from "../hooks/usePayments";
import { toForm } from "../lib/debtForm";
import { type Debt, dueText, formatDate } from "../lib/debts";
import { formatMoney } from "../lib/money";
import { Button } from "./Button";
import { DebtEditor } from "./DebtEditor";
import { Dialog } from "./Dialog";
import { DialogHeader } from "./DialogHeader";
import { PaymentEditor } from "./PaymentEditor";
import { StatusTag } from "./StatusTag";

type Props = {
  debt: Debt;
  /** Se abrió con «Abonar» desde la lista: cancelar regresa a ella. */
  paying: boolean;
  onClose: () => void;
  onEdited: (debt: Debt) => void;
  onPaid: () => void;
};

export function DebtDetail({ debt: listed, paying, onClose, onEdited, onPaid }: Props) {
  const titleId = useId();
  const current = useDebt(listed);
  const debt = current.data;
  const [open, setOpen] = useState<"pay" | "edit" | null>(null);
  const [message, setMessage] = useState("");
  const [fromList, setFromList] = useState(paying);
  // Después de montar, para que quede encima de este diálogo y no debajo.
  useEffect(() => {
    if (paying) setOpen("pay");
  }, [paying]);

  function show(dialog: "pay" | "edit") {
    setMessage("");
    setOpen(dialog);
  }

  const gone = isGone(current.error);
  return (
    <Dialog
      labelledBy={titleId}
      busy={false}
      onClose={onClose}
      className="mr-0 ml-auto h-dvh max-h-none w-[500px] max-w-full border-linea bg-panel md:border-l"
    >
      <div className="flex flex-col gap-6 px-[18px] py-5 md:px-8 md:py-7">
        <DialogHeader id={titleId} title={debt.creditor} onClose={onClose} />
        <section aria-label="Saldo">
          {debt.name && <p className="-mt-4 mb-4 text-tenue wrap-anywhere">{debt.name}</p>}
          <p className="text-tenue">{debt.status === "settled" ? "Ya no debes" : "Debes"}</p>
          <p className="text-[clamp(min(1.625rem,11vw),9vw,2.75rem)] leading-[1.15] font-bold tracking-[-0.022em] wrap-anywhere">
            {formatMoney(debt.current_balance)}
          </p>
          <p className="mt-1 text-tenue">
            <StatusTag debt={debt} className="mr-2" />
            {dueText(debt)}
          </p>
          {/* Existe desde antes, para que los lectores de pantalla anuncien el mensaje. */}
          <p role="status" className="font-medium not-empty:mt-4">
            {message}
          </p>
          {current.isError && (
            <p role="alert" className="mt-4 font-medium text-error">
              {gone
                ? "Esta deuda ya no existe."
                : "No pudimos actualizar esta deuda. Estos datos pueden no estar al día."}
            </p>
          )}
          {!gone && (
            <div className="mt-5 flex flex-wrap gap-2.5">
              {debt.status !== "settled" && (
                <Button
                  look="primary"
                  onClick={() => show("pay")}
                  className="min-h-[50px] flex-[2_1_170px]"
                >
                  Abonar
                </Button>
              )}
              <Button onClick={() => show("edit")} className="min-h-[50px] flex-[1_1_110px]">
                Editar
              </Button>
            </div>
          )}
        </section>
        {!gone && <History debtId={debt.id} />}
        <Facts debt={debt} />
      </div>
      {open === "pay" && (
        <PaymentEditor
          debt={debt}
          onClose={() => (fromList ? onClose() : setOpen(null))}
          onSaved={(saved) => {
            onPaid();
            setFromList(false);
            setOpen(null);
            setMessage(
              saved.debt.status === "settled"
                ? "Abono registrado. ¡Terminaste de pagar esta deuda!"
                : "Abono registrado. Este es tu saldo nuevo.",
            );
          }}
        />
      )}
      {open === "edit" && (
        <DebtEditor
          debt={debt}
          onClose={() => setOpen(null)}
          onDeleted={onClose}
          onSaved={(saved) => {
            onEdited(saved);
            setOpen(null);
            setMessage("Cambios guardados.");
          }}
        />
      )}
    </Dialog>
  );
}

function History({ debtId }: { debtId: string }) {
  const id = useId();
  const payments = usePayments(debtId);
  const slow = useDebounced(payments.isFetching, 300) && payments.isFetching;
  const list = payments.data;
  return (
    <section aria-labelledby={id} aria-busy={slow}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h3 id={id} className="text-lg font-semibold">
          Abonos
        </h3>
        {list && list.items.length > 0 && (
          <p className="text-tenue wrap-anywhere">
            {slow ? "Actualizando…" : `Has abonado ${formatMoney(list.total)}`}
          </p>
        )}
      </div>
      {payments.isError && !isGone(payments.error) && (
        <div role="alert" className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p className="font-medium text-error">
            {list
              ? "No pudimos actualizar los abonos. Pueden no estar al día."
              : "No pudimos cargar los abonos."}
          </p>
          <Button onClick={() => payments.refetch()}>Reintentar</Button>
        </div>
      )}
      {!list && !payments.isError && <p className="mt-2 text-tenue">Cargando abonos…</p>}
      {list?.items.length === 0 && <p className="mt-2 text-tenue">Todavía no hay abonos.</p>}
      {list && list.items.length > 0 && (
        <ul
          role="list"
          aria-label="Historial de abonos"
          className={`mt-3 border-t border-linea ${slow ? "opacity-40" : ""}`}
        >
          {list.items.map((payment) => (
            <li
              key={payment.id}
              className="flex flex-wrap items-baseline justify-between gap-x-4 border-b border-linea py-2.5"
            >
              <span>{formatDate(payment.paid_on)}</span>
              <span className="ml-auto font-semibold wrap-anywhere">
                {formatMoney(payment.amount)}
              </span>
              {payment.notes && (
                <span className="w-full text-sm text-tenue wrap-anywhere">{payment.notes}</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Los datos opcionales que tiene la deuda. */
function Facts({ debt }: { debt: Debt }) {
  const id = useId();
  const rate = toForm(debt).annual_rate_pct;
  const facts = [
    ["Importe original", debt.original_amount && formatMoney(debt.original_amount)],
    ["La tienes desde", debt.acquired_on && formatDate(debt.acquired_on)],
    ["Interés anual", rate && `${rate}%`],
    ["Descripción", debt.description],
    ["Notas", debt.notes],
  ].filter(([, value]) => value);
  if (!facts.length) return null;
  return (
    <section aria-labelledby={id}>
      <h3 id={id} className="text-lg font-semibold">
        Más datos
      </h3>
      <dl className="mt-2 flex flex-col gap-2.5">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt className="text-sm text-tenue">{label}</dt>
            <dd className="whitespace-pre-line wrap-anywhere">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
