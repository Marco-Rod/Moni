import { useId } from "react";

type Props = {
  label: string;
  error?: string;
  className?: string;
  children: (props: {
    id: string;
    "aria-invalid": boolean;
    "aria-describedby"?: string;
  }) => React.ReactNode;
};

export const INPUT =
  "min-h-[48px] w-full min-w-0 rounded-[5px] border border-borde-campo bg-fondo px-3.5 text-base aria-invalid:border-error";

/** Une etiqueta, campo y error para que los lectores de pantalla los lean juntos. */
export function Field({ label, error, className = "", children }: Props) {
  const id = useId();
  return (
    <div className={`flex min-w-0 flex-col gap-1.5 text-[0.9375rem] ${className}`}>
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      {children({
        id,
        "aria-invalid": Boolean(error),
        "aria-describedby": error ? `${id}-error` : undefined,
      })}
      {error && (
        <p id={`${id}-error`} className="font-medium text-error">
          {error}
        </p>
      )}
    </div>
  );
}
