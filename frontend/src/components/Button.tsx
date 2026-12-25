const LOOK = {
  primary: "bg-texto text-fondo",
  danger: "bg-vencida text-fondo",
  secondary: "border border-linea-fuerte bg-boton text-texto",
};

type Props = React.ComponentProps<"button"> & { look?: keyof typeof LOOK };

export function Button({ look = "secondary", className = "", ...props }: Props) {
  return (
    <button
      type="button"
      className={`min-h-11 cursor-pointer rounded-[5px] px-5 text-base font-semibold aria-disabled:opacity-60 ${LOOK[look]} ${className}`}
      {...props}
    />
  );
}
