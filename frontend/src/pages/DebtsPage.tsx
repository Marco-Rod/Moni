import { useMemo, useRef, useState } from "react";

import { DebtFilters } from "../components/DebtFilters";
import { DebtRow } from "../components/DebtRow";
import { DebtWall } from "../components/DebtWall";
import { TONE_COLOR, TONE_LABEL } from "../components/tones";
import { useDebounced } from "../hooks/useDebounced";
import { useDebts, useInstitutions } from "../hooks/useDebts";
import { type Debt, type DebtList, debtTone } from "../lib/debts";
import { creditorOptions, type Filters, NO_FILTERS, toParams } from "../lib/filters";
import { formatMoney } from "../lib/money";

export function DebtsPage() {
  const debts = useDebts();

  const retry = <RetryButton busy={debts.isFetching} onClick={() => debts.refetch()} />;

  if (debts.data?.has_debts) return <DebtsOverview all={debts.data} />;
  return (
    <Page>
      {debts.data && !debts.isError ? (
        <Message title="Todavía no tienes deudas registradas">
          Cuando registres la primera, aquí verás a quién le debes, cuánto y para cuándo.
        </Message>
      ) : debts.errorUpdateCount > 0 ? (
        <Message title="No pudimos cargar tus deudas" alert>
          Revisa que la API de Moni esté encendida y vuelve a intentarlo.
          <div className="mt-6">{retry}</div>
        </Message>
      ) : (
        <p role="status" className="text-tenue">
          Cargando tus deudas…
        </p>
      )}
    </Page>
  );
}

/** `all` son todas las deudas, sin filtrar: de ahí salen los acreedores que se pueden elegir. */
function DebtsOverview({ all }: { all: DebtList }) {
  const [filters, setFilters] = useState(NO_FILTERS);
  const change = (values: Partial<Filters>) => setFilters((now) => ({ ...now, ...values }));
  const searchRef = useRef<HTMLInputElement>(null);
  const creditors = useMemo(() => creditorOptions(all.items), [all.items]);
  // Si el acreedor elegido ya no tiene deudas, deja de filtrar.
  const creditor = creditors.some((o) => o.value === filters.creditor) ? filters.creditor : "";
  const typed = useDebounced(filters.search);
  const search = filters.search.trim() ? typed : "";

  const debts = useDebts(toParams({ ...filters, creditor, search }, creditors));
  const missing = !debts.data || debts.isPlaceholderData;
  const failed = debts.isError || (missing && debts.errorUpdateCount > 0);
  // Los datos provisionales son de la consulta anterior: tras un fallo no se muestran, y si la
  // respuesta tarda, se marcan como pendientes.
  const list = failed && missing ? undefined : debts.data;
  const updating = !failed && (missing || search.trim() !== filters.search.trim());
  const pending = useDebounced(updating, 300) && updating;
  const institutions = useInstitutions();
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const kinds = useMemo(
    () => new Map(institutions.data?.map((item) => [item.id, item.kind])),
    [institutions.data],
  );
  const toneOf = (debt: Debt) => debtTone(debt, kinds);
  const wall = (
    <DebtWall
      debts={list?.items ?? []}
      toneOf={toneOf}
      highlighted={highlighted}
      dimmed={pending}
    />
  );

  return (
    <Page wall={wall}>
      {failed && (
        <ErrorNotice
          text={
            list
              ? "No pudimos actualizar tus deudas. Estos datos pueden no estar al día."
              : "No pudimos consultar tus deudas con esta búsqueda."
          }
        >
          <RetryButton busy={debts.isFetching} onClick={() => debts.refetch()} />
        </ErrorNotice>
      )}
      <div aria-live="polite" aria-atomic="true" aria-busy={pending}>
        <h1 className="text-tenue">
          {pending ? "Actualizando…" : list ? totalLabel(list) : "Total no disponible"}
        </h1>
        <p
          className={`mt-0.5 text-[clamp(min(1.625rem,12vw),8.4vw,3.875rem)] leading-[1.15] font-bold tracking-[-0.022em] wrap-anywhere md:text-[clamp(2.1875rem,4.8vw,3.875rem)] ${pending ? "opacity-40" : ""}`}
        >
          {list ? formatMoney(list.total) : "—"}
        </p>
        {list?.items.length === 0 && <p className="sr-only">Ninguna deuda coincide.</p>}
      </div>
      <DebtFilters
        filters={{ ...filters, creditor }}
        creditors={creditors}
        searchRef={searchRef}
        onChange={change}
      />
      {list?.items.length === 0 ? (
        <NoMatches
          dimmed={pending}
          onClear={() => {
            change({ search: "", status: "", creditor: "" });
            searchRef.current?.focus();
          }}
        />
      ) : (
        <ul
          role="list"
          aria-label="Deudas"
          aria-busy={pending}
          className={`mt-6 flex flex-col gap-2 ${pending ? "opacity-40" : ""}`}
        >
          {list?.items.map((debt) => (
            <DebtRow key={debt.id} debt={debt} tone={toneOf(debt)} onHighlight={setHighlighted} />
          ))}
        </ul>
      )}
      <ul
        role="list"
        aria-label="Significado de los colores"
        className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-tenue"
      >
        {Object.entries(TONE_LABEL).map(([tone, label]) => (
          <li key={tone} className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className={`size-[11px] ${TONE_COLOR[tone as keyof typeof TONE_LABEL]}`}
            />
            {label}
          </li>
        ))}
      </ul>
    </Page>
  );
}

