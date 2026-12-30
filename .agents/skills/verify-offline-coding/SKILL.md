---
name: verify-offline-coding
description: Verify Offline Coding Electron navigation, tracker filters, Python editor runs, submissions, persistence and undo. Use when checking these features or affected shared desktop behavior.
---

# Verify Offline Coding

Read the [feature index](features/README.md). Work from the Offline Coding root
on macOS with a GUI session. Run the repository's required checks for app
changes. Use a fresh build of the intended checkout before the desktop run.

## Launch and readiness

Use the repository's installed pnpm dependencies and Node 26. Confirm that
`modules/leetcode/.venv/bin/python` or `OFFLINE_CODING_PYTHON` can import pytest.
The driver uses Playwright Core 1.65.0 under
`~/.local/share/pstack/verify-offline-coding/node_modules`. To use another tools
directory, set `OFFLINE_CODING_VERIFY_TOOLS` to the directory containing node_modules.
It uses the repository's Electron binary. No browser download is needed.

```sh
pnpm typecheck
pnpm lint
pnpm build
node --test apps/desktop/scripts/coding.test.mts apps/desktop/scripts/career-stats.test.mts
node .agents/skills/verify-offline-coding/scripts/verify.mjs all
```

The last command launches the local build with isolated Electron user data,
a scratch practice tree made from two blank starters and a private TRACKER_DIR.
It checks those paths in the main process, verifies the local renderer URL
and waits for Coding, Tracker and Two Sum before testing. An unexpected
profile, missing fixture or stale build invalidates the run. Never point
verification at real progress, an open personal instance or a saved solution.

## Drive and evidence

Select one feature by replacing `all` with its index key. For broad changes
run all three. The driver uses the rendered controls, then checks both UI
state and persisted events. Review the printed evidence directory. It holds
screenshots and `checks.json` with actions, routes, event types and errors.
Only claim the steps that passed. For progress replay changes also run
[the progress check](../verify-offline-coding-progress/SKILL.md).

## Cleanup

The driver closes its Electron instance and removes its disposable directories
in a finally block. Confirm the process exited successfully, the log records
`cleaned: true` and the listed images remain. Save any proof needed beyond
the system temporary directory outside the checkout. After a failed run,
inspect its last action and failure image, resolve the cause and rerun from
a fresh fixture. Never close other app instances.
