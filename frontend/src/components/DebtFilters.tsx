import type { RefObject } from "react";

import { type Filters, SORTS, STATUSES } from "../lib/filters";

type Props = {
  filters: Filters;
  creditors: { value: string; label: string }[];
  searchRef: RefObject<HTMLInputElement>;
  onChange: (change: Partial<Filters>) => void;
};

const BOX = "rounded-[4px] border border-linea bg-panel-alto";

export function DebtFilters({ filters, creditors, searchRef, onChange }: Props) {
  return (
    <section
      aria-label="Buscar, filtrar y ordenar"
      className="mt-6 flex flex-wrap justify-between gap-2 md:gap-3.5"
    >
      <input
        ref={searchRef}
        type="search"
        aria-label="Buscar deudas"
        placeholder="Buscar por acreedor, nombre o descripción"
        maxLength={200}
        value={filters.search}
        onChange={(event) => onChange({ search: event.target.value })}
        className={`${BOX} min-h-[46px] w-full px-4 text-ellipsis placeholder:text-tenue`}
      />
      <div role="group" aria-label="Estado" className={`${BOX} flex flex-wrap p-1 max-md:w-full`}>
        {Object.entries(STATUSES).map(([value, label]) => {
          const selected = filters.status === value;
          return (
            <button
              key={value}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange({ status: value as Filters["status"] })}
              className={`min-h-[38px] flex-auto cursor-pointer rounded-[3px] px-2 text-[0.9375rem] font-semibold md:px-4 ${selected ? "bg-texto text-fondo" : "text-tenue"}`}
            >
              {label}
            </button>
          );
        })}
      </div>
      <div className="flex min-w-0 flex-wrap gap-2 max-md:w-full">
        <Select
          label="Acreedor"
          value={filters.creditor}
          onChange={(creditor) => onChange({ creditor })}
          options={[{ value: "", label: "Acreedor: todos" }, ...creditors]}
        />
        <Select
          label="Orden"
          value={filters.sort}
          onChange={(sort) => onChange({ sort: sort as Filters["sort"] })}
          options={Object.entries(SORTS).map(([value, label]) => ({ value, label }))}
        />
      </div>
    </section>
  );
}

function Select(props: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <span className="relative min-w-[8.5rem] flex-1 md:w-[205px] md:flex-none">
      <select
        aria-label={props.label}
        value={props.value}
        onChange={(event) => props.onChange(event.target.value)}
        className={`${BOX} min-h-12 w-full cursor-pointer appearance-none pr-8 pl-3.5 text-[0.9375rem] font-semibold text-ellipsis`}
      >
        {props.options.map((option) => (
          <option key={option.value} value={option.value} className="bg-panel-alto">
            {option.label}
          </option>
        ))}
      </select>
      <svg
        aria-hidden="true"
        viewBox="0 0 10 7"
        className="pointer-events-none absolute top-1/2 right-3.5 w-2.5 -translate-y-1/2 fill-none stroke-tenue stroke-[1.6]"
      >
        <path d="M1 1l4 4 4-4" />
      </svg>
    </span>
  );
}
