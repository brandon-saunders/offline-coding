import { flushSync } from 'react-dom'
import type { EditorPort } from './useWorkspace'
import type { EditorSnapshot } from '../../../../shared/workspace'
import { memo, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import { Play, RotateCcw } from './Icons'
import type { Attempt, Mode, Source } from '../../../../shared/coding'
import { editorCode, editorResult, newlineCount } from '../../../../shared/practice'
import { Icon } from '../../hub/Icon'
import { StageIcon } from '../../ui/StageIcon'
import { Tooltip } from '../../ui/Tooltip'
import { AddToList } from './ListControls'
import { Divider, Dropdown } from './Controls'
import { Editor } from './Editor'
import { Markdown } from './Markdown'
import { DIFFICULTIES, meterProps, progressHint, STAGES, STAGE_VALUES, type Problem } from './model'
import { DEFAULT_PROBLEM_WIDTH, usePreference, viewClass } from './preferences'
import { Output, Submissions } from './Results'
import type { DashboardProps, Evaluation } from './types'

const tabs = [
  { id: 'problem', label: 'Description', icon: 'M4 2h5l3 3v9H4zM9 2v3h3M6 8h4M6 11h4' },
  {
    id: 'preface',
    label: 'Preface',
    icon: 'M6 11c0-2-2-2-2-5a4 4 0 1 1 8 0c0 3-2 3-2 5zM7 13.5h2'
  },
  { id: 'solution', label: 'Solution', icon: 'M6 4 2 8l4 4M10 4l4 4-4 4' },
  {
    id: 'submissions',
    label: 'Submissions',
    icon: 'M2.5 3v3H6M2.5 6a5.5 5.5 0 1 1 0 4M8 5v3l2 1.5'
  },
  { id: 'output', label: 'Output', icon: 'M2 3h12v10H2zM4 6l2 2-2 2M8 10h3' }
]
const STAGE_OPTIONS = STAGE_VALUES.map((stage) => ({
  value: stage,
  label: (
    <>
      <StageIcon stage={stage} />
      {STAGES[stage].name}
    </>
  )
}))
const Document = memo(Markdown)
interface Props {
  archive: () => void
  addToList: () => void
  port: React.RefObject<EditorPort | null>
  p: Problem
  attempts: Attempt[]
  act: DashboardProps['act']
  evaluate: (p: Problem, code: string, mode: Mode) => Promise<void>
  output?: Evaluation
  busy: boolean
}
export function ProblemPage(props: Props): React.JSX.Element {
  const [source, set] = useState<Source>()
  const [failed, setFailed] = useState(false)
  const key = props.p.key
  useEffect(() => {
    let live = true
    window
      .hub!.coding.source(key)
      .then((s) => {
        if (live) set(s)
      })
      .catch(() => {
        if (live) setFailed(true)
      })
    return () => {
      live = false
    }
  }, [key])
  if (!source)
    return (
      <div className="page muted">
        {failed ? 'Could not load the problem.' : 'Loading problem…'}
      </div>
    )
  return <Workspace {...props} source={source} />
}

export default ProblemPage

const ProblemHeader = memo(function ProblemHeader({
  p,
  act,
  archive,
  addToList,
  busy
}: Pick<Props, 'p' | 'act' | 'archive' | 'addToList' | 'busy'>): React.JSX.Element {
  return (
    <header className="problem-header">
      <h1 className="page-title">
        {p.id}. {p.title}
      </h1>
      <div className="problem-badges">
        <Dropdown
          label="Stage"
          value={p.stage}
          options={STAGE_OPTIONS}
          onChange={(stage) => {
            if (stage !== p.stage) void act({ type: 'stage', problem: p.key, stage })
          }}
        />
        <span className="pill">
          <span className="dot" style={{ background: DIFFICULTIES[p.difficulty].color }} />
          {p.difficulty}
        </span>
        <span className="pill">{p.topic}</span>
        <AddToList problem={p} open={addToList} />
        <button className="btn ghost" onClick={archive} disabled={busy}>
          Archive
        </button>
      </div>
      <div className="problem-badges card-note" style={{ marginTop: 10 }}>
        {p.stage !== 4 && (
          <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span {...meterProps(p)} />
            {progressHint(p)}
          </span>
        )}
        <span>
          {p.times} lifetime {p.times === 1 ? 'completion' : 'completions'}
        </span>
      </div>
    </header>
  )
})

function Workspace({
  archive,
  addToList,
  port,
  p,
  act,
  source,
  attempts,
  evaluate,
  output,
  busy
}: Props & { source: Source }): React.JSX.Element {
  const [problemWidth, setProblemWidth] = usePreference('problemWidth', DEFAULT_PROBLEM_WIDTH)
  const [enabled, setEnabled] = usePreference('completions', true)
  const [selected, select] = useState('')
  const [tab, setTab] = useState(0)
  const [visitedTabs, setVisitedTabs] = useState(1)
  const draftKey = 'coding.draft.' + p.key
  const [draft, setDraft] = useState(() => {
    const saved = localStorage.getItem(draftKey)
    return saved === null ? source.initial : editorCode(saved, source.provided)
  })
  const [unsaved, setUnsaved] = useState(false)
  const out = useRef<HTMLDivElement>(null)
  const saveTimer = useRef<number | undefined>(undefined)
  const pendingDraft = useRef<string | null>(null)

  const revision = useRef(crypto.randomUUID())
  const [selection, setSelection] = useState<EditorSnapshot['selection']>()
  const flushDraft = useCallback((): boolean => {
    window.clearTimeout(saveTimer.current)
    if (pendingDraft.current === null) return true
    const value = pendingDraft.current
    try {
      localStorage.setItem(draftKey, value)
      if (localStorage.getItem(draftKey) !== value) throw new Error('Draft save failed')
      pendingDraft.current = null
      setUnsaved(false)
      return true
    } catch {
      setUnsaved(true)
      return false
    }
  }, [draftKey])

  useEffect(() => {
    const save = (event: Event): void => {
      if (!flushDraft()) event.preventDefault()
    }
    window.addEventListener('backup-flush', save)
    window.addEventListener('pagehide', flushDraft)
    return () => {
      window.removeEventListener('backup-flush', save)
      window.removeEventListener('pagehide', flushDraft)
      flushDraft()
    }
  }, [flushDraft])

  const openTab = useCallback((next: number): void => {
    setTab(next)
    setVisitedTabs((mask) => mask | (1 << next))
  }, [])

  const preview = useMemo(() => attempts.find((a) => a.id === selected), [attempts, selected])
  const outputAttempt = useMemo(
    () => (preview ? preview : attempts.find((a) => a.id === output?.eventId)),
    [attempts, preview, output?.eventId]
  )
  const snapshot = useMemo(() => {
    if (!preview) return
    const { code, result } = preview.submission
    const visible = editorCode(code, source.provided)
    return {
      code: visible,
      result: editorResult(result, newlineCount(code) - newlineCount(visible))
    }
  }, [preview, source.provided])
  const code = snapshot?.code ?? draft
  const result = snapshot?.result ?? output?.result
  const success = result?.status === 'Accepted' || result?.status === 'Examples passed'
  const changed = !preview && !!output && code !== output.code
  const running = !!output && !output.result
  const description = useMemo(
    () =>
      source.problem
        ?.replace(/^# [^\n]+\n\s*(?:Difficulty: )?(?:Easy|Medium|Hard)\b/i, '')
        .trimStart(),
    [source.problem]
  )
  const docs = useMemo(
    () => [description, source.preface, source.solution],
    [description, source.preface, source.solution]
  )
  const update = useCallback(
    (s: string): void => {
      revision.current = crypto.randomUUID()
      setDraft(s)
      pendingDraft.current = s
      window.clearTimeout(saveTimer.current)
      saveTimer.current = window.setTimeout(flushDraft, 300)
    },
    [flushDraft]
  )
  useImperativeHandle(port, () => ({
    read: () => ({
      key: p.key,
      code: preview ? code : (pendingDraft.current ?? code),
      revision: revision.current,
      preview: preview?.id,
      comparisonDraft: preview ? (pendingDraft.current ?? draft) : undefined,
      selection,
      result: result
        ? {
            status: result.status,
            passed: result.passed,
            total: result.total,
            stale: changed,
            line: result.line,
            failure: result.failure,
            trace: result.trace,
            stdout: result.stdout,
            first: result.cases[0]
          }
        : undefined
    }),
    save: flushDraft,
    replace: (before, after, expected) => {
      if (
        preview ||
        busy ||
        expected !== revision.current ||
        code !== before ||
        (pendingDraft.current ?? code) !== before
      )
        return false
      if (!flushDraft()) return false
      try {
        localStorage.setItem(draftKey, after)
        if (localStorage.getItem(draftKey) !== after) return false
        // Publish the new text and revision together before acknowledging this IPC write.
        // The next animation frame can run before React commits a scheduled update.
        revision.current = crypto.randomUUID()
        flushSync(() => setDraft(after))
        return true
      } catch {
        setUnsaved(true)
        return false
      }
    },
    output: () => openTab(4)
  }))
  const run = (mode: Mode): void => {
    if (busy || preview) return
    flushDraft()
    openTab(4)
    out.current?.scrollTo(0, 0)
    void evaluate(p, draft, mode)
  }
  const selectAttempt = useCallback(
    (a: Attempt): void => {
      select(a.id)
      openTab(4)
      out.current?.scrollTo(0, 0)
    },
    [openTab]
  )
  const removeAttempt = useCallback(
    (a: Attempt): void => {
      void act({ problem: p.key, type: 'remove', completion: a.id })
    },
    [act, p.key]
  )
  const toggle = 'Code completions ' + (enabled ? 'on' : 'off')
  return (
    <div className="problem-page">
      <div className="ws">
        <section
          className="card rp"
          style={{ width: problemWidth + '%' }}
          aria-label="Problem panel"
        >
          <div className="rp-bar" role="group" aria-label="Problem tabs">
            {tabs.map(({ id, label, icon }, i) => (
              <button
                key={id}
                type="button"
                className={tab === i ? 'seg on' : 'seg'}
                data-tab={id}
                aria-pressed={tab === i}
                onClick={() => openTab(i)}
              >
                <Icon d={icon} size={14} />
                {label}
                {id === 'output' && result && (
                  <span className={success ? 'result-dot passed' : 'result-dot'} />
                )}
              </button>
            ))}
            <span className="slider-thumb" aria-hidden="true" />
          </div>
          <div className="rp-body">
            {docs.map((text, i) => (
              <div key={i} className={viewClass(i, tab) + ' scr doc'} inert={tab !== i}>
                {i === 0 && (
                  <ProblemHeader
                    p={p}
                    act={act}
                    archive={archive}
                    addToList={addToList}
                    busy={busy}
                  />
                )}
                {(visitedTabs & (1 << i)) !== 0 &&
                  (text ? (
                    <Document source={text} />
                  ) : (
                    <span className="muted">No {tabs[i].label.toLowerCase()} available.</span>
                  ))}
              </div>
            ))}
            <div className={viewClass(3, tab) + ' scr'} inert={tab !== 3}>
              {(visitedTabs & (1 << 3)) !== 0 && (
                <Submissions
                  problem={p}
                  attempts={attempts}
                  selected={preview}
                  select={selectAttempt}
                  remove={removeAttempt}
                />
              )}
            </div>
            <div ref={out} className={viewClass(4, tab) + ' scr'} inert={tab !== 4}>
              {(visitedTabs & (1 << 4)) !== 0 && (
                <Output
                  mode={preview ? 'submit' : output?.mode}
                  result={result}
                  attempt={outputAttempt}
                  problem={p}
                  preview={!!preview}
                  changed={changed}
                />
              )}
            </div>
          </div>
        </section>
        <Divider value={problemWidth} set={setProblemWidth} />
        <section
          className="card ed"
          aria-label="Code"
          onKeyDownCapture={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
              e.preventDefault()
              e.stopPropagation()
              run(e.shiftKey ? 'submit' : 'run')
            }
          }}
        >
          <div className="ed-bar" role="group" aria-label="Editor controls">
            {preview ? (
              <>
                <button
                  className="btn"
                  onClick={() => {
                    update(code)
                    select('')
                  }}
                >
                  Use this code
                </button>
                <button className="btn primary" onClick={() => select('')}>
                  Back to draft
                </button>
              </>
            ) : running ? (
              <button className="btn" onClick={() => window.hub!.coding.stop()}>
                Stop
              </button>
            ) : (
              <>
                <button className="btn" disabled={busy} onClick={() => run('run')}>
                  <Play size={11} fill="currentColor" />
                  Run
                </button>
                <button className="btn primary" disabled={busy} onClick={() => run('submit')}>
                  Submit
                </button>
              </>
            )}
            <Tooltip label={toggle} align="start">
              <button
                className={'sw' + (enabled ? ' on' : '')}
                role="switch"
                aria-label={toggle}
                aria-checked={enabled}
                onClick={() => setEnabled(!enabled)}
              >
                <i />
              </button>
            </Tooltip>
            <Tooltip label="Reset to starter" align="start">
              <button
                aria-label="Reset to starter"
                className="btn ghost icon"
                disabled={!!preview || draft === source.starter}
                onClick={() => update(source.starter)}
              >
                <RotateCcw size={13} />
              </button>
            </Tooltip>
          </div>
          {unsaved && (
            <div role="alert" className="failure">
              Could not save draft. Copy your code before leaving.
            </div>
          )}
          <Editor
            key={preview?.id ?? 'draft'}
            code={code}
            provided={source.provided}
            readOnly={!!preview}
            enabled={enabled}
            change={update}
            selection={setSelection}
            errorLine={changed ? undefined : result?.line}
          />
        </section>
      </div>
    </div>
  )
}
