import { type Debt, type DebtTone, dueText } from "../lib/debts";
import { formatMoney } from "../lib/money";
import { Chevron } from "./Chevron";
import { TONE_COLOR } from "./tones";

type Props = {
  debt: Debt;
  tone: DebtTone;
  onHighlight: (id: string | null) => void;
  onEdit: (debt: Debt) => void;
};

export function DebtRow({ debt, tone, onHighlight, onEdit }: Props) {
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
              aria-label={`Editar deuda con ${debt.creditor}${debt.name ? `, ${debt.name}` : ""}`}
              onClick={() => onEdit(debt)}
              className="cursor-pointer text-left outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:outline-2 focus-visible:after:outline-texto"
            >
              {debt.creditor}
            </button>
            {debt.status === "overdue" && (
              <span className="ml-2 inline-block whitespace-nowrap rounded-[3px] bg-vencida px-1.5 py-0.5 align-[1px] text-sm leading-tight tracking-normal text-fondo">
                Vencida
              </span>
            )}
          </p>
          {debt.name && <p className="text-sm text-tenue wrap-anywhere">{debt.name}</p>}
        </div>
        <div className="ml-auto min-w-0 text-right wrap-anywhere">
          <p className="text-lg font-semibold tracking-[-0.015em]">
            {formatMoney(debt.current_balance)}
          </p>
          <p className="text-sm text-tenue">{dueText(debt)}</p>
        </div>
      </div>
      <Chevron className="-rotate-90 self-center text-tenue" />
    </li>
  );
}
