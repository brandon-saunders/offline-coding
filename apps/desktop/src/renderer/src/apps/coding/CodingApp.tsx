import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useParams, useNavigate } from 'react-router-dom'
import type { AppState, Mode } from '../../../../shared/coding'
import { useLayout, type Section } from '../../hub/layout'
import { ComposerDock } from '../../hub/ComposerDock'
import { TitleBar } from '../../hub/TitleBar'
import { useUpdates } from '../../hub/settings/useUpdates'
import { Settings } from '../../hub/settings/Settings'
import type { AgentSettings } from '../../../../shared/agents'
import '../../hub/hub.css'
import { Toast, type ToastContent } from '../../ui/Toast'
import { DEFAULT_UI, useTrackerUi } from './filters'
import { useLists } from './lists'
import { ListEditor } from './ListControls'
import {
  buildProblems,
  compareById,
  cooldownFeedback,
  dayNumber,
  solveFeedback,
  type Problem
} from './model'
import { viewClass } from './preferences'
import { useWorkspace } from './useWorkspace'
import { Sidebar } from './Sidebar'
import { TrackerPage } from './TrackerPage'
import type { DashboardProps, Evaluation } from './types'
import './dashboard.css'
import './coding.css'
import './lists.css'

const Agents = lazy(() => import('../../composer/Agents'))
const Providers = lazy(() => import('../../composer/Providers'))
const Composer = lazy(() => import('../../composer/Composer'))
const ProblemPage = lazy(() => import('./ProblemPage'))

