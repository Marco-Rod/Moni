import { useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";

import { Button } from "../components/Button";
import { DebtDetail } from "../components/DebtDetail";
import { DebtEditor } from "../components/DebtEditor";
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
  const [opened, setOpened] = useState<{ debt?: Debt; paying?: boolean } | null>(null);
  const [saved, setSaved] = useState<Debt | null>(null);
  const opener = useRef<Element | null>(null);

  function open(target: { debt?: Debt; paying?: boolean }) {
    opener.current = document.activeElement;
    setSaved(null);
    setOpened(target);
  }

  function close() {
    flushSync(() => setOpened(null));
    // Con un diálogo sobre otro, el navegador no siempre devuelve el foco. Y lo que abrió este
    // pudo desaparecer de la lista.
    const usable = opener.current?.isConnected && opener.current !== document.body;
    const target = usable ? opener.current : document.querySelector("main");
    if (target instanceof HTMLElement) target.focus();
  }

  return (
    <>
      <DebtsContent
        saved={saved}
        onFilter={() => setSaved(null)}
        onNew={() => open({})}
        onOpen={(debt) => open({ debt })}
        onPay={(debt) => open({ debt, paying: true })}
      />
      {opened?.debt && (
        <DebtDetail
          debt={opened.debt}
          paying={Boolean(opened.paying)}
          onClose={close}
          onEdited={setSaved}
          onPaid={() => setSaved(null)}
        />
      )}
      {opened && !opened.debt && (
        <DebtEditor
          onClose={close}
          onSaved={(debt) => {
            setSaved(debt);
            close();
          }}
        />
      )}
    </>
  );
}

type ContentProps = {
  /** Última deuda guardada, hasta que cambian los filtros. */
  saved: Debt | null;
  onFilter: () => void;
  onNew: () => void;
  onOpen: (debt: Debt) => void;
  onPay: (debt: Debt) => void;
};

