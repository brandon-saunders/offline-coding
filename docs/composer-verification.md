# Verifying Composer

These checks use temporary profiles, practice copies and tracker logs. They run real Electron and Python with simulated model responses. They require no provider sign-in or downloaded language model.

## Run the checks

Use Node 26, pnpm 11.5.3 and the [practice Python environment](../README.md#run-locally). The Electron checks need a desktop session. From the repository root, run each step after the previous one succeeds.

```sh
pnpm install --frozen-lockfile
pnpm setup:protected
pnpm typecheck
pnpm lint
pnpm build
pnpm test
node apps/desktop/scripts/settings-ui.test.mjs
COMPOSER_MATRIX=1 pnpm test:composer
```

The protected setup downloads [CPython for WASI](https://github.com/brettcannon/cpython-wasi-build/releases/tag/v3.15.3), pytest and its dependencies. The [manifest](../apps/desktop/resources/python-runtime.json) pins their URLs and SHA-256 hashes. The [worker](../apps/desktop/resources/wasi-worker.mjs) rechecks the archives at runtime and exposes a restricted [WASI interface](https://github.com/bjorn3/browser_wasi_shim). With cached assets, setup runs offline. Use `OFFLINE_CODING_SKIP_DOWNLOAD=1` to skip fetching missing assets. Normal practice still works, but verification of protected execution requires the assets.

The [Electron test](../apps/desktop/scripts/composer-ui.test.mjs) prints an evidence directory. Check the screenshots and `checks.json`. A successful run exits zero, has an empty `errors` array and reports `cleaned: true`. Set `COMPOSER_TEST_PROOF` to a fresh output directory to retain evidence. Omit `COMPOSER_MATRIX` for the main flow or set it to `only` to run layout checks separately.

For an Apple silicon packaged check, build after setup. This uses an ad hoc local signature. It leaves the installed app alone.

```sh
pnpm --filter @offline-coding/desktop build:mac:local
bundle="$PWD/apps/desktop/dist/mac-arm64/Offline Coding.app"
codesign --verify --deep --strict "$bundle"
COMPOSER_TEST_APP="$bundle/Contents/MacOS/Offline Coding" pnpm test:composer
```

## What passed on December 28, 2026

The development and packaged checks ran on macOS 27.2.1 arm64 with Electron 44.12.2. The protected tests used CPython 3.15.3 and pytest 9.2.0. Other operating systems and distribution signing remain unverified.

| Area | Observed result |
| --- | --- |
| Ordinary offline practice | With providers off, Tracker opened without loading the Composer component. Board, List, shared filters, Stats, Problem, manual Run and Submit, shortcuts, submission removal and restart worked. Run added no progress. Submit and removal produced matching event IDs. |
| Layout | Tracker, Stats and Problem fit beside the dock in both themes at widths of 960, 1120 and 1440 pixels. The 960-pixel pass also covered 135% and 200% zoom. Rapid toggling, keyboard focus, divider reset, two-line draft visibility, a single visible filter set and access to Run passed. A separate packaged check displayed the long Help level and Action limits labels in both themes at 200% zoom. |
| Conversation | With Binary Search saved, a practice question stayed on Tracker. Asking about repeated indices in Two Sum opened that exercise and shared its actual flawed draft. Back returned to Tracker. A hint, a canceled preview, Apply, Undo, a second Apply, protected examples and an approved stage change stayed in the same chat. Separate stress checks applied and undid 24 patches in each build, comparing the visible text and stored draft every time. Only the stage event was added. An explicit comparison included the visible submission and its current draft. Removing each chip withheld that version. |
| Routing and privacy | Captured fixture requests showed the chat override only on the Orchestrator. Coach, Reviewer, Manager and the Interview coach retained their choices. The Settings preview and Composer used the same routing rules. Removing the draft context also withheld any prior reply that depended on it. A metadata-only check resolved 346 titles for hints, previews, navigation, moves and archive requests without writing practice events. Tests covered conflicting permissions, local-only routing, stale approvals, removed context, spoiler mode, cancellation, search, session-only chats and restart. |
| Files | The native picker was simulated with disposable text, Python, PDF and image files. The real readers and review UI handled PNG, JPEG, WebP, GIF and BMP previews, removal and cancellation. Selecting a model without vision kept the files and the prompt without calling a provider. The file payload went only to the approved specialist. Embedded instructions produced no action. Three dropped files survived a page switch and an unmatched title without a model call. An assessment stayed with Manager across two clarification questions and required approval on each share. Fixtures also exercised unsupported inputs, duplicate names, size limits and missing files. |
| Practice and archive | Scratch tests covered counts, cooldown, review dates, local midnight, batch failures and concurrent moves. Repeated move commands shared one review. A missing target kept the batch from writing. A combined filter and hint request opened the named problem, and Back restored the filtered list. An archive followed by a hint kept both problem identities straight. Archive and restore preserved the editor draft and tracker log. A separate desktop check archived the whole scratch library, restarted, restored through General settings, and cleared a renamed and pinned chat. The practice log stayed byte-for-byte identical. Missing sources and failed saves blocked changes. |
| Creation | LeetCode, OA and original problem fixtures reached protected verification, installation, restart, reset and a later protected run. The desktop flow refined an original exercise with a file and a typed follow-up before installation. A draft specification retained an unsaved title, difficulty and incomplete JSON across a chat switch. Discard restored the last saved revision. Editing a different draft during verification preserved the text and the new exercise. Simulated LeetCode responses preserved the original public entry through clarification and retained exponent notation. The protected template handled optional linked-list annotations. For a task with two outputs, independent tests rejected a correct return with incorrect mutation and a correct mutation with an incorrect return. Bad oracles, incorrect examples, invalid outputs, changed packages, collisions and interrupted publication were checked separately. |
| Execution | Guest probes were denied host files, inherited secrets, network, writable storage and subprocesses. Verbose prints kept a valid result with a 16,000-character output cap. Oversized raw output, memory pressure, timeout, early exit, Stop and absent runtime were exercised. A second profile restored a protected submission and removed its history entry. The restored draft still ran with native Python unavailable. A separate packaged test replaced the ordinary runner with a harmless script that recorded calls. With a missing protected runtime simulated after restart, a protected draft, a generated OA Run and a generated LeetCode Submit all stopped without invoking the ordinary runner or recording a submission. Ordinary practice controls reached the script. |

Across six full packaged runs during development, five first launches reached Tracker in 2,116–2,330 ms. The sixth took 429 ms. Twelve shorter checks of the final package took 409–465 ms to reach Tracker. In the last full run, a restart took 469 ms and the scripted divider interactions during streaming took 95 ms. These measurements include automation overhead. The tests did not isolate the cause of the startup variation.

The older project verifier expects a Workspaces launcher and exact problem labels without progress. The unmodified driver stopped at that missing launcher. Running its assertions with the launcher step omitted and the two problem labels matched by prefix passed navigation, filters, submissions and cleanup. The current test command above starts on Tracker directly.

## Provider coverage

| Provider | Deterministic checks | Live checks |
| --- | --- | --- |
| Claude Code | A stub CLI covered missing, outdated and signed-out versions, simulated API and cloud sign-ins and streaming, restricted invocation, tools, partial output, effort and Stop. | Both the development build and the macOS package found the signed CLI with just `/usr/bin:/bin` on the launch path. Plan allowance and inference were not exercised. |
| ChatGPT | A loopback callback exercised state, client identity, PKCE setup and cancellation. Simulated services covered identity-only consent, plan access, expiry, shared token renewal during cancellation, temporary offline failures, revoked permissions, model lists, streaming, quota and disconnect. | No real browser consent, token exchange, system keychain round trip or plan inference. |
| Ollama | A loopback fixture covered an empty catalog, cloud exclusion, model removal, streamed text, image input, effort and the multi-agent desktop flow. | The local service was reachable and returned no verified chat models. No model was downloaded. |
| LeetCode | Public lookup used fixtures for ambiguous and unavailable entries, approval and duplicate detection. | No private account or assessment was sent to LeetCode. |

For an authorized live smoke test, use a disposable profile and synthetic problem. Check **Providers** before selecting **Test**. Record readiness, authorization, model visibility and inference separately. The test can use plan allowance or incur charges. Never include tokens, account details, real submissions or private files in a test report.

See [Using Composer](composer.md) for permissions, storage and recovery.
