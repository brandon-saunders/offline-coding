import type { Difficulty, Stage } from './coding.ts'
import {
  compareById,
  DIFFICULTIES,
  type PracticeProblem as Problem
} from '../../../../modules/leetcode/dashboard/src/lib/model.ts'

export type SortKey = 'last' | 'times' | 'diff' | 'id'
export interface TrackerUi {
  stage: Stage | null
  diff: Difficulty | 'All'
  topic: string
  sort: SortKey
  q: string
}

export const DEFAULT_UI: TrackerUi = { stage: null, diff: 'All', topic: '', sort: 'id', q: '' }

export function hasFilters(ui: TrackerUi): boolean {
  return (
    ui.stage !== null || ui.diff !== 'All' || ui.topic !== '' || ui.sort !== 'id' || ui.q !== ''
  )
}

const SORTERS: Record<SortKey, (a: Problem, b: Problem) => number> = {
  last: (a, b) => (a.lastAgo ?? Infinity) - (b.lastAgo ?? Infinity),
  times: (a, b) => b.times - a.times,
  diff: (a, b) => DIFFICULTIES[b.difficulty].rank - DIFFICULTIES[a.difficulty].rank,
  id: () => 0
}

export function filterAndSort(problems: Problem[], ui: TrackerUi): Problem[] {
  const query = ui.q.trim().toLowerCase()
  const byId = query.startsWith('#')
  const q = byId ? query.slice(1).trim() : query
  return problems
    .filter(
      (p) =>
        (ui.diff === 'All' || p.difficulty === ui.diff) &&
        (!ui.topic || p.topicSlug === ui.topic) &&
        (ui.stage === null || p.stage === ui.stage) &&
        (!q || p.id.toLowerCase() === q || (!byId && p.title.toLowerCase().includes(q)))
    )
    .sort((a, b) => SORTERS[ui.sort](a, b) || compareById(a, b))
}
