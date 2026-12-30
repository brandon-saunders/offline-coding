// Reads and appends the progress event log (.tracker/events.jsonl), shared with scripts/progress.py.

import { randomUUID } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmdirSync, statSync } from "node:fs";
import path from "node:path";
import type { Action, ActionResult, ProblemProgress, Stage, Submission } from "../shared/types.ts";
import { COOLDOWN_MS, stageTarget } from "../src/lib/model.ts";
import { REPO_ROOT } from "./repo.ts";

// TRACKER_DIR lets you point the dashboard at a scratch log (e.g. sample data) without touching yours
export const TRACKER_DIR = process.env.TRACKER_DIR ? path.resolve(process.env.TRACKER_DIR) : path.join(REPO_ROOT, ".tracker");
export const EVENTS_FILE = path.join(TRACKER_DIR, "events.jsonl");

type Event =
  | { id: string; ts: string; type: "complete"; version?: 2; problem: string; source?: "run" | "manual" | "app"; submission?: Submission }
  | { id: string; ts: string; type: "attempt"; retryAt?: string; problem: string; submission: Submission }
  | { id: string; ts: string; type: "stage"; problem: string; stage: Stage }
  | { id: string; ts: string; type: "remove"; problem: string; target: string };

function readLog(file: string): string {
  return existsSync(file) ? readFileSync(file, "utf8") : "";
}

function parseEvents(log: string): Event[] {
  const events: Event[] = [];
  for (const line of log.split("\n")) {
    if (!line.trim()) continue;
    try {
      events.push(JSON.parse(line) as Event);
    } catch {
      // skip a torn or hand-edited line rather than losing the whole log
    }
  }
  return events;
}

function countSolve(entry: ProblemProgress, day: string): boolean {
  const target = stageTarget(entry.stage);
  if (target === null) return false;
  if (entry.stageSolves + 1 < target) {
    entry.stageSolves++;
    return false;
  }
  if (entry.promotedOn === day) return true;
  entry.stage = (entry.stage + 1) as Stage;
  entry.stageSolves = 0;
  entry.promotedOn = day;
  return false;
}

/** Replays the log into the current stage and completion history per problem. */
export function readProgress(file = EVENTS_FILE): Record<string, ProblemProgress> {
  return replay(readLog(file));
}

function replay(log: string): Record<string, ProblemProgress> {
  const progress: Record<string, ProblemProgress> = {};
  const events = parseEvents(log).sort((a, b) => Date.parse(a.ts) - Date.parse(b.ts));
  // Removed completions are skipped entirely, so the stage advance they caused reverts too
  const removed = new Set(events.flatMap((e) => (e.type === "remove" ? [e.target] : [])));
  for (const event of events) {
    if (event.type === "remove" || removed.has(event.id)) continue;
    const entry = (progress[event.problem] ??= { stage: 0, stageSolves: 0, completions: [], attempts: [] });
    let dailyLimit = false;
    if (event.type === "complete") {
      if (event.version === 2) {
        // The timestamp records the local day at the time of the solve, even after travel.
        dailyLimit = countSolve(entry, event.ts.slice(0, 10));
      } else {
        // Original events used one promotion per completion and earned no within-stage credit.
        if (entry.stage < 4) entry.stage = (entry.stage + 1) as Stage;
        entry.stageSolves = 0;
      }
      entry.completions.push({ id: event.id, ts: event.ts, stage: entry.stage, source: event.source ?? "run", dailyLimit: dailyLimit || undefined });
    } else if (event.type === "stage" && Number.isInteger(event.stage) && event.stage >= 0 && event.stage <= 4) {
      if (entry.stage !== event.stage) entry.stageSolves = 0;
      entry.stage = event.stage;
    }
    if ((event.type === "complete" || event.type === "attempt") && event.submission) {
      entry.attempts.push({
        id: event.id, ts: event.ts, stage: entry.stage, submission: event.submission,
        counted: event.type === "complete", dailyLimit,
        retryAt: event.type === "attempt" ? event.retryAt : undefined,
      });
    }
  }
  return progress;
}

