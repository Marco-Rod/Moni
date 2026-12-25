# Frontend (Moni web)

React 18 + TypeScript + Vite + Tailwind 4 + TanStack Query. Decisión: `docs/decisions/0005-frontend-stack.md`.

```bash
make up                 # http://localhost:5173
```

- Las llamadas van a `/api/*`; Vite las reenvía al backend quitando el prefijo.
- Dinero: la API lo manda como string decimal. Solo formatear con `src/lib/money.ts`.
- Los colores y la tipografía se definen en `src/index.css`. La fuente (Instrument Sans) se sirve desde la app, para no hacer peticiones a terceros.
- Cada color indica el tipo de acreedor, y el rojo, que la deuda está vencida. Siempre hay un texto que dice lo mismo.
- Pruebas: `npm test` (Vitest y Testing Library), incluidas en `make front-check`.
- Instalación reproducible: ejecuta `npm ci` en esta carpeta. Para actualizar dependencias, usa `npm install` y commitea los cambios de `package-lock.json`.
