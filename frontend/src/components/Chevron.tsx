/** Flecha hacia abajo; se gira con `className`. */
export function Chevron({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 10 7"
      className={`pointer-events-none w-[11px] flex-none fill-none stroke-current stroke-[1.6] ${className}`}
    >
      <path d="M1 1l4 4 4-4" />
    </svg>
  );
}
