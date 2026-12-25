import type { Debt } from "../lib/debts";

const TAG = {
  active: null,
  overdue: { label: "Vencida", look: "bg-vencida text-fondo" },
  settled: { label: "Liquidada", look: "bg-sin-tipo text-fondo" },
};

export function StatusTag({ debt, className = "" }: { debt: Debt; className?: string }) {
  const tag = TAG[debt.status];
  if (!tag) return null;
  return (
    <span
      className={`inline-block rounded-[3px] px-1.5 py-0.5 align-[1px] text-sm leading-tight font-semibold tracking-normal whitespace-nowrap ${tag.look} ${className}`}
    >
      {tag.label}
    </span>
  );
}
