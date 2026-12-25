import { useEffect, useId, useRef, useState } from "react";

import { useDeleteDebt } from "../hooks/useDebts";
import { usePayments } from "../hooks/usePayments";
import type { Debt } from "../lib/debts";
import { formatMoney } from "../lib/money";
import { Button } from "./Button";
import { Dialog } from "./Dialog";

type Props = { debt: Debt; onKeep: () => void; onDeleted: () => void };

/** Confirmación para eliminar. El foco empieza en la opción que no borra nada. */
export function DeleteDebt({ debt, onKeep, onDeleted }: Props) {
  const id = useId();
  const payments = usePayments(debt.id).data?.items.length;
  const remove = useDeleteDebt(debt.id);
  const sending = useRef(false);
  const [failed, setFailed] = useState(false);
  // Este botón puede quedar justo donde estaba el que abrió la confirmación: sin la espera, un
  // doble clic borraría la deuda.
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setReady(true), 700);
    return () => clearTimeout(timer);
  }, []);

  async function confirm() {
    if (!ready || sending.current) return;
    sending.current = true;
    setFailed(false);
    try {
      await remove.mutateAsync();
      onDeleted();
    } catch {
      setFailed(true);
    } finally {
      sending.current = false;
    }
  }

  return (
    <Dialog
      role="alertdialog"
      labelledBy={`${id}-title`}
      describedBy={`${id}-text`}
      busy={remove.isPending}
      onClose={onKeep}
      className="m-auto w-[480px] max-w-[calc(100%-32px)] rounded-lg border border-linea-fuerte bg-panel-alto"
    >
      <div className="p-[22px] md:p-[26px]">
        <h2
          id={`${id}-title`}
          className="text-[1.5625rem] leading-[1.15] font-bold tracking-[-0.03em] text-balance wrap-anywhere"
        >
          ¿Eliminar la deuda con {debt.creditor}?
        </h2>
        <div id={`${id}-text`}>
          <p className="mt-2.5 mb-4 text-tenue">{lost(payments)}</p>
          <p className="flex flex-wrap items-baseline justify-between gap-x-4 rounded-md border border-linea bg-panel px-4 py-3 wrap-anywhere">
            <span className="min-w-0">{debt.name ?? debt.creditor}</span>
            <span className="ml-auto text-lg font-semibold">
              {formatMoney(debt.current_balance)}
            </span>
          </p>
        </div>
        {failed && (
          <p role="alert" className="mt-4 font-medium text-error">
            No pudimos eliminar la deuda. Revisa que la API de Moni esté encendida.
          </p>
        )}
        <div className="mt-5 flex flex-wrap gap-2.5">
          <Button
            data-autofocus=""
            aria-disabled={remove.isPending}
            onClick={() => !remove.isPending && onKeep()}
            className="min-h-[50px] flex-[1_1_150px]"
          >
            Conservar
          </Button>
          <Button
            look="danger"
            aria-disabled={!ready || remove.isPending}
            onClick={confirm}
            className="min-h-[50px] flex-[1_1_150px]"
          >
            {remove.isPending ? "Eliminando…" : "Eliminar deuda"}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

/** `payments` no existe si todavía no se sabe cuántos hay. */
function lost(payments?: number): string {
  if (payments === 0) return "Se borrará el registro y no podrás recuperarlo.";
  const what =
    payments === undefined
      ? "todos sus abonos"
      : payments === 1
        ? "su abono"
        : `sus ${payments} abonos`;
  return `Se borrará el registro junto con ${what}, y no podrás recuperarlos.`;
}
