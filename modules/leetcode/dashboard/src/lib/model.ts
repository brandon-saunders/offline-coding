import type { AppState, Completion, Difficulty, ProblemMeta, Stage } from "../../shared/types.ts";

// Global filters match a topic slug across all collections.
export function uniqueTopics(topics: AppState["topics"]) {
  return Array.from(new Map(topics.map((topic) => [topic.slug, topic])).values());
}

export interface StageInfo {
  name: string;
  short: string;
  color: string;
  /** Color used in stacked bars and charts */
  bar: string;
  /** Fraction of the inner pie in the status icon */
  frac: number;
  /** Review interval in days; null for Not Started */
  interval: number | null;
}

export const STAGES: readonly StageInfo[] = [
  { name: "Not Started", short: "New", color: "#8a8f98", bar: "#2a2c33", frac: 0, interval: null },
  { name: "Learn", short: "Learn", color: "#f2994a", bar: "#f2994a", frac: 0.25, interval: 1 },
  { name: "Review", short: "Review", color: "#f2c94c", bar: "#f2c94c", frac: 0.5, interval: 3 },
  { name: "Check", short: "Check", color: "#828fff", bar: "#5e6ad2", frac: 0.75, interval: 7 },
  { name: "Cold", short: "Cold", color: "#4cb782", bar: "#4cb782", frac: 1, interval: 30 },
];

export const STAGE_VALUES: readonly Stage[] = [0, 1, 2, 3, 4];

export const DIFFICULTIES: Record<Difficulty, { color: string; rank: number }> = {
  Easy: { color: "#26b5ce", rank: 1 },
  Medium: { color: "#f2c94c", rank: 2 },
  Hard: { color: "#eb5757", rank: 3 },
};

export const DUE_COLOR = "#f2994a";

export interface PracticeProblem extends ProblemMeta {
  stage: Stage;
  stageSolves: number;
  promotedToday: boolean;
  completions: Completion[];
  times: number;
  /** Local calendar day number of the last completion */
  lastDay: number | null;
  /** Days since the last completion */
  lastAgo: number | null;
}

export interface Problem extends PracticeProblem {
  /** Days until the next review (negative when overdue); null when there is no schedule */
  dueIn: number | null;
  due: boolean;
}

// ---------- dates ----------

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** Calendar day index in local time, so day math ignores DST and time of day */
export function dayNumber(date: Date): number {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
}

export function dateFromDay(day: number): Date {
  const utc = new Date(day * 86_400_000);
  return new Date(utc.getUTCFullYear(), utc.getUTCMonth(), utc.getUTCDate());
}

