import { type Debt, type DebtTone, dueText } from "../lib/debts";
import { formatMoney } from "../lib/money";
import { Button } from "./Button";
import { Chevron } from "./Chevron";
import { StatusTag } from "./StatusTag";
import { TONE_COLOR } from "./tones";

type Props = {
  debt: Debt;
  tone: DebtTone;
  onHighlight: (id: string | null) => void;
  onOpen: (debt: Debt) => void;
  onPay: (debt: Debt) => void;
};

export function DebtRow({ debt, tone, onHighlight, onOpen, onPay }: Props) {
  const who = debt.name ? `${debt.creditor}, ${debt.name}` : debt.creditor;
  return (
    <li
      onMouseEnter={() => onHighlight(debt.id)}
      onMouseLeave={() => onHighlight(null)}
      className="relative flex gap-[12px] rounded-lg border border-linea hover:border-linea-fuerte bg-panel px-[16px] py-3.5 md:gap-4"
    >
      <span aria-hidden="true" className={`w-[12px] flex-none rounded-[1px] ${TONE_COLOR[tone]}`} />
      <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <div className="min-w-0">
          <p className="text-[1.0625rem] font-semibold tracking-[-0.01em] wrap-anywhere">
            {/* El botón ocupa toda la fila, sin encerrar el resto del texto. */}
            <button
              type="button"
              aria-label={`Ver deuda con ${who}`}
              onClick={() => onOpen(debt)}
              className="cursor-pointer text-left outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:outline-2 focus-visible:after:outline-texto"
            >
              {debt.creditor}
            </button>
            <StatusTag debt={debt} className="ml-2" />
          </p>
          {debt.name && <p className="text-sm text-tenue wrap-anywhere">{debt.name}</p>}
        </div>
        <div className="min-w-0 wrap-anywhere max-sm:w-full sm:ml-auto sm:text-right">
          <p className="text-lg font-semibold tracking-[-0.015em]">
            {formatMoney(debt.current_balance)}
          </p>
          <p className="text-sm text-tenue">{dueText(debt)}</p>
        </div>
      </div>
      {debt.status === "settled" ? (
        <Chevron className="-rotate-90 self-center text-tenue" />
      ) : (
        // Por encima del botón que ocupa toda la fila.
        <Button
          aria-label={`Abonar a ${who}`}
          onClick={() => onPay(debt)}
          className="relative self-center px-[14px]! text-[0.9375rem]!"
        >
          Abonar
        </Button>
      )}
    </li>
  );
}
