import { type Debt, type DebtTone, dueText } from "../lib/debts";
import { formatMoney } from "../lib/money";
import { TONE_COLOR } from "./tones";

type Props = { debt: Debt; tone: DebtTone; onHighlight: (id: string | null) => void };

export function DebtRow({ debt, tone, onHighlight }: Props) {
  return (
    <li
      onMouseEnter={() => onHighlight(debt.id)}
      onMouseLeave={() => onHighlight(null)}
      className="flex gap-3 rounded-lg border border-linea bg-panel px-4 py-3.5 md:gap-4"
    >
      <span aria-hidden="true" className={`w-3 flex-none rounded-[1px] ${TONE_COLOR[tone]}`} />
      <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <div className="min-w-0">
          <p className="text-[17px] font-semibold tracking-[-0.01em] wrap-anywhere">
            {debt.creditor}
            {debt.status === "overdue" && (
              <span className="ml-2 inline-block rounded-[3px] bg-vencida px-1.5 py-0.5 align-[1px] text-sm leading-tight tracking-normal text-fondo">
                Vencida
              </span>
            )}
          </p>
          {debt.name && <p className="text-sm text-tenue wrap-anywhere">{debt.name}</p>}
        </div>
        <div className="ml-auto text-right">
          <p className="text-lg font-semibold tracking-[-0.015em]">
            {formatMoney(debt.current_balance)}
          </p>
          <p className="text-sm text-tenue">{dueText(debt)}</p>
        </div>
      </div>
    </li>
  );
}
