# IA Wrapped — MCP Local + Portal Web (Dual Mode: Pro & Caos)

Analiza tu año con herramientas de IA (T3 Code, Antigravity, Claude Code, Codex, Cursor) **100% en local**, genera tus tarjetas 9:16 en PNG (`1080×1920`), descubre tu peor o más gracioso prompt en la cámara forense (`/investigate`) y compara métricas sanitizadas en **Wrapped Party** (`/party`).

> Nota de privacidad: el repositorio incluye únicamente **datos de prueba sintéticos (`Demo`)**. Tus historiales SQLite reales nunca se suben al repositorio; el servidor MCP los procesa localmente con `{ readOnly: true }`.

## Estructura del Monorepo

- `packages/core` — Esquemas Zod, sanitizador de secretos/emails/URLs, arquetipos, motor de comparativas 1v1 y clasificador forense.
- `packages/adapters` — Lectores locales de solo-lectura para Antigravity, T3 Code, Claude Code y Codex.
- `packages/mcp-server` — Servidor MCP (`stdio`) + CLI (`ai-wrapped-mcp install`).
- `apps/web` — Aplicación web Next.js + Tailwind + shadcn/ui (`CVA` + `Lucide`) con modo Party, Cámara Forense y soporte opcional para **Supabase + Vercel**.

## Arranque rápido

```bash
npm install
npm run build
npm run dev
```

Abre `http://localhost:3000`.

## Conectar a Supabase + Vercel (Opcional)

1. Crea un proyecto en Supabase y ejecuta `apps/web/supabase/schema.sql`.
2. Define `NEXT_PUBLIC_SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` en `apps/web/.env.local` (o en Vercel).
3. Si no hay variables de Supabase, la web usa almacenamiento local en `apps/web/.data/submissions.json`.

## Licencia

Código libre bajo licencia **MIT** ([LICENSE](./LICENSE)). Repositorio oficial: [TheYisusMano/ia-wrapped](https://github.com/TheYisusMano/ia-wrapped).
