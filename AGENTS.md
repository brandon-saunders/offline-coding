# offline-coding

pnpm monorepo for a personal Electron desktop app.

- `apps/desktop/`: Electron app (electron-vite, React, TypeScript). Main process in `src/main/`, preload in `src/preload/`, UI in `src/renderer/`.
- In the UI (`apps/desktop/src/renderer/src/`): `hub/` is the window shell, `ui/` holds the shared components and the app frame styles, `assets/main.css` holds the design tokens, and `apps/coding/` holds the practice UI.
- `packages/`: shared workspace packages (none yet).
- `modules/leetcode/`: offline LeetCode practice repo (Python + pytest, plus a standalone Vite dashboard). It is not a pnpm workspace package; it has its own `AGENTS.md`.

## Commands

Run from the repo root: `pnpm dev`, `pnpm typecheck`, `pnpm lint`, `pnpm build`. Run all three checks after changing `apps/` or `packages/`. Prettier config lives in `apps/desktop/.prettierrc.yaml`.

## Rules

- Use pnpm, not npm, at the repo root. New dependency build scripts must be approved in `pnpm-workspace.yaml` (`allowBuilds`).
- No emojis in code, UI text, or docs.