export function shortDate(day: number): string {
  const d = dateFromDay(day);
  return `${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

export function longDate(day: number): string {
  const d = dateFromDay(day);
  return `${WEEKDAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

export function relativeDays(ago: number | null): string {
  if (ago === null) return "—";
  if (ago === 0) return "Today";
  if (ago === 1) return "Yesterday";
  if (ago < 30) return `${ago}d ago`;
  return `${Math.round(ago / 7)}w ago`;
}

// ---------- problems ----------

export function buildPracticeProblems(state: AppState, today: number): PracticeProblem[] {
  const localDate = new Date(today * 86_400_000).toISOString().slice(0, 10);
  return state.problems.map((meta) => {
    const progress = state.progress[meta.key];
    const stage = progress?.stage ?? 0;
    const completions = progress?.completions ?? [];
    const lastDay = completions.length
      ? Math.max(...completions.map((c) => dayNumber(new Date(c.ts))))
      : null;
    const lastAgo = lastDay === null ? null : today - lastDay;
    return {
      ...meta,
      stage,
      stageSolves: progress?.stageSolves ?? 0,
      promotedToday: progress?.promotedOn === localDate,
      completions,
      times: completions.length,
      lastDay,
      lastAgo,
    };
  });
}

// Only the standalone dashboard uses review intervals.
export function buildProblems(state: AppState, today: number): Problem[] {
  return buildPracticeProblems(state, today).map((p) => {
    const interval = STAGES[p.stage].interval;
    const dueIn = interval === null || p.lastAgo === null ? null : interval - p.lastAgo;
    return { ...p, dueIn, due: dueIn !== null && dueIn <= 0 };
  });
}

export interface DueInfo {
  label: string;
  long: string;
  short: string;
  color: string;
  weight: number;
  overdue: boolean;
}

export function dueInfo(p: Problem): DueInfo {
  const plain = { color: "#8a8f98", weight: 400, overdue: false };
  if (p.dueIn === null) {
    if (p.stage === 0) return { ...plain, label: "—", long: "Not started", short: "—" };
    return { ...plain, label: "—", long: "No completions yet", short: "—" };
  }
  if (p.dueIn < 0) {
    const late = -p.dueIn;
    return { label: `Overdue ${late}d`, long: `Review overdue by ${late}d`, short: `${late}d late`, color: DUE_COLOR, weight: 500, overdue: true };
  }
  if (p.dueIn === 0) {
    return { label: "Due today", long: "Review due today", short: "Today", color: DUE_COLOR, weight: 500, overdue: true };
  }
  return { label: `in ${p.dueIn}d`, long: `Next review in ${p.dueIn}d`, short: `${p.dueIn}d`, color: "#d0d6e0", weight: 400, overdue: false };
}

export function nextStage(stage: Stage): Stage | null {
  return stage < 4 ? ((stage + 1) as Stage) : null;
}

/** Collection order, then folder number: LeetCode, OA prep, project-based */
export function compareById(a: PracticeProblem, b: PracticeProblem): number {
  const order = { leetcode: 0, oa: 1, project: 2 };
  if (a.collection !== b.collection) return order[a.collection] - order[b.collection];
  // LeetCode numbers are unique across topics; OA numbers restart per company
  if (a.collection === "oa" && a.topicSlug !== b.topicSlug) return a.topicSlug.localeCompare(b.topicSlug);
  return a.num - b.num;
}

export function problemPath(key: string): string {
  return `/tracker/${key}`;
}

export const COOLDOWN_MS = 60 * 60 * 1000;

export function stageTarget(stage: Stage): number | null {
  return stage === 4 ? null : stage === 0 ? 1 : 3;
}

export function progressLabel(p: PracticeProblem): string {
  const target = stageTarget(p.stage);
  const name = STAGES[p.stage].name;
  return target === null ? name : `${name}, ${p.stageSolves} of ${target} solve${target === 1 ? "" : "s"} toward ${STAGES[p.stage + 1].name}`;
}

export function trackerLabel(p: PracticeProblem): string {
  return `Open ${p.title}. ${progressLabel(p)}. ${p.times} lifetime completion${p.times === 1 ? "" : "s"}`;
}

export function progressHint(p: PracticeProblem): string {
  const target = stageTarget(p.stage);
  if (target === null) return "";
  const remaining = target - p.stageSolves;
  const hint = `${remaining} more solve${remaining === 1 ? "" : "s"} to reach ${STAGES[p.stage + 1].name}`;
  return p.promotedToday && remaining === 1 ? hint + " (daily limit, tomorrow at the earliest)" : hint;
}

export function meterProps(p: PracticeProblem) {
  const target = stageTarget(p.stage);
  const label = progressLabel(p);
  return {
    role: "img",
    "aria-label": label,
    title: label,
    className: "solve-meter",
    style: {
      width: target === 1 ? 8 : 28,
      color: STAGES[p.stage].color,
      backgroundImage: `linear-gradient(to right, currentColor ${p.stageSolves * 10}px, transparent 0)`,
    },
  };
}

export function nextSolveTime(ts: string): string {
  const date = new Date(Math.ceil(Date.parse(ts) / 1000) * 1000);
  return date.toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", second: "2-digit", timeZoneName: "short" });
}

export function cooldownFeedback(retryAt: string): string {
  return `60-minute cooldown. Next solve counts at ${nextSolveTime(retryAt)}.`;
}

export function solveFeedback(ts: string, dailyLimit = false): string {
  const next = nextSolveTime(new Date(Date.parse(ts) + COOLDOWN_MS).toISOString());
  return (dailyLimit ? "Daily promotion limit reached. Solve again on a later day to advance. " : "") +
    `Next solve counts at ${next}.`;
}
