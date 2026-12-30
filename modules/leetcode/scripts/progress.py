"""Local progress log shared by `run` and the dashboard.

Set TRACKER_DIR to override the default .tracker directory.
New completions use version 2. Older completions keep their original stage changes.
Each line is one JSON event; the dashboard replays them to derive stages and history:

    {"id": "...", "ts": "2026-12-02T14:03:11-05:00", "type": "complete", "version": 2, "problem": "<key>", "source": "run"}
    {"id": "...", "ts": "...", "type": "stage", "problem": "<key>", "stage": 2}
    {"id": "...", "ts": "...", "type": "remove", "problem": "<key>", "target": "<completion id>"}

A "remove" event undoes a completion (from the dashboard); replay skips the removed completion.

Problem keys are repo-relative folder paths, minus the topic folder for LeetCode problems
(so moving a LeetCode problem between topics keeps its history):

    leetcode/0042-trapping-rain-water
    oa-prep/acme/01-some-problem
    project-based/01-some-project
"""

from __future__ import annotations

import json
import os
import sys
import time
import uuid
from contextlib import contextmanager
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
EVENTS_FILE = Path(os.environ.get("TRACKER_DIR") or REPO_ROOT / ".tracker").resolve() / "events.jsonl"
STAGES = ("Not Started", "Learn", "Review", "Check", "Cold")

# Passing runs of the same problem closer together than this count once
MIN_COMPLETION_GAP = timedelta(minutes=60)


def problem_key(problem_dir: Path) -> str:
    parts = problem_dir.resolve().relative_to(REPO_ROOT).parts
    if parts[0] == "leetcode":
        return f"leetcode/{parts[-1]}"
    return "/".join(parts)


def _parse_events(log: str) -> list[dict]:
    events = []
    for line in log.split("\n"):
        line = line.strip()
        if not line:
            continue
        try:
            events.append(json.loads(line))
        except json.JSONDecodeError:
            continue  # skip a torn or hand-mangled line instead of failing the run
    return events


@dataclass
class Progress:
    stage: int = 0
    solves: int = 0
    lifetime: int = 0
    promoted_on: str | None = None
    last: datetime | None = None

    def complete(self, event: dict) -> bool:
        """Apply one counted solve. Return whether the daily limit blocked promotion."""
        self.lifetime += 1
        self.last = datetime.fromisoformat(event["ts"]).astimezone(UTC)
        if event.get("version") != 2:
            self.stage = min(self.stage + 1, 4)
            self.solves = 0
        elif self.stage < 4:
            target = 1 if self.stage == 0 else 3
            day = event["ts"][:10]
            if self.solves + 1 < target:
                self.solves += 1
            elif self.promoted_on == day:
                return True
            else:
                self.stage += 1
                self.solves = 0
                self.promoted_on = day
        return False


def _progress(key: str, log: str) -> Progress:
    events = _parse_events(log)
    removed = {e.get("target") for e in events if e.get("type") == "remove"}
    history = (e for e in events if e.get("problem") == key and e.get("id") not in removed)
    progress = Progress()
    for event in sorted(history, key=lambda e: datetime.fromisoformat(e["ts"]).timestamp()):
        if event["type"] == "complete":
            progress.complete(event)
        elif event["type"] == "stage":
            stage = event.get("stage")
            if type(stage) in (int, float) and stage in range(5) and stage != progress.stage:
                progress.stage = int(stage)
                progress.solves = 0
    return progress


def _recover_lock(lock: Path) -> None:
    """Remove a dead writer's marker. Never recursively delete a lock directory."""
    try:
        owners = list(lock.iterdir())
        if not owners:
            if time.time() - lock.stat().st_mtime < 30:
                return
        elif len(owners) == 1 and owners[0].name.isdecimal():
            if os.name == "nt":
                # Windows os.kill does not support probing with signal zero.
                if time.time() - lock.stat().st_mtime < 300:
                    return
            else:
                try:
                    os.kill(int(owners[0].name), 0)
                    return
                except ProcessLookupError:
                    pass
            owners[0].rmdir()
        else:
            return
        lock.rmdir()
    except OSError:
        pass  # Another writer may already have released or replaced the lock.


