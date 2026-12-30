# Using Composer

You can keep practicing with all providers off. Composer starts closed and opens with the rightmost button in the title bar. It keeps your chats open as you move between Tracker and Problem.

Use **+** to start another chat. Each tab takes its title from your first message and keeps its own draft, model choice and access settings. A dot shows an active reply or a request for approval. Switch tabs to work in another chat while a reply runs. Stop or finish a reply before closing its tab. Closing a tab leaves it in **History**. Saved tabs reopen in order on restart, with the last active saved chat selected. Session-only tabs expire on quit.

## Chat

New chats use the Orchestrator’s saved model and reasoning effort. If you haven’t set them yet, choose a model beside **Send**. Composer streams ordinary replies directly from that model, including questions unrelated to coding. Sending a message shares its text with the selected provider. Ordinary chat does not include a snapshot of your open editor, results or files.

Ask about a specific exercise, request a hint, review your draft or manage your library to use the practice tools. Composer chooses the relevant specialist locally. Before sharing a draft for a named exercise or proposing a change, it may ask the selected model to check the intended target.

## Connect a model

1. Open **Settings → Providers**. Choose a provider below. Refresh checks readiness and reads the available models. The separate **Test** button sends a short inference request and can consume plan allowance or incur provider charges.
2. Open the model picker next to **Send**. Search across enabled providers or pick one from the left rail. Star models to find them in Favorites. Choose a model and, when available, a reasoning level. This sets the current chat’s Orchestrator model. Specialists without a model inherit the current chat’s selection. The checkmark shows the active effort. The gray **default** label marks your saved effort for that model, falling back to the provider’s default when available. **Use agent default** clears the chat selection. To block cloud calls and online lookups for this chat, select **Local only** and choose an Ollama model.
3. To set defaults for new chats, open **Settings → Agents**, choose the Orchestrator model and reasoning level, then select **Save changes**. Each built-in or custom agent has its own **Model** and **Reasoning** controls. A specialist set to a cloud model cannot participate in a local-only chat.
4. Try `Give me one hint for Peak Minutes`. Expand the activity below your message to check the route, model, effort and context. A model's explanation is advice. Read the app's receipt to see what changed.

