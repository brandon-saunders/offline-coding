# <img src="apps/desktop/resources/icon.png" width="40" height="40" align="absmiddle" alt=""> Offline Coding

Practice data structures and algorithms in Python with [**50 original exercises across 19 topics**](docs/exercises.md). Write code, run tests and revisit past attempts in one desktop app. After setup, all three work offline without an account.

I built Offline Coding for my own interview practice. This repository shares the source and a starter library. You can clone it and run it locally. Personal practice data stays in a separate profile.

**Electron · React · TypeScript · Python · pytest · WebAssembly**

[Run locally](#run-locally) · [Engineering decisions](#engineering-decisions) · [Desktop guide](docs/desktop.md)

![Peak Minutes open in Offline Coding, with the original exercises in the sidebar, the problem statement in the middle and a Python sweep-line solution on the right](docs/screenshots/workspace.png)

## From a failing test to a one-line fix

In [Peak Minutes](modules/leetcode/project-based/03-peak-minutes/problem-description.md), a charging station reaches peak usage twice. The first stretch lasts one minute and the second lasts two. The draft below overwrites the first stretch, returning `2` instead of `3`.

**Run** checks the examples. **Submit** runs the full pytest suite and saves the code and result together. Here, **Composer**, the optional AI assistant, uses the failing case to suggest changing `=` to `+=` on line 17.

![The test runner reports an expected value of 3 and an actual value of 2. Composer shows a one-line diff with Cancel and Apply controls.](docs/screenshots/review.png)

After **Apply** and a new submission, [all nine tests passed](docs/screenshots/accepted.png). The [test suite](modules/leetcode/project-based/03-peak-minutes/test_problem.py) checks 120 random inputs against a brute-force solution and includes a case with 100,000 intervals.

[Composer](docs/composer.md) can use a local Ollama model or a connected cloud provider. You choose whether to apply a change. Only you can submit a solution.

*Screenshots use sample activity and a scripted AI review. The app ran the Python tests shown here.*

## What to practice next

Tracker groups problems by learning stage and shows 90 days of activity. Pin a list for an upcoming interview or revisit an earlier submission with its test output. Two correct submissions ten minutes apart both stay in history, but only the first advances progress.

![Tracker with sample activity, a 90-day heat map, learning stages, pinned lists and progress across 50 problems](docs/screenshots/tracker.png)

## Engineering decisions

| Design question | Implementation |
| --- | --- |
| How can the editor offer completions offline? | [CodeMirror](apps/desktop/src/renderer/src/apps/coding/Editor.tsx) talks to a [local Pyright language server](apps/desktop/src/main/coding/language.ts). The editor hides supplied Python definitions while keeping them available for type checking and execution. |
| What if you keep typing during a review? | [Composer checks the proposed lines and draft revision](apps/desktop/src/main/composer/edits.ts) before applying a change. A stale proposal cannot overwrite a newer draft. |
| Where does generated code run? | [Assisted drafts and generated exercises](apps/desktop/src/main/coding/isolation.ts) run in a fresh [CPython WebAssembly worker](apps/desktop/resources/wasi-worker.mjs) with an in-memory filesystem. If that runtime is missing, the app stops the run instead of switching to the host interpreter. |
| How does Undo affect progress? | The [tracker](modules/leetcode/dashboard/server/progress.ts) appends a removal event and replays the log. Removing a solve also reverses any stage promotion it triggered. |
| How does personal work stay separate? | The [build](apps/desktop/scripts/default-practice.mts) bundles only the listed exercises with blank starters. Development and installed builds keep separate profiles. [Import](apps/desktop/src/main/backup/store.ts) verifies a recovery copy before replacing profile data. |

## Run locally

Use Node.js 22.18 or later, pnpm 11.5.3 and Python 3.11 or later. From the repository root on macOS or Linux, install dependencies once while online.

```sh
pnpm install --frozen-lockfile
python3 -m venv modules/leetcode/.venv
modules/leetcode/.venv/bin/python -m pip install -r modules/leetcode/requirements-dev.txt
pnpm dev
```

Open **All Problems** and search for **Peak Minutes** to try the example. A fresh profile starts with blank solutions, empty history and all AI providers off.

**Run only trusted code in ordinary practice.** The [native runner](apps/desktop/src/main/coding/judge.ts) uses your account permissions. If the installer could not prepare the protected Python runtime, run `pnpm setup:protected` and restart the app.

## Tests and documentation

```sh
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

- [Desktop guide](docs/desktop.md) covers shortcuts, local profiles, backups and Mac updates.
- [Composer guide](docs/composer.md) explains provider setup, context permissions and edit approval.
- [Verification guide](docs/composer-verification.md) includes Electron integration tests with disposable profiles and simulated model responses.
- [Practice module](modules/leetcode/README.md) documents the Python CLI and standalone dashboard.

## License

The original application code, documentation and exercises are available under the [MIT License](LICENSE). See [third-party notices](THIRD_PARTY_NOTICES.md) for external assets, software and trademarks.
