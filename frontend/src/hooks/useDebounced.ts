import { useEffect, useState } from "react";

/** Devuelve `value` cuando deja de cambiar, para no consultar la API en cada tecla. */
export function useDebounced<T>(value: T, delay = 250): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return settled;
}