| Provider | What you need | What the connection means |
| --- | --- | --- |
| Ollama | Start Ollama on this computer at `127.0.0.1:11434`. Download your own model with `ollama pull <model>`, then choose **Refresh**. | The app checks [installed models](https://docs.ollama.com/api/tags) and [model capabilities](https://docs.ollama.com/api/show). It excludes cloud and unverifiable entries. A running server can have zero usable models. No models download automatically. |
| Claude Code | Install the native [Claude Code CLI](https://code.claude.com/docs/en/cli-reference), configure authentication in the CLI, then enable Claude Code. | The app checks that the restricted CLI reports a signed-in session. Usage may incur charges under that configuration. Composer does not forward shell credentials or import API keys. It runs the CLI in a temporary directory with tools, user hooks, project integrations and session persistence disabled. macOS also checks the native signature. Model choices use the supported CLI families. Your provider or organization can still restrict [models and effort](https://code.claude.com/docs/en/model-config). Disabling this connection leaves the CLI signed in. |
| ChatGPT | Select **Continue with ChatGPT** and use the system browser. Grant access to your plan if offered. Protected OS credential storage must be available. | This app uses its own [installation and consent flow](https://developers.openai.com/siwc/token-sharing-open-source/sign-in). An identity without plan permission cannot run inference. The [plan catalog](https://developers.openai.com/siwc/token-sharing-open-source/models-and-inference) determines available models. An existing Codex login grants no access. **Manage usage** opens ChatGPT. **Disconnect** removes the app's session and attempts revocation. |

If sign-in expires, reconnect. If the provider is offline, rate-limited, missing a model or unable to process an image, fix that condition or choose a compatible model yourself. After a temporary limit, wait and use **Retry** to contact the same model again. Review the message before resending. A saved model at startup is a cached choice. Readiness and a successful inference are separate checks. The app never switches to an API key or another provider on its own.

## Work through a problem

1. On Tracker, ask `What should I practice for 30 minutes?` or `Why does Peak Minutes return 2 instead of 3?`. Only a unique match opens automatically. The problem you last viewed supplies no implicit draft on Tracker. Use an ID such as `pb 3` to clarify a title. **Back** returns to your filters.
2. Composer uses the current page and the context permissions in **Settings → Agents** automatically. On Problem, select the lines you want to discuss. The current draft, selected code, latest result and a visible saved submission are separate inputs. A result marked stale refers to different code. During a submission preview, `Review this submission` uses the selected attempt. Ask `Compare this submission with my current draft` to include both versions. The agent needs access to both versions for a comparison.
3. Choose **Hints only** or say `No spoilers` to keep help to a guiding question. Asking for one hint affects only that message. Composer asks before leaving **Hints only** for a solution or edit. The **Hints only** toggle in the picker switches immediately.
4. Ask `Show a fix`. Review the numbered diff and choose **Apply** or **Cancel**. You can also say `Apply it`. **Undo** restores the matching saved revision locally. Read only and explicit edit bans also block Undo. If you edit the draft, leave the problem or change settings, ask for a new preview. Only your desktop draft changes.
5. Ask `Run examples` to check the draft separately. Read **Output** for actual results. Composer cannot submit or award a solve. Use the editor's **Submit** yourself when ready.
6. Ask `Move this to Review`. Check the old and new stages and the counter reset. A manual move keeps lifetime history, daily promotion limits and the cooldown. Moving back later also resets the stage counter.

The message field grows as you type. At 40% of the Composer panel’s height, longer drafts scroll inside the field. Press Enter to send and Shift+Enter for a newline. **Stop** interrupts a reply or pending action. Completed changes keep their receipts. Closing the panel preserves the chat and any pending approvals. Review cards expire after five minutes. The divider supports dragging, arrow keys, Home or a double-click to reset, and End to widen. The left sidebar folds when both panels no longer fit.

## Set boundaries

Open the picker next to **Send**, then select the current access mode in the lower right to change it for this chat.

- **Supervised** asks before actions such as edits, example runs and stage changes.
- **Auto-accept edits** allows explicitly requested draft edits and asks before other actions.
- **Auto-accept** follows the Orchestrator and specialist rules in **Agents**. **Ask first** requires approval and **When requested** allows a direct request.
- **Full access** allows requested actions, including those normally set to **Ask first**.
- **Read only** blocks edits, runs, online lookups and library changes.

Every mode honors **Never**, context restrictions and explicit requests for review. Sharing private app context with a cloud provider, online lookup, bulk changes and installation still require approval. You can also say `Fix my code but ask me first`. For a batch like `Move Peak Minutes to Learn and move Solo Badges to Review`, check both rows before choosing **Move**. An unknown target blocks the batch. If some writes fail, the receipt lists the outcome for each row.

In **Settings → Agents**, select an agent from the list to edit its model, instructions, context and permissions. Orchestrator sets shared limits. Coach handles hints and walkthroughs, Reviewer handles debugging and draft fixes, and Manager handles the practice library. On narrow windows, the list runs across the top of the editor.

Choose **New agent** to create a custom specialist. New specialists and duplicates start with actions off. Set routing phrases, exclusions and priority, then select **Orchestrator** and use **Preview routing** to check the planned steps without sending a request. You can switch between agents and settings sections while editing. **Save changes** and **Discard changes** apply to all pending agent edits.

With **Recent conversation** enabled, direct chat carries up to 24 completed exchanges in the same tab, within the model’s input budget. Ordinary chat can follow you across pages. It only reuses replies from the same provider. A reply based on problem context stays with that page and problem. Specialists use up to four recent exchanges from the same page and problem. Private file and intake turns stay out of history sent to models. Disabling **Current draft** also withholds replies based on that draft.

**Share once** appears for attachments, cloud requests with private app context and handoffs to another provider. Review the destination and content before approving. If you want to approve even ordinary messages, choose **Settings → Agents → Orchestrator → Routing → Confirm each route**.

**Local only** confines model calls to the local Ollama service and blocks online lookup. Use a local Ollama installation you trust. Other chats have separate choices.

Use **Attach files** or drop files in Composer. Open each file's preview and remove anything you do not want to send. The app uses the selected snapshot. If you change a file, remove and reselect it. File contents cannot authorize actions.

| Input | Limit |
| --- | --- |
| Source code, UTF-8 text and Markdown | 60,000 characters of combined text, including extracted PDF text |
| PDF | 60 pages with text layers. Unlock encrypted files first. Paste text or attach screenshots of scanned pages. |
| PNG, JPEG, WebP, GIF and BMP | 16 megapixels per image. The sandboxed decoder converts the first frame to PNG for a vision model. Both the input and the PNG must fit the file size limit. |
| All files | Five files, up to 5 MiB each and 12 MiB combined. The selected model may fit less. |

The app estimates context conservatively using input bytes, instructions and a 4,096-unit allowance per image. It rejects requests over 80% of the reported window or 240,000 units, whichever is smaller. For Ollama the app caps the window at 32,768 and uses 8,192 when the model has no reported limit. The general check uses 32,768 for other providers with an unknown window. Remove attachments, limit context in **Settings → Agents**, shorten the question or start a new chat.

## Manage the library

- Try `List Easy problems in Learn`, `Show my stats`, `Filter Tracker to easy Arrays problems` or `Clear filters`. You can combine steps, such as `Filter Tracker to easy Arrays problems then give me a hint for Solo Badges`. Queue lengths are estimates. The progress report distinguishes submissions from counted solves.
- Use `Archive Peak Minutes` to hide an exercise from active lists. Your files, stage, drafts and history remain. Restore it under **Tracker → Archived** or **Settings → General → Archived problems**. Restore a missing source folder to its original path first.
- To add a problem, choose a Manager model with structured output. Try `Add LeetCode 42`, `Turn this file into an OA problem` or `Create an original exercise about temperatures`. Use only materials you have permission to share. Public lookup sends the approved search term to LeetCode. Paste the statement, constraints, signature and examples when offline or when public details are unavailable.
- Check the example outputs, ordering, invalid inputs and any proposed additions. **Edit** opens a form. Unsaved fields stay with this chat while the app is open. Use **Save revision** to keep them after restart. A public LeetCode match fixes its ID, title, slug and difficulty. You can also type a clarification, attach supporting files and choose **Refine with message**. Keep Statement enabled for refinements and Recent conversation for follow-up questions. Choose **Review specification**. Confirm any new company shortcut and review the proposed additions. Earlier answers and the published statement stay with the pending clarification. A change requires new approval.
- When a method changes an argument and returns `None`, use the final argument as the expected result. If it also returns a value, supply both results in each example, such as `{"returned":2,"mutated":[1,2]}`. Choose **Any valid answer** and describe the required prefix if only part of the argument matters.
- Choose **Generate and verify** for the approved revision. The app checks the blank starter, worked examples, optimized reference, separate oracle, boundary cases, randomized inputs and a large case. A failing check blocks installation. Revise the specification or generate again. Passing these checks cannot prove that a model interpreted every requirement correctly.
- Check the verified file list and test count before **Install problem**. You can keep editing another exercise while verification runs. Open the link in the receipt. The desktop library owns these packages. In Composer, `run pb 1` requests protected examples for original exercise 1. `rst pb 1` opens it so you can choose **Reset to starter** yourself. The shared CLI and dashboard do not discover these packages.

## Storage and recovery

The Electron user data folder contains the following files. On macOS the packaged app normally uses `~/Library/Application Support/Offline Coding/`. The development profile uses `~/Library/Application Support/Offline Coding Dev/` on macOS. A custom `--user-data-dir` takes precedence.

| Location under user data | Contents |
| --- | --- |
| `composer/chats/` | Saved messages, unsent drafts, decisions, receipts, pending clarifications with public lookup results, and specification revisions. Pending edits are tied to the open editor. The app stores this data as local JSON, including which context each turn used. |
| `composer/agents.json` and `composer/providers.json` | Agent instructions, permissions, enabled providers and cached model choices. |
| `composer/chatgpt-host.json` and `composer/chatgpt-profile.json` | Installation registration and a separate OS-encrypted session. Claude Code keeps its own sign-in. |
| `archived-problems.json`, `verified-library/` and `protected-drafts.json` | Archive index, verified exercise packages and the record of drafts requiring protected Python. Keep these with the profile. |
| Electron local storage | Editor drafts, layout, startup and practice preferences. |

**Settings → Backups** includes saved chats and agent preferences in unencrypted backup files. Provider connections and credentials stay out of backups. Deleting a chat leaves earlier copies in existing backups. Use **Show folder** to manage local copies and check any portable exports separately.

Use **History** to search, rename, pin or delete conversations. **Clear all** removes current chat data. It keeps saved practice changes. Choose **New session-only chat** or set **Settings → General → New chats** to **Session only** for chats that should disappear on exit. Attachment snapshots stay in memory. If a model or permission check fails before the file is sent, you can remove files or switch models without selecting them again. Canceling a share prompt or stopping the turn clears its files. Snapshots clear after the response. If Manager asks a question about an attached assessment, the snapshots stay available until you finish or cancel setup. Review each follow-up before sharing it again. After a restart, reattach the files to continue. Messages, file names, responses and problem specifications can contain information from an attachment. Session-only mode does not change the provider's retention policy.

Desktop practice history defaults to `.tracker/events.jsonl` in the active profile. A manual Submit can save code and output there. A custom `OFFLINE_CODING_LEETCODE` directory uses its own tracker unless `TRACKER_DIR` overrides it. The CLI and dashboard still use the checkout tracker by default. Git ignores that log.

Protected runs use a fresh [CPython WebAssembly](https://github.com/python/cpython/blob/main/Platforms/WASI/README.md) guest with read-only in-memory files, no host directories, no sockets or child processes, and no inherited credentials. The guest has 256 MiB of linear memory, a 512 KiB output cap and a 12-second wall deadline. Where the runtime reports worker CPU usage, the app also stops a job after eight CPU seconds. Generated reference suites must finish within five seconds. The desktop reports guest memory separately from native process memory.

Once an edit is applied through Composer, that problem keeps protected execution across restarts. A manual submission of that draft carries a protection flag in practice history. Desktop profiles reading the same history keep that flag even after the submission is removed. Code you paste yourself into another ordinary exercise still runs with your user permissions. If protected Python is missing, run `pnpm setup:protected` from the checkout and restart, or rebuild the packaged app with the runtime present. A changed or incomplete package needs its original verified files restored. Back up the profile before recovery. Do not delete the protection record or copy generated Python into the shared practice tree to work around an error.

The development and packaged flows were exercised on Apple silicon macOS. Other platforms use the same WebAssembly boundary where supported. Windows and Linux packaging, native CLI readiness and OS credential storage still need platform checks. See [the verification matrix](composer-verification.md).
