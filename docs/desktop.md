# Desktop guide

See [Run locally](../README.md#run-locally) to set up a checkout.

## Practice

Offline Coding reopens your last problem with its list selected. On first launch, or if that problem is unavailable, it opens Tracker. Use the title bar’s Back and Forward buttons to navigate. Home takes you to the top of Tracker and clears the search so you can see your lists. Back from a freshly reopened problem takes you to Tracker. Open Settings using the gear at the bottom of the sidebar. The shortcut is `Cmd+,` on Mac and `Ctrl+,` elsewhere.

- Tracker shows progress by difficulty, current and longest streaks, completions and active days over the last seven days, and a 90-day activity heat map. Collapsing the sidebar moves the filters below this summary.
- Browse All Problems below your custom lists on Tracker, or open it directly from the sidebar. Problems appear in numerical order by default. As you scroll, the app renders nearby rows in batches of 20. Use New list to search by title or number and select problems. A problem can belong to multiple lists. The progress bar on a custom list counts problems with at least one recorded completion.
- Pin lists in the sidebar and switch lists while practicing. Lists and pins are saved in the local desktop profile. Archiving hides a problem from active lists. Restoring it from Archived brings back its memberships.
- The editor autosaves a separate local draft per problem. Reset restores the starter. Neither action changes the original solution files.
- Use Run with Cmd/Ctrl+Enter to check the examples. Use Submit with Cmd/Ctrl+Shift+Enter to run the full suite and record the code and result. Counted solves have a 60-minute cooldown per problem within the same tracker. Earlier accepted submissions stay in history without earning credit.
- The first solve enters Learn. Each further promotion takes three counted solves, with one automatic promotion per problem per local day. Manual stage changes reset only the stage counter. The desktop app does not schedule reviews.
- Submissions opens a read-only snapshot with its output. Back to draft keeps your current work. Use this code replaces it. Undo and removal append events to the same history.
- The editor uses a local Pyright language server with the practice interpreter. Use Ctrl+Space for suggestions and Tab or Enter to accept one.

## Running Python

The desktop app uses the virtual environment in `modules/leetcode/.venv` directly during development. No separate editor or dashboard process is required.

Run only code you trust in ordinary, unassisted exercises. The native runner executes code with your account permissions in a temporary directory with a 60-second timeout. It times pytest test calls and reports peak Python process memory, including the test harness.

Composer runs examples, assisted drafts and generated exercises in a separate protected Python runtime. The installer tries to prepare it once. To retry, run `pnpm setup:protected` from the repository root and restart the app. Ordinary offline practice works with all providers off.

## Composer

Use the rightmost title bar button to open Composer. Go to **Settings → Providers** to enable a connection, then **Agents** to choose models. See [Using Composer](composer.md) for a first conversation, privacy controls, exercise creation and recovery.

## Configuration

Development and local Mac builds bundle 50 original exercises from [the starter list](../apps/desktop/scripts/default-problems.txt). The build takes each blank starter from `.stubs`. The local Mac build uses `python/bin/python` inside its profile when available, falling back to the virtual environment in `~/dev/offline-coding/modules/leetcode/.venv`. Set `OFFLINE_CODING_PYTHON` to use a different interpreter.

On macOS, development uses `~/Library/Application Support/Offline Coding Dev` and the packaged app uses `~/Library/Application Support/Offline Coding`. Each profile keeps its own `.tracker/events.jsonl`, drafts, lists and Composer sessions. Personal exercises in `verified-library/` use protected Python. Keep this directory together with `protected-drafts.json` and the tracker when backing up a profile. Existing checkout history and data from older development sessions are not imported automatically.

An installed Mac app with a migrated starter library uses `personal-practice/` in its profile instead of the bundled catalog. This preserves the original problem identifiers across local updates. Development ignores that folder. A portable profile export excludes starter files, including a migrated catalog. Back up that folder separately and restore it on a replacement Mac before importing the matching profile. Only use trusted local starter files because their tests run with your account permissions.

For a custom practice directory, set `OFFLINE_CODING_LEETCODE`. This explicitly uses that directory's exercises, virtual environment and tracker. Set `TRACKER_DIR` to override the tracker independently.

## Local Mac updates

Use **Settings → Updates** to see the current version. Development uses the checkout and never installs an update. The installed app checks this Mac for releases on startup, when you return to the app and every 15 seconds while it runs. Turn off **Automatically check for updates** to use **Check for updates** manually.

From the repo root on the same Mac, run one command when the current working tree is ready.

```sh
pnpm release:local
```

The default is a patch release, for example 0.2.0 to 0.2.1. Use `pnpm release:local minor`, `pnpm release:local major` or an explicit version such as `pnpm release:local 1.0.0` for a larger change. The command typechecks, builds, verifies and stages the app, then updates the version in `apps/desktop/package.json`. It makes no Git commit, tag, push or public release. Local packaging requires the macOS command line tools, including Swift. It uses ad hoc signing and a separate local release key.

A new release adds an arrow at the right of the sidebar footer. Click it to open **Updates**, then choose **Install and restart**. Quitting alone never installs an update. The app verifies the bundle before quitting, swaps it with the installed copy, and restarts using the same profile. The previous app stays under `updates/<new-version>/` inside that profile. For a first installation, copy the prepared app to Applications.

The private signing key stays in `~/Library/Application Support/Offline Coding Releases/`. Keep it private and separate from the checkout. Profile exports exclude the key and update files. The app checks for releases locally without contacting GitHub. Run `pnpm test:updates` on macOS to test two packaged builds in a disposable profile.

## Backups

Open **Settings → Backups** to make or restore a backup. Each profile keeps the latest seven daily backups under `backups/` in its own data folder. The first launch of the day creates a daily backup unless you turn it off. **Back up now** and the recovery copy made before every restore are kept separately. Use **Show folder** to manage these files.

**Export backup** saves a portable `.ocbackup` file. Store a copy somewhere private on another device if you need protection against losing this Mac. Files are compressed and unencrypted. They include personal problems, practice history, submissions, lists, drafts, archived problems, saved chats, appearance and agent settings. They exclude provider credentials, connections, session-only chats, attachments, the starter catalog and Python runtimes. Saved messages and code may contain sensitive text.

**Import backup** checks the file and previews its contents. Review the counts and confirm only if you trust the source. Restoring replaces the profile’s saved data and reloads the window. To undo it, choose the **Before restore** entry in backup history. Imported drafts and submissions run in protected Python. Backups support the built-in library and tracker, with a 128 MiB limit on both the compressed file and its uncompressed contents.

## Data handling and testing

The CLI and dashboard keep history in the ignored `modules/leetcode/.tracker/` directory. Use a temporary `TRACKER_DIR` for manual tests. The desktop app stores progress in its active profile.

Keep personal exercises, solutions, provider settings and backups out of Git. New practice folders are ignored. Editing a tracked `problem.py` still creates a Git change. Run `pnpm check:privacy` to check staged paths and compare every staged solution against its blank starter. Enable this check for each commit in a fresh clone with `git config core.hooksPath .githooks`. Review staged content separately for sensitive text.

Run the scratch test command with Node 22.18 or later to check the runner and history against temporary data.

```sh
node --test apps/desktop/scripts/coding.test.mts apps/desktop/scripts/progress.test.mts
```

See [Verifying Composer](composer-verification.md) for the full test suite and disposable Electron checks.
