import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import type { EditorSnapshot, View, ViewCommand } from '../../../../shared/workspace'
import type { AppState } from '../../../../shared/coding'
import { problemPath } from './model'
import type { UiState } from './filters'
import type { Evaluation } from './types'

export interface EditorPort {
  read(): EditorSnapshot
  save(): boolean
  replace(before: string, after: string, revision: string): boolean
  output(): void
}
interface Props {
  state?: AppState
  visit: string
  page: 0 | 1
  current?: string
  busy: boolean
  filters: UiState
  setState: (value: AppState) => void
  outputs: Record<string, Evaluation>
  setOutputs: React.Dispatch<React.SetStateAction<Record<string, Evaluation>>>
}
export function useWorkspace(props: Props): RefObject<EditorPort | null> {
  const editor = useRef<EditorPort>(null)
  const navigate = useNavigate()
  const location = useLocation()
  const latest = useRef({ ...props, location })
  useLayoutEffect(() => {
    latest.current = { ...props, location }
  })
  useEffect(() => {
    const bridge = window.hub?.composer
    if (!bridge) return
    function snapshot(): View | null {
      const { busy, page, filters, current, visit } = latest.current
      const base = { busy, location: visit }
      if (page === 0) return { ...base, page: 'Tracker', filters: filters[0] }
      const value = editor.current?.read()
      if (!current || value?.key !== current) return null
      return { ...base, page: 'Problem', editor: value }
    }
    const frame = (): Promise<void> =>
      new Promise((resolve) => requestAnimationFrame(() => resolve()))
    async function afterCommit(ready: () => boolean): Promise<View | null> {
      // React can commit the refreshed catalog and the route on different frames.
      // A missing editor in between those commits is not the final workspace.
      for (let i = 0; i < 180; i++) {
        await frame()
        const next = snapshot()
        if (next && ready()) return next
      }
      return null
    }
    async function handle(command: ViewCommand, id: string): Promise<View | null> {
      const view = snapshot()
      if ('location' in command && view?.location !== command.location) return null
      const { setState, setOutputs, filters } = latest.current
      switch (command.type) {
        case 'read':
          return view
        case 'open':
          if (editor.current?.save() === false) return null
          await navigate(problemPath(command.key), { state: { composer: id } })
          for (let i = 0; i < 180; i++) {
            await frame()
            const now = latest.current.location
            if (latest.current.visit === command.location) continue
            if (now.state?.composer !== id) return null
            const loaded = snapshot()
            if (loaded?.editor?.key === command.key) return loaded
          }
          return null
        case 'save':
          return editor.current?.save() === false ? null : snapshot()
        case 'replace':
          if (
            !view?.editor ||
            view.editor.key !== command.key ||
            view.busy ||
            view.editor.preview ||
            !editor.current?.replace(command.before, command.after, command.revision)
          )
            return null
          return snapshot()
        case 'refresh': {
          const updated = await window.hub!.coding.load()
          const goBack = command.tracker && latest.current.visit === view?.location
          if (goBack) await navigate('/coding/tracker', { replace: true })
          setState(updated)
          return afterCommit(
            () =>
              latest.current.state === updated &&
              (!goBack || latest.current.visit !== view?.location)
          )
        }
        case 'result':
          setOutputs((old) => ({
            ...old,
            [command.key]: { code: command.code, result: command.result, mode: 'run' }
          }))
          if (view?.editor?.key === command.key && !view.editor.preview) editor.current?.output()
          return afterCommit(() => latest.current.outputs[command.key]?.result === command.result)
        case 'filters':
          if (view?.page !== 'Tracker' && editor.current?.save() === false) return null
          filters[1](command.value)
          await navigate(
            command.value.stage === null
              ? '/coding/tracker?list=all'
              : '/coding/tracker?list=stage-' + command.value.stage
          )
          return afterCommit(
            () => latest.current.page === 0 && latest.current.filters[0] !== filters[0]
          )
      }
    }
    return bridge.onWorkspace(({ id, command }) => {
      void handle(command, id)
        .then(
          (value) => bridge.rendered(id, value),
          () => bridge.rendered(id, null)
        )
        .catch(() => {})
    })
  }, [navigate])
  return editor
}
