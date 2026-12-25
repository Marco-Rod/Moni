import { useEffect, useLayoutEffect, useRef } from "react";

type Props = {
  labelledBy: string;
  /** El foco empieza en el elemento con `data-autofocus`, si hay uno. */
  children: React.ReactNode;
  /** Mientras guarda no se puede cerrar, para no dejar dudas de si se guardó. */
  busy: boolean;
  onClose: () => void;
  className: string;
};

/** `<dialog>` nativo: el navegador atrapa el foco, atiende Esc y devuelve el foco al cerrar. */
export function Dialog({ labelledBy, busy, onClose, className, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const latest = useRef({ busy, onClose });
  useEffect(() => {
    latest.current = { busy, onClose };
  });

  // Se cierra antes de quitarlo de la página; si no, el navegador no devuelve el foco.
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      onClose={(event) => {
        // Chrome cierra a la fuerza con un segundo Esc, aunque se cancele el evento anterior.
        if (event.currentTarget.open) return;
        if (latest.current.busy) event.currentTarget.showModal();
        else latest.current.onClose();
      }}
      className={`text-texto backdrop:bg-[rgb(8_6_2/0.7)] ${className}`}
    >
      {children}
    </dialog>
  );
}
