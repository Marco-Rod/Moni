# Frontend (Moni web)

React 18 + TypeScript + Vite + Tailwind 4 + TanStack Query. Decisión: `docs/decisions/0005-frontend-stack.md`.

```bash
make up                 # http://localhost:5173
```

- Las llamadas van a `/api/*`; Vite las reenvía al backend quitando el prefijo.
- Dinero: la API lo manda como string decimal. Solo formatear con `src/lib/money.ts`.
- Instalación reproducible: ejecuta `npm ci` en esta carpeta. Para actualizar dependencias, usa `npm install` y commitea los cambios de `package-lock.json`.