export default function CodingApp(): React.JSX.Element {
  const [state, setState] = useState<AppState>()
  const [error, setError] = useState('')
  const [today, setToday] = useState(() => dayNumber(new Date()))
  const [toast, setToast] = useState<ToastContent>()
  const [outputs, setOutputs] = useState<Record<string, Evaluation>>({})
  const layout = useLayout()
  const updates = useUpdates()
  const sidebar = layout.shown
  const [sectionName, setSectionName] = useState<Section>('Appearance')
  const filters = useTrackerUi()
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [agentDraft, setAgentDraft] = useState<AgentSettings>()
  const [agentId, setAgentId] = useState('orchestrator')
  const navigate = useNavigate()
  const { pathname, search, key: routeKey } = useLocation()
  const trackerScroll = useRef<HTMLDivElement>(null)
  // Browser Back can visit the same history key. Each visit gets distinct approvals.
  const [visit, setVisit] = useState({ key: routeKey, serial: 0 })
  if (visit.key !== routeKey) setVisit({ key: routeKey, serial: visit.serial + 1 })
  const location = routeKey + '-' + visit.serial
  const isProblem = pathname.startsWith('/coding/problem')
  const page = isProblem ? 1 : 0
  const [visitedPages, setVisitedPages] = useState(() => 1 << page)
  if ((visitedPages & (1 << page)) === 0) setVisitedPages(visitedPages | (1 << page))

  const [savedKey, setSavedKey] = useState(() => {
    try {
      return localStorage.getItem('coding.last') ?? ''
    } catch {
      return ''
    }
  })

  const problems = useMemo(() => (state ? buildProblems(state, today) : []), [state, today])
  const { '*': requested } = useParams()
  const last = requested || savedKey
  const current = useMemo(
    () =>
      problems.find((p) => p.key === last) ??
      (requested
        ? undefined
        : ([...problems].sort(compareById).find((p) => p.stage === 0) ?? problems[0])),
    [problems, last, requested]
  )
  const lists = useLists(state, problems, today, filters, current, setError)
  const listId = lists.selected.id
  if (isProblem && current && current.key !== savedKey) setSavedKey(current.key)
  useEffect(() => {
    if (!isProblem || !current) return
    try {
      localStorage.setItem('coding.last', current.key)
      localStorage.setItem('coding.lastList', listId)
    } catch {
      /* Practice remains available without local storage. */
    }
  }, [isProblem, current, listId])
  useEffect(() => {
    if (!window.hub) return
    let live = true
    const refresh = (): void => {
      window
        .hub!.coding.load()
        .then((s) => {
          if (live) {
            setState(s)
            setError('')
          }
        })
        .catch((e) => {
          if (live) setError(e.message)
        })
    }
    refresh()
    const timer = setInterval(() => setToday(dayNumber(new Date())), 30000)
    window.addEventListener('focus', refresh)
    return () => {
      live = false
      clearInterval(timer)
      window.removeEventListener('focus', refresh)
    }
  }, [])
  useEffect(() => {
    if (!toast) return
    const dismiss = (e: PointerEvent): void => {
      if (!(e.target as Element).closest('.toast')) setToast(undefined)
    }
    window.addEventListener('pointerdown', dismiss)
    return () => window.removeEventListener('pointerdown', dismiss)
  }, [toast])

  const act = useCallback<DashboardProps['act']>(async (action) => {
    try {
      setState(await window.hub!.coding.change(action))
      setToast(undefined)
    } catch {
      setError('Could not save the progress change.')
    }
  }, [])

  const evaluate = useCallback(
    async (p: Problem, code: string, mode: Mode): Promise<void> => {
      const update = (patch: Partial<Evaluation>): void =>
        setOutputs((prev) => ({ ...prev, [p.key]: { code, mode, ...patch } }))
      update({})
      try {
        const {
          result,
          eventId,
          state: nextState
        } = await window.hub!.coding.judge(p.key, code, mode)
        update({ result, eventId })
        if (nextState) setState(nextState)
        const attempt = nextState?.progress[p.key]?.attempts.find((a) => a.id === eventId)
        if (attempt && eventId && result.status === 'Accepted') {
          setToast({
            message: `#${p.id} · ${attempt.counted ? 'Completion logged' : 'Accepted · Not counted'}`,
            detail: attempt.counted
              ? solveFeedback(attempt.ts, attempt.dailyLimit)
              : attempt.retryAt
                ? cooldownFeedback(attempt.retryAt)
                : 'All tests must pass.',
            undo: attempt.counted
              ? () => void act({ type: 'remove', problem: p.key, completion: eventId })
              : undefined
          })
        }
      } catch (e) {
        update({
          result: {
            status: 'Could not finish',
            trace: String(e).split('Error: ').pop(),
            ms: 0,
            passed: 0,
            total: 0,
            cases: []
          }
        })
      }
    },
    [act]
  )

  const busy = Object.values(outputs).some((o) => !o.result)
  const editorPort = useWorkspace({
    outputs,
    state,
    visit: location,
    page,
    current: isProblem ? current?.key : undefined,
    busy,
    filters,
    setState,
    setOutputs
  })
  useEffect(() => {
    if (state && isProblem && (!current || (requested && requested !== current.key)))
      void navigate('/coding/tracker', { replace: true })
  }, [current, state, isProblem, requested, navigate])
  const archive = async (key: string, hide: boolean): Promise<void> => {
    if (!state?.archiveRevision || busy) return
    if (hide) {
      if (
        !window.confirm(
          'Archive ' +
            (current?.title ?? 'this problem') +
            '? Your draft, files and progress will be kept. Restore it from Tracker → Archived.'
        )
      )
        return
      if (!editorPort.current?.save()) {
        setError('Could not save this draft. Nothing was archived.')
        return
      }
    }
    try {
      const next = await window.hub!.coding.archive(key, hide, state.archiveRevision)
      setState(next)
      if (hide) await navigate('/coding/tracker', { replace: true })
      setToast({ message: hide ? 'Problem archived' : 'Problem restored' })
    } catch {
      setError('Could not update the archive. Check the source folder and refresh Tracker.')
    }
  }
  return (
    <div className="hub">
      <TitleBar
        sidebar={sidebar}
        toggle={layout.toggleLeft}
        onHome={() => {
          const [ui, setUi] = filters
          if (ui.q) setUi({ ...ui, q: '' })
          if (isProblem || search) void navigate('/coding/tracker')
          trackerScroll.current?.scrollTo(0, 0)
        }}
        composer={layout.open}
        toggleComposer={layout.toggleComposer}
      />
      <Settings
        updates={updates}
        open={settingsOpen}
        setOpen={setSettingsOpen}
        layout={layout}
        section={sectionName}
        setSection={setSectionName}
        archived={() => {
          filters[1](DEFAULT_UI)
          void navigate('/coding/tracker?archived')
        }}
        providers={
          <Suspense fallback={null}>
            <Providers />
          </Suspense>
        }
        agents={
          <Suspense fallback={null}>
            <Agents
              draft={agentDraft}
              setDraft={setAgentDraft}
              id={agentId}
              select={setAgentId}
              entries={[...(state?.problems ?? []), ...(state?.archived ?? [])]}
            />
          </Suspense>
        }
      />
      <div className="hub-body">
        {!state ? (
          <div className="blank" role="status">
            {error || (window.hub ? 'Loading problems…' : 'Open the desktop app to practice.')}
          </div>
        ) : (
          <div className="app coding">
            <Sidebar
              state={state}
              filters={filters}
              current={isProblem ? current : undefined}
              lists={lists}
              update={updates.status?.available}
              openSettings={(section) => {
                if (section) setSectionName(section)
                setSettingsOpen(true)
              }}
              shown={sidebar}
              width={layout.leftWidth}
              setWidth={layout.setLeft}
            />
            <main className="main">
              <div className={viewClass(0, page)} inert={page !== 0}>
                <div className="scr tracker-scroll" ref={trackerScroll}>
                  {(visitedPages & (1 << 0)) !== 0 && (
                    <TrackerPage
                      state={state}
                      filters={filters}
                      lists={lists}
                      today={today}
                      sidebarOpen={sidebar}
                      busy={busy}
                      restore={(key) => void archive(key, false)}
                    />
                  )}
                </div>
              </div>
              <div className={viewClass(1, page)} inert={page !== 1}>
                {current && (visitedPages & (1 << 1)) !== 0 && (
                  <Suspense fallback={<div className="page muted">Loading problem…</div>}>
                    <ProblemPage
                      key={current.key}
                      port={editorPort}
                      addToList={() => lists.setDialog({ kind: 'membership', problem: current })}
                      archive={() => void archive(current.key, true)}
                      p={current}
                      act={act}
                      attempts={state.progress[current.key]?.attempts ?? []}
                      busy={busy}
                      output={outputs[current.key]}
                      evaluate={evaluate}
                    />
                  </Suspense>
                )}
              </div>
            </main>
            {lists.dialog && <ListEditor dialog={lists.dialog} lists={lists} problems={problems} />}
            {toast && (
              <div className="toast-wrap" role="status">
                <Toast {...toast} />
              </div>
            )}
            {error && (
              <button className="btn toast-wrap" onClick={() => setError('')}>
                {error}
              </button>
            )}
          </div>
        )}
        {layout.visited && (
          <ComposerDock layout={layout}>
            <Suspense fallback={null}>
              <Composer
                session={layout.session}
                problems={problems}
                page={
                  isProblem && current
                    ? {
                        page: 'Problem',
                        location,
                        key: current.key,
                        label: current.id + ' · ' + current.title
                      }
                    : { page: 'Tracker', location }
                }
                settings={(next) => {
                  setSectionName(next)
                  setSettingsOpen(true)
                }}
              />
            </Suspense>
          </ComposerDock>
        )}
      </div>
    </div>
  )
}