@contextmanager
def _lock_log():
    """Serialize the cooldown check and append with the desktop and dashboard writers."""
    EVENTS_FILE.parent.mkdir(parents=True, exist_ok=True)
    lock = EVENTS_FILE.with_name(EVENTS_FILE.name + ".lock")
    owner = lock / str(os.getpid())
    for _ in range(50):
        try:
            lock.mkdir()
            owner.mkdir()
            break
        except FileExistsError:
            _recover_lock(lock)
            time.sleep(0.01)
        except FileNotFoundError:
            continue  # A concurrent cleanup removed the empty directory before owner.mkdir().
    else:
        raise TimeoutError(f"Tracker busy. Check for an abandoned lock at {lock}")
    try:
        yield
    finally:
        owner.rmdir()
        lock.rmdir()


def _next_time(last: datetime) -> str:
    eligible = last + MIN_COMPLETION_GAP
    if eligible.microsecond:
        eligible = eligible.replace(microsecond=0) + timedelta(seconds=1)
    return eligible.astimezone().strftime("%b %d, %H:%M:%S %Z")


def record_completion(problem_dir: Path, source: str = "run", *, now: datetime | None = None) -> str:
    key = problem_key(problem_dir)
    with _lock_log():
        log = EVENTS_FILE.read_text(encoding="utf-8") if EVENTS_FILE.is_file() else ""
        progress = _progress(key, log)
        local = (now or datetime.now(UTC)).astimezone()
        if progress.last and local.astimezone(UTC) - progress.last < MIN_COMPLETION_GAP:
            return f"Not counted. 60-minute cooldown. Next solve counts at {_next_time(progress.last)}."

        event = {
            "id": uuid.uuid4().hex[:12],
            "ts": local.isoformat(timespec="milliseconds"),
            "type": "complete",
            "version": 2,
            "problem": key,
            "source": source,
        }
        limited = progress.complete(event)
        separator = "\n" if log and not log.endswith("\n") else ""
        with EVENTS_FILE.open("a", encoding="utf-8") as fh:
            fh.write(separator + json.dumps(event, separators=(",", ":")) + "\n")

    stage = STAGES[progress.stage]
    if progress.stage < 4:
        stage += f" {progress.solves}/{1 if progress.stage == 0 else 3}"
    note = "Daily promotion limit reached. Solve again on a later day to advance. " if limited else ""
    return (
        f"Completion #{progress.lifetime} logged for {problem_dir.name}. {stage}. "
        f"{note}Next solve counts at {_next_time(progress.last)}."
    )


class RunCoverage:
    """A successful pytest exit alone can include skipped or deselected tests."""

    partial = False
    passed = 0

    def pytest_deselected(self, items):
        if items:
            self.partial = True

    def pytest_runtest_logreport(self, report):
        if report.skipped or hasattr(report, "wasxfail"):
            self.partial = True
        if report.when == "call" and report.passed:
            self.passed += 1

    def pytest_collection_finish(self, session):
        config = session.config
        if any(config.getoption(name, default=None) for name in ("keyword", "markexpr", "lf")):
            self.partial = True
        # Narrower discovery can drop tests before pytest reports any deselections.
        if config.pluginmanager.hasplugin("python") and (
            config.getini("python_functions") != ["test"] or config.getini("python_classes") != ["Test"]
        ):
            self.partial = True
        self.total = len(session.items)


def run_tracked(problem_dir: Path, args: list[str]) -> int:
    import pytest

    coverage = RunCoverage()
    code = pytest.main(args, plugins=[coverage])
    if code == 0:
        if coverage.partial or not coverage.passed or coverage.passed != coverage.total:
            print("Not tracked: partial run")
        else:
            try:
                print(record_completion(problem_dir))
            except Exception as exc:
                print(f"Not tracked: {exc}", file=sys.stderr)
    return code


if __name__ == "__main__":
    raise SystemExit(run_tracked(Path(sys.argv[1]), sys.argv[2:]))
