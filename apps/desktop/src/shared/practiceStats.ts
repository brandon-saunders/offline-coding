import type { AppState } from './coding.ts'
import { dayNumber } from '../../../../modules/leetcode/dashboard/src/lib/model.ts'

export function currentStreak(perDay: ReadonlyMap<number, number>, today: number): number {
  // Yesterday's streak stays alive until the current local day ends.
  const end = (perDay.get(today) ?? 0) > 0 ? today : today - 1
  let streak = 0
  while ((perDay.get(end - streak) ?? 0) > 0) streak++
  return streak
}

interface Totals {
  solves: number
  attempts: number
}

interface Summary {
  today: Totals
  yesterday: Totals
  recent: Totals
  prior: Totals
  year: Totals
  streak: number
}

// Keep archived history in activity and streaks even after an exercise leaves the active lists.
export function countsByDay(
  state: AppState,
  today: number,
  source: 'completions' | 'attempts'
): Map<number, number> {
  const counts = new Map<number, number>()
  for (const { key } of [...state.problems, ...(state.archived ?? [])]) {
    for (const entry of state.progress[key]?.[source] ?? []) {
      const day = dayNumber(new Date(entry.ts))
      if (Number.isFinite(day) && day <= today) counts.set(day, (counts.get(day) ?? 0) + 1)
    }
  }
  return counts
}

export function lastSevenDays(
  perDay: ReadonlyMap<number, number>,
  today: number
): {
  completions: number
  activeDays: number
} {
  let completions = 0
  let activeDays = 0
  for (let ago = 0; ago < 7; ago++) {
    const count = perDay.get(today - ago) ?? 0
    completions += count
    if (count > 0) activeDays++
  }
  return { completions, activeDays }
}

export function longestStreak(perDay: ReadonlyMap<number, number>): number {
  let longest = 0
  for (const day of perDay.keys()) {
    if (perDay.has(day - 1)) continue
    let end = day + 1
    while (perDay.has(end)) end++
    longest = Math.max(longest, end - day)
  }
  return longest
}

// Only send counts, never submission records, source code, output or error messages.
export function practiceSummary(state: AppState, today = dayNumber(new Date())): Summary {
  const solved = countsByDay(state, today, 'completions')
  const attempts = countsByDay(state, today, 'attempts')
  const window = (since: number, until: number): Totals => {
    const count = { solves: 0, attempts: 0 }
    for (let ago = since; ago < until; ago++) {
      count.solves += solved.get(today - ago) ?? 0
      count.attempts += attempts.get(today - ago) ?? 0
    }
    return count
  }
  return {
    today: window(0, 1),
    yesterday: window(1, 2),
    recent: window(0, 7),
    prior: window(7, 14),
    year: window(0, 365),
    streak: currentStreak(solved, today)
  }
}