function DebtsContent(props: ContentProps) {
  const debts = useDebts();

  const retry = <RetryButton busy={debts.isFetching} onClick={() => debts.refetch()} />;

  if (debts.data?.has_debts) return <DebtsOverview all={debts.data} {...props} />;
  // Se registró la primera deuda y la lista aún no llega: la bienvenida parecería un fallo.
  const arriving = props.saved && debts.isFetching;
  return (
    <Page>
      {arriving ? (
        <p role="status" className="text-tenue">
          La deuda se guardó. Actualizando tu lista…
        </p>
      ) : debts.data && !debts.isError ? (
        <Message title="Todavía no tienes deudas registradas">
          Para empezar solo necesitas a quién le debes y cuánto. Lo demás lo puedes agregar después.
          <Button look="primary" onClick={props.onNew} className="mt-8 block min-h-[52px]">
            Registrar mi primera deuda
          </Button>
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

/** `all` son todas las deudas con saldo, sin filtrar. */
function DebtsOverview(props: { all: DebtList } & ContentProps) {
  const { all, saved, onFilter, onNew } = props;
  const [filters, setFilters] = useState(NO_FILTERS);
  const searchRef = useRef<HTMLInputElement>(null);
  function change(values: Partial<Filters>) {
    setFilters((now) => ({ ...now, ...values }));
    onFilter();
  }
  function clear(status: Filters["status"] = "") {
    change({ search: "", status, creditor: "" });
    searchRef.current?.focus();
  }
  const settled = filters.status === "settled";
  // Se puede elegir entre los acreedores de las deudas que se están viendo.
  const selectable = useDebts(settled ? "status=settled" : "").data ?? all;
  const creditors = useMemo(() => creditorOptions(selectable.items), [selectable.items]);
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
  const updating =
    !failed && (missing || debts.isFetching || search.trim() !== filters.search.trim());
  const pending = useDebounced(updating, 300) && updating;
  const hidden =
    saved &&
    !updating &&
    !failed &&
    list?.filtered &&
    !list.items.some((debt) => debt.id === saved.id);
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
    <Page
      wall={wall}
      action={
        <Button look="primary" onClick={onNew}>
          Registrar deuda
        </Button>
      }
    >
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
          {pending ? "Actualizando…" : list ? totalLabel(list, settled) : "Total no disponible"}
        </h1>
        <p
          className={`mt-0.5 text-[clamp(min(1.625rem,12vw),8.4vw,3.875rem)] leading-[1.15] font-bold tracking-[-0.022em] wrap-anywhere md:text-[clamp(2.1875rem,4.8vw,3.875rem)] ${pending ? "opacity-40" : ""}`}
        >
          {list ? formatMoney(list.total) : "—"}
        </p>
        {list?.items.length === 0 && (
          <p className="sr-only">
            {list.filtered ? "Ninguna deuda coincide." : "Todas tus deudas están liquidadas."}
          </p>
        )}
      </div>
      <DebtFilters
        filters={{ ...filters, creditor }}
        creditors={creditors}
        searchRef={searchRef}
        onChange={change}
      />
      {/* La región existe desde antes, para que los lectores de pantalla anuncien el mensaje. */}
      <div role="status">
        {hidden && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-linea-fuerte bg-panel-alto px-4 py-3">
            <p>La deuda se guardó, pero no coincide con los filtros.</p>
            <Button onClick={() => clear(saved.status === "settled" ? "settled" : "")}>
              {saved.status === "settled" ? "Ver liquidadas" : "Ver todas"}
            </Button>
          </div>
        )}
      </div>
      {list?.items.length === 0 ? (
        list.filtered ? (
          <EmptyList
            title="Ninguna deuda coincide"
            text="Prueba con otra palabra o quita los filtros para ver todas."
            action="Quitar filtros"
            dimmed={pending}
            onAction={() => clear()}
          />
        ) : (
          <EmptyList
            title="Todas tus deudas están liquidadas"
            text="Aquí aparecerán las que registres. Las que ya pagaste siguen guardadas."
            action="Ver liquidadas"
            dimmed={pending}
            onAction={() => clear("settled")}
          />
        )
      ) : (
        <ul
          role="list"
          aria-label="Deudas"
          aria-busy={pending}
          className={`mt-6 flex flex-col gap-2 ${pending ? "opacity-40" : ""}`}
        >
          {list?.items.map((debt) => (
            <DebtRow
              key={debt.id}
              debt={debt}
              tone={toneOf(debt)}
              onHighlight={setHighlighted}
              onOpen={props.onOpen}
              onPay={props.onPay}
            />
          ))}
        </ul>
      )}
      {!settled && (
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
      )}
    </Page>
  );
}

function totalLabel({ filtered, items }: DebtList, settled: boolean): string {
  if (settled) return "Saldo de tus deudas liquidadas";
  if (!filtered) return "Total de tus deudas";
  if (items.length === 1) return "Total de la deuda filtrada";
  return `Total de las ${items.length || ""} deudas filtradas`.replace("  ", " ");
}

type EmptyListProps = {
  title: string;
  text: string;
  action: string;
  dimmed: boolean;
  onAction: () => void;
};

function EmptyList({ title, text, action, dimmed, onAction }: EmptyListProps) {
  return (
    <section className={`max-w-[520px] py-10 md:py-14 ${dimmed ? "opacity-40" : ""}`}>
      <h2 className="text-[clamp(1.625rem,2.8vw,2.25rem)] leading-[1.1] font-bold tracking-[-0.03em]">
        {title}
      </h2>
      <p className="mt-3 mb-6 text-[1.0625rem] text-tenue">{text}</p>
      <Button onClick={onAction}>{action}</Button>
    </section>
  );
}

type PageProps = { wall?: React.ReactNode; action?: React.ReactNode; children: React.ReactNode };

function Page({ wall, action, children }: PageProps) {
  return (
    <div className="grid min-h-screen grid-rows-[auto_auto_1fr] md:grid-cols-[auto_minmax(0,1fr)] md:grid-rows-[auto_1fr]">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-[16px] max-md:border-b max-md:border-linea max-md:py-2.5 md:col-start-2 md:px-[clamp(28px,3vw,40px)] md:pt-[22px]">
        <p className="flex min-h-11 items-center text-[23px] leading-none font-semibold tracking-[-0.03em] md:text-[29px]">
          Moni
        </p>
        {action}
      </header>
      {wall && (
        <div className="max-md:px-[16px] max-md:pt-6 md:col-start-1 md:row-span-2 md:row-start-1 md:flex">
          {wall}
        </div>
      )}
      <main
        tabIndex={-1}
        className="min-w-0 px-[16px] pt-5 pb-8 outline-none max-md:row-start-3 md:col-start-2 md:px-[clamp(28px,3vw,40px)] md:pt-6 md:pb-10"
      >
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
