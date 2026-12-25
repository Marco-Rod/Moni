const BASE = "/api";

/** Error que la API explica. `fields` relaciona cada mensaje con su campo. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  if (!res.ok) throw await toError(res);
  return (res.status === 204 ? undefined : await res.json()) as T;
}

/** Formatos en `docs/architecture.md`, sección «Errores de la API». */
async function toError(res: Response): Promise<ApiError> {
  const detail = (await res.json().catch(() => null))?.detail;
  const fallback = `API ${res.status}: ${res.statusText}`;
  if (!Array.isArray(detail)) {
    return new ApiError(res.status, typeof detail === "string" ? detail : fallback);
  }
  const fields: Record<string, string> = {};
  for (const { field, message } of detail) if (field) fields[field] ??= message;
  return new ApiError(res.status, detail.find((e) => !e.field)?.message ?? "", fields);
}
