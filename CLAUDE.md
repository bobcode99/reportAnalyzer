# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project shape

Two independent workspaces plus sample data — there is **no root `package.json`** and no monorepo tooling. Treat `backend/` and `frontend/` as separate projects with their own `bun.lock` and `node_modules`.

- `backend/` — Elysia server running on Bun (TypeScript).
- `frontend/` — Vite + React 19 with the React Compiler (Babel preset) enabled.
- `report/` — sample input CSVs (`data1.csv`, `data2.csv`). Schema: `Fruit,Quantity,Price,Color,Origin,ImportDate,ExpiredDate`. Both files share the schema but differ in rows/values — this is the data the analyzer is meant to ingest and compare.

The project is currently at scaffold stage: backend is a single-route `Hello Elysia` server (`backend/src/index.ts`); frontend is the default Vite + React Compiler template (`frontend/src/App.jsx`). Real analyzer logic has not been written yet.

## Git layout (non-obvious)

The repo root is **not** a git repository. `backend/` has its own `.git/` and is versioned independently; `frontend/` is unversioned. Run git commands from inside `backend/`, and don't assume changes elsewhere are tracked.

## Common commands

Backend (run from `backend/`):
```bash
bun run dev      # watch-mode dev server on :3000 (bun run --watch src/index.ts)
```
No tests, lint, or build scripts are wired up.

Frontend (run from `frontend/`):
```bash
bun run dev      # Vite dev server
bun run build    # vite build
bun run lint     # eslint .
bun run preview  # preview built bundle
```

## Notable specifics

- **React Compiler is on.** `frontend/vite.config.js` registers `@rolldown/plugin-babel` with `reactCompilerPreset()`. Code is expected to be compiler-safe — avoid patterns that break the Rules of React (mutation of props/state, conditional hooks, etc.), and don't hand-roll `useMemo`/`useCallback` the compiler would otherwise insert.
- **Elysia + Bun runtime.** Backend uses `bun run --watch` (not `tsc` / `nodemon`); types come from `bun-types`. There is no separate compile step.
- **Skills lock.** `skills-lock.json` pins the `elysiajs` skill from `elysiajs/skills` on GitHub; the synced copy lives at `.claude/skills/elysiajs/` and `.agents/skills/elysiajs/`. Touch the lock file only if intentionally re-pinning.