function totalLabel({ filtered, items }: DebtList): string {
  if (!filtered) return "Total de tus deudas";
  if (items.length === 1) return "Total de la deuda filtrada";
  return `Total de las ${items.length || ""} deudas filtradas`.replace("  ", " ");
}

function NoMatches({ dimmed, onClear }: { dimmed: boolean; onClear: () => void }) {
  return (
    <section className={`max-w-[520px] py-10 md:py-14 ${dimmed ? "opacity-40" : ""}`}>
      <h2 className="text-[clamp(1.625rem,2.8vw,2.25rem)] leading-[1.1] font-bold tracking-[-0.03em]">
        Ninguna deuda coincide
      </h2>
      <p className="mt-3 mb-6 text-[1.0625rem] text-tenue">
        Prueba con otra palabra o quita los filtros para ver todas.
      </p>
      <Button onClick={onClear}>Quitar filtros</Button>
    </section>
  );
}

function Page({ wall, children }: { wall?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <header className="border-b border-linea px-4 py-4 text-[23px] leading-none font-semibold tracking-[-0.03em] md:hidden">
        Moni
      </header>
      {wall && <div className="contents max-md:block max-md:px-[16px] max-md:pt-6">{wall}</div>}
      <main className="min-w-0 flex-1 px-[16px] pt-5 pb-8 md:px-[clamp(28px,3vw,40px)] md:pt-[30px] md:pb-10">
        <p
          aria-hidden="true"
          className="mb-8 hidden text-[29px] leading-none font-semibold tracking-[-0.03em] md:block"
        >
          Moni
        </p>
        {children}
      </main>
    </div>
  );
}

/** Sigue montado mientras reintenta, para no perder el foco del teclado. */
function RetryButton({ busy, onClick }: { busy: boolean; onClick: () => void }) {
  return (
    <Button aria-disabled={busy} onClick={() => !busy && onClick()}>
      {busy ? "Reintentando…" : "Reintentar"}
    </Button>
  );
}

function Button(props: React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      className="min-h-11 cursor-pointer rounded-[5px] border border-linea-fuerte bg-boton px-5 text-base font-semibold text-texto"
      {...props}
    />
  );
}

function ErrorNotice({ text, children }: { text: string; children: React.ReactNode }) {
  return (
    <div
      role="alert"
      className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-vencida bg-panel-alto px-4 py-3"
    >
      <p>{text}</p>
      {children}
    </div>
  );
}

function Message(props: { title: string; alert?: boolean; children: React.ReactNode }) {
  return (
    <section role={props.alert ? "alert" : undefined} className="max-w-[640px] py-5 md:py-9">
      <h1 className="text-[clamp(2.125rem,4.4vw,3.5rem)] leading-[1.05] font-bold tracking-[-0.035em] text-balance">
        {props.title}
      </h1>
      <div className="mt-5 max-w-[44ch] text-lg text-tenue">{props.children}</div>
    </section>
  );
}
