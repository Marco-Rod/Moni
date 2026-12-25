type Props = { id: string; title: string; busy?: boolean; onClose: () => void };

export function DialogHeader({ id, title, busy = false, onClose }: Props) {
  return (
    <div className="flex items-center justify-between gap-4">
      <h2
        id={id}
        className="min-w-0 text-[1.6875rem] leading-[1.1] font-bold tracking-[-0.03em] wrap-anywhere"
      >
        {title}
      </h2>
      <button
        type="button"
        aria-label="Cerrar"
        aria-disabled={busy}
        onClick={() => !busy && onClose()}
        className="-mr-[10px] grid size-[44px] flex-none cursor-pointer place-items-center"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 18 18"
          className="w-[18px] fill-none stroke-current stroke-[1.8]"
        >
          <path d="M2 2l14 14M16 2L2 16" />
        </svg>
      </button>
    </div>
  );
}
