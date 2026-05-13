# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project shape

Bun workspaces monorepo. The root `package.json` declares `workspaces: ["backend", "frontend"]`; there is a single root `bun.lock` and a hoisted root `node_modules`. Bun also writes small per-workspace `node_modules` shims — leave those alone.

- `backend/` (workspace name `backend`) — Elysia server on Bun. Reads CSVs from `report/` via `papaparse` and exposes `/api/reports`, `/api/rows`, `/api/analytics/{summary,top-frequent,most-expensive,by-origin}`. All endpoints accept the same filter query (`files`, `dateFrom`, `dateTo`, `dateField`, `limit`) defined once in `src/modules/reports/model.ts`.
- `frontend/` (workspace name `frontend`) — Vite + React 19 (React Compiler on) + AG Grid Community. Calls the backend through Vite's dev proxy (`/api` → `http://localhost:3000`), so frontend code uses relative paths. All UI currently lives in `src/App.jsx`.
- `report/` — input CSVs. Schema: `Fruit,Quantity,Price,Color,Origin,ImportDate,ExpiredDate`. Backend discovers `*.csv` in this directory at request time (cached 30s); override the location with the `REPORT_DIR` env var.

## Git layout (non-obvious)

The repo root is **not** a git repository. `backend/` has its own `.git/` and is versioned independently; `frontend/` is unversioned. Run git commands from inside `backend/`, and don't assume changes elsewhere are tracked.

## Common commands

Install everything from the repo root: `bun install` (do **not** run `bun install` inside `backend/` or `frontend/` — that bypasses the workspace and re-creates per-package lockfiles).

Run a workspace script from anywhere in the repo with `bun --filter <workspace> <script>`:
```bash
bun --filter backend dev      # backend: bun run --watch src/index.ts on :3000
bun --filter frontend dev     # frontend: Vite dev server
bun --filter frontend build   # vite build
bun --filter frontend lint    # eslint .
bun --filter '*' <script>     # fan out across all workspaces
```
Backend has no test/lint/build scripts wired up.

## Notable specifics

- **React Compiler is on.** `frontend/vite.config.js` registers `@rolldown/plugin-babel` with `reactCompilerPreset()`. Code is expected to be compiler-safe — avoid patterns that break the Rules of React (mutation of props/state, conditional hooks, etc.), and don't hand-roll `useMemo`/`useCallback` the compiler would otherwise insert.
- **Elysia + Bun runtime.** Backend uses `bun run --watch` (not `tsc` / `nodemon`); types come from `bun-types`. There is no separate compile step.
- **Dev proxy, not CORS.** Frontend never calls `http://localhost:3000` directly — Vite's `server.proxy` forwards `/api` to the backend. If you add a new path that the frontend needs to reach, prefix it with `/api` (or extend the proxy config). There is intentionally no CORS plugin on the backend.
- **AG Grid theming.** Uses AG Grid's new Theming API: `theme={themeQuartz}` on `<AgGridReact>`, with `ModuleRegistry.registerModules([AllCommunityModule])` registered once at module load. Do not import the legacy `ag-grid.css` / `ag-theme-*.css` stylesheets — they conflict with the new API.
- **Skills lock.** `skills-lock.json` pins the `elysiajs` skill from `elysiajs/skills` on GitHub; the synced copy lives at `.claude/skills/elysiajs/` and `.agents/skills/elysiajs/`. Touch the lock file only if intentionally re-pinning.
