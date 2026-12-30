# @offline-coding/desktop

The Electron app, built with electron-vite, React and TypeScript.

- `src/main/`: main process (Node). Manages the window, practice catalog, progress, Python runner and language server.
- `src/preload/`: bridge between the main process and the UI.
- `src/renderer/`: React UI.

Run these from the repo root:

```sh
pnpm dev         # start the app with hot reload
pnpm typecheck
pnpm lint
pnpm build       # typecheck and build into out/
```

After building, run `node apps/desktop/scripts/settings-ui.test.mjs` to check launch, navigation and appearance with a temporary profile and practice catalog.

Package a local `.app` with `pnpm --filter @offline-coding/desktop build:unpack` (output in `apps/desktop/dist/`).
