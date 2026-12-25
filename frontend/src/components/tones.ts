import type { DebtTone } from "../lib/debts";

export const TONE_COLOR: Record<DebtTone, string> = {
  bank: "bg-banco",
  financial: "bg-financiera",
  other: "bg-otro",
  overdue: "bg-vencida",
  settled: "bg-sin-tipo",
  unknown: "bg-sin-tipo",
};

export const TONE_LABEL: Record<Exclude<DebtTone, "settled" | "unknown">, string> = {
  bank: "Bancos",
  financial: "Financieras",
  other: "Otros",
  overdue: "Vencidas",
};
