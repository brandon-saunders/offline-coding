import { useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import type { AppState, Stage } from '../../../../shared/coding'
import { STAGES } from '../../ui/stages'
import { buildProblems, problemPath, STAGE_VALUES, type Problem } from './model'
import { DEFAULT_UI, filterAndSort, type UiState } from './filters'

const storageKey = 'coding.lists.v1'
const schema = z.object({
  lists: z.array(z.object({ id: z.uuid(), name: z.string(), keys: z.array(z.string()) })),
  pins: z.array(z.string())
})
export type Library = z.infer<typeof schema>
export type CustomList = Library['lists'][number]
export interface ProblemList {
  id: string
  name: string
  rows: Problem[]
  stage?: Stage
  custom?: CustomList
  color: string
}
export type ListDialog =
  | { kind: 'new' }
  | { kind: 'edit' | 'delete'; list: CustomList }
  | { kind: 'membership'; problem: Problem }

function readLibrary(): Library | null {
  try {
    const raw = localStorage.getItem(storageKey)
    return raw === null ? { lists: [], pins: [] } : schema.parse(JSON.parse(raw))
  } catch {
    return null
  }
}

const palette = ['var(--accent-bright)', 'var(--teal)', 'var(--stage-learning)', 'var(--blue)']

function buildLists(library: Library, rows: Problem[], archived: Problem[]): ProblemList[] {
  const all = { id: 'all', name: 'All Problems', rows, color: 'var(--accent-bright)' }
  const stages = STAGE_VALUES.map((stage) => ({
    id: 'stage-' + stage,
    name: STAGES[stage].name,
    stage,
    color: STAGES[stage].color,
    rows: rows.filter((p) => p.stage === stage)
  }))
  const custom = library.lists.map((list, i) => {
    const keys = new Set(list.keys)
    return {
      id: list.id,
      name: list.name,
      custom: list,
      color: palette[i % palette.length],
      rows: rows.filter((p) => keys.has(p.key))
    }
  })
  return [
    all,
    ...stages,
    ...custom,
    { id: 'archived', name: 'Archived', rows: archived, color: 'var(--ink-subtle)' }
  ]
}

export interface Lists {
  library: Library
  lists: ProblemList[]
  active?: ProblemList
  selected: ProblemList
  pinned: ProblemList[]
  dialog?: ListDialog
  setDialog(dialog?: ListDialog): void
  save(next: Library, open?: string): void
  pin(id: string): void
  openList(id: string): void
  openProblem(problem: Problem): void
  unreadable: boolean
}
export function useLists(
  state: AppState | undefined,
  problems: Problem[],
  today: number,
  filters: UiState,
  current: Problem | undefined,
  onError: (message: string) => void
): Lists {
  const [stored, setStored] = useState(readLibrary)
  const [dialog, setDialog] = useState<ListDialog>()
  const [ui, setUi] = filters
  const { search, pathname } = useLocation()
  const navigate = useNavigate()
  const library = useMemo(() => stored ?? { lists: [], pins: [] }, [stored])
  const archived = useMemo(
    () =>
      state?.archived?.length ? buildProblems({ ...state, problems: state.archived }, today) : [],
    [state, today]
  )
  const lists = useMemo(
    () => buildLists(library, filterAndSort(problems, ui), filterAndSort(archived, ui)),
    [library, problems, archived, ui]
  )
  const params = new URLSearchParams(search)
  const id = params.has('archived') ? 'archived' : params.get('list')
  const inProblem = pathname.startsWith('/coding/problem')
  const active = lists.find(
    (l) =>
      l.id === id &&
      (!inProblem ||
        (l.id !== 'archived' && (!l.custom || !current || l.custom.keys.includes(current.key))))
  )
  const selected = active ?? lists[0]
  const pinned = library.pins.flatMap((key) => lists.filter((l) => l.id === key))
  function update(next: Library): boolean {
    if (!stored) {
      onError('The saved lists could not be read. Your existing data was left intact.')
      return false
    }
    try {
      localStorage.setItem(storageKey, JSON.stringify(next))
      setStored(next)
      return true
    } catch {
      onError('Could not save your lists. Check available storage and try again.')
      return false
    }
  }
  function pin(id: string): void {
    const pins = library.pins.includes(id)
      ? library.pins.filter((p) => p !== id)
      : [id, ...library.pins]
    update({ ...library, pins })
  }
  function openList(id: string): void {
    const list = lists.find((l) => l.id === id)
    if (list?.stage !== undefined && ui.stage !== null && ui.stage !== list.stage)
      setUi({ ...ui, stage: null })
    if (
      inProblem &&
      current &&
      id !== 'archived' &&
      list?.rows.some((p) => p.key === current.key)
    ) {
      void navigate(problemPath(current.key, id))
    } else
      void navigate(id === 'archived' ? '/coding/tracker?archived' : '/coding/tracker?list=' + id)
  }
  function openProblem(p: Problem): void {
    if (!active && ui.q) setUi({ ...ui, q: '' })
    void navigate(problemPath(p.key, selected.id))
  }
  function save(next: Library, open?: string): void {
    if (!update(next)) return
    setDialog(undefined)
    if (open) {
      setUi(DEFAULT_UI)
      void navigate('/coding/tracker?list=' + open)
    } else if (dialog?.kind === 'delete') {
      setUi(DEFAULT_UI)
      void navigate('/coding/tracker', { replace: true })
    }
  }
  return {
    library,
    lists,
    active,
    selected,
    pinned,
    dialog,
    setDialog,
    save,
    pin,
    openList,
    openProblem,
    unreadable: !stored
  }
}
