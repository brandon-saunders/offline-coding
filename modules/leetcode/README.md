# Offline Python practice

The [50 original exercises](../../docs/exercises.md) cover 19 algorithm topics. Choose a folder under `project-based/`, read `problem-description.md`, and edit `problem.py`. Each folder includes a preface, hints, a worked solution and a pytest suite. The CLI uses the working file. The desktop app starts from a separate blank snapshot.

## Setup

With Python 3.11 or newer, set up pytest once while online:

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements-dev.txt
```

Optionally put the commands on the activated `.venv` with symlinks (run from the repo root):

```sh
for cmd in run rst dash; do ln -sfn "$PWD/scripts/$cmd" ".venv/bin/$cmd"; done
```

Without the symlinks, or without activating `.venv`, use `scripts/run`, `scripts/rst`, and so on.

## Running problems

Run one problem's tests from the repo root, even offline:

```sh
run pb                 # list the starter library
run pb 3               # run Peak Minutes
run pb 3 -k example    # run just the examples
run pb 3 --no-track    # keep the run out of practice history
run pb 3 -d            # run the debug block
```

You can also use a slug such as `run pb peak-minutes`. Optional local collections support numeric selectors for LeetCode and company shortcuts for OA practice.

`run` stops at the first failing test and prints a "test info" section with that test's INPUT, EXPECTED and OUTPUT: the arguments your solution got, the answer the test wanted, and what your solution returned (or the exception it raised). For a design class (Min Stack, LRU Cache, ...), every operation still runs after the first wrong one, so you see the full output list next to the expected list. Values too large to print, such as 10,000-element inputs in performance tests, are left out. The section then shows where expected and output first differ, and for a design class, the steps around the first wrong one. The traceback comes after the test info (short by default; `run pb 3 --tb=long` for the full one).

To debug with `print()`, add your own code to the `if __name__ == "__main__":` block at the bottom of `problem.py` and run `run <problem> -d`. The block starts with Example 1 from the description commented out, with each expected output on its own `# # expected:` line below the `print`; uncomment it to use it. Linked list, tree, and other node-based problems use small builders from `debug_helpers.py`.

## Dashboard

A local dashboard (`dashboard/`) tracks progress across every problem: stats, a lifecycle tracker (Not Started, Learn, Review, Check, Cold) with review due dates, and a page per problem that renders its `problem-description.md`, `preface.md`, and `solution.md`. It needs Node.js 20.19+ or 22.12+; dependencies install on the first run.

```sh
dash               # http://localhost:5317 (or: cd dashboard && npm run dev)
dash --open        # also open the browser
```

## Practice progress

A full passing `run` and the dashboard share one timer per problem. The desktop app uses its own profile unless explicitly configured to share this tracker. A solve counts once 60 minutes have elapsed since the last counted solve, even across midnight. Earlier accepted submissions keep their code and results. They don't reset the timer or the review date. Failures, examples, partial runs such as `run pb 3 -k example` and `run pb 3 --no-track` earn no credit.

| Stage | Solves to advance | Review after the last counted solve |
| --- | ---: | --- |
| Not Started | 1 | No review |
| Learn | 3 | 1 day |
| Review | 3 | 3 days |
| Check | 3 | 7 days |
| Cold | No next stage | 30 days |

Each promotion starts the next stage at zero. A problem can advance automatically once per local calendar day. After that, you can fill the new stage to 2/3. Extra solves still increase the lifetime count and refresh the review date. Solve again on a later day to advance. Cold keeps counting solves.

You can move to any stage by hand. Changing stages resets the stage counter and keeps your solve history, timer and daily promotion limit. Use Undo on a completion notification or remove a completion from History to recalculate progress from the remaining events.

The tracker reads `.tracker/events.jsonl` or `$TRACKER_DIR/events.jsonl`. Older solves keep their original stage changes and count toward lifetime totals. Only new solves fill the stage counter. Loading the log never rewrites it. Git ignores this log. Use a temporary `TRACKER_DIR` for testing.

## Adding problems

Use the `add-problem` agent skill to propose a new exercise. It checks the files against a reference solution and stores the blank starter in `.stubs/`. Local additions are ignored by Git unless deliberately included in the shared catalog.

## Resetting problems

Run `rst pb 3` to restore the starter for Peak Minutes. Review the confirmation carefully. Resetting removes edits to the working solution.
