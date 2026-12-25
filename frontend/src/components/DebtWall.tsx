import { formatMoney } from "../lib/money";
import type { Debt, DebtTone } from "../lib/debts";
import { TONE_COLOR } from "./tones";

type Props = {
  debts: Debt[];
  toneOf: (debt: Debt) => DebtTone;
  highlighted: string | null;
  dimmed: boolean;
};

/**
 * Franja con el tamaño relativo de cada deuda. El saldo se pasa tal cual a `flex-grow` y el
 * navegador reparte el espacio: aquí no se calcula nada. Repite lo que dice la lista, así que
 * los lectores de pantalla la omiten.
 */
export function DebtWall({ debts, toneOf, highlighted, dimmed }: Props) {
  return (
    <div
      aria-hidden="true"
      data-testid="franja"
      className="flex h-3 gap-[3px] overflow-hidden rounded-[3px] md:h-auto md:min-h-screen md:w-[clamp(190px,20.4vw,280px)] md:flex-none md:flex-col md:gap-1 md:rounded-none"
    >
      {debts.length === 0 && <div className="flex-1 bg-panel-alto" />}
      {debts.map((debt) => (
        <div
          key={debt.id}
          // Las liquidadas no tienen saldo que comparar: se reparten igual.
          style={{ flexGrow: debt.status === "settled" ? 1 : debt.current_balance }}
          className={`@container-size min-w-2 basis-0 overflow-hidden text-fondo transition-opacity md:min-h-9 ${TONE_COLOR[toneOf(debt)]} ${dimmed || (highlighted && highlighted !== debt.id) ? "opacity-30" : ""}`}
        >
          <div className="hidden h-full flex-col justify-between px-4 py-1.5 leading-tight md:flex">
            <span className="truncate font-semibold">{debt.creditor}</span>
            <span className="hidden text-sm font-medium [@container(min-height:88px)]:block">
              {formatMoney(debt.current_balance)}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