/** Local time with its UTC offset, matching Python's datetime.now().astimezone().isoformat() */
function localIsoTimestamp(date = new Date()): string {
  const pad = (n: number) => String(Math.trunc(Math.abs(n))).padStart(2, "0");
  const offset = -date.getTimezoneOffset();
  const sign = offset >= 0 ? "+" : "-";
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}.${String(date.getMilliseconds()).padStart(3, "0")}` +
    `${sign}${pad(offset / 60)}:${pad(offset % 60)}`
  );
}

function recoverLock(lock: string): void {
  try {
    const owners = readdirSync(lock);
    if (owners.length === 0) {
      if (Date.now() - statSync(lock).mtimeMs < 30_000) return;
    } else if (owners.length === 1 && /^\d+$/.test(owners[0])) {
      try {
        process.kill(Number(owners[0]), 0);
        return;
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "ESRCH") return;
      }
      rmdirSync(path.join(lock, owners[0]));
    } else {
      return;
    }
    rmdirSync(lock);
  } catch {
    // Another writer may already have released or replaced the lock.
  }
}

// All three writers hold the same lock while checking the last solve and appending.
function lockLog(file: string): () => void {
  mkdirSync(path.dirname(file), { recursive: true });
  const lock = file + ".lock";
  const owner = path.join(lock, String(process.pid));
  const wait = new Int32Array(new SharedArrayBuffer(4));
  for (let i = 0; i < 50; i++) {
    try {
      mkdirSync(lock);
      mkdirSync(owner);
      return () => {
        rmdirSync(owner);
        rmdirSync(lock);
      };
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code === "ENOENT") continue; // Another writer cleaned up an empty lock.
      if (code !== "EEXIST") throw error;
      recoverLock(lock);
      Atomics.wait(wait, 0, 0, 10);
    }
  }
  throw new Error(`Tracker busy. Check for an abandoned lock at ${lock}`);
}

export function appendAction(
  action: Action | { type: "submit"; problem: string; submission: Submission },
  file = EVENTS_FILE,
  timestamp?: Date,
  // Desktop approvals can wait for minutes. Check their snapshot under the writer lock.
  checkStage?: (current: ProblemProgress | undefined) => boolean,
): Omit<ActionResult, "state"> {
  const unlock = lockLog(file);
  try {
    const now = timestamp ?? new Date();
    const log = readLog(file);
    const progress = action.type === "remove" ? undefined : replay(log)[action.problem];
    const base = { id: randomUUID().replaceAll("-", "").slice(0, 12), ts: localIsoTimestamp(now), problem: action.problem };
    let event: Event;
    switch (action.type) {
      case "complete":
      case "submit": {
        const submission = action.type === "submit" ? action.submission : undefined;
        if (submission) {
          const { status, passed, total } = submission.result;
          if (status !== "Accepted" || total <= 0 || passed !== total) {
            event = { ...base, type: "attempt", submission };
            break;
          }
        }
        const last = progress?.completions.at(-1);
        const eligible = last && Date.parse(last.ts) + COOLDOWN_MS;
        if (eligible !== undefined && now.getTime() < eligible) {
          const retryAt = localIsoTimestamp(new Date(eligible));
          if (!submission) return { eventId: null, retryAt };
          event = { ...base, type: "attempt", submission, retryAt };
        } else {
          event = { ...base, type: "complete", version: 2, source: submission ? "app" : "manual", submission };
        }
        break;
      }
      case "stage":
        if (checkStage && !checkStage(progress)) throw new Error("Stage preview is stale");
        if ((progress?.stage ?? 0) === action.stage) return { eventId: null };
        event = { ...base, type: "stage", stage: action.stage };
        break;
      case "remove":
        event = { ...base, type: "remove", target: action.completion };
        break;
    }
    const separator = log && !log.endsWith("\n") ? "\n" : "";
    appendFileSync(file, separator + JSON.stringify(event) + "\n", "utf8");
    return { eventId: event.id, retryAt: event.type === "attempt" ? event.retryAt : undefined };
  } finally {
    unlock();
  }
}
