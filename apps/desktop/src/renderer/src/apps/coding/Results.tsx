import { memo, useEffect, useState } from 'react'
import { CheckCircle2, X, XCircle } from './Icons'
import type { Attempt, Mode, Result } from '../../../../shared/coding'
import { StageIcon } from '../../ui/StageIcon'
import { Tooltip } from '../../ui/Tooltip'
import { COOLDOWN_MS, nextSolveTime, relativeDays, STAGES, type Problem } from './model'

const shortDateTime = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short'
})

export const Submissions = memo(function Submissions({
  attempts,
  problem,
  selected,
  select,
  remove
}: {
  attempts: Attempt[]
  problem: Problem
  selected?: Attempt
  select: (a: Attempt) => void
  remove: (a: Attempt) => void
}): React.JSX.Element {
  const [confirm, setConfirm] = useState('')
  const earlier = problem.completions.filter((c) => c.source !== 'app').reverse()
  return (
    <div className="rp-pad">
      <div className="problem-badges">
        <span className="pill">
          <span>Completed</span>
          {problem.times}×
        </span>
        <span className="pill">
          <span>Last</span>
          {relativeDays(problem.lastAgo)}
        </span>
      </div>
      {!attempts.length && !earlier.length && (
        <div className="rp-empty">
          No submissions yet. Submit your code to save a snapshot and its test result.
        </div>
      )}
      {attempts
        .slice()
        .reverse()
        .map((a) => {
          const { result } = a.submission
          const accepted = result.status === 'Accepted'
          return (
            <div key={a.id} className="sub-wrap">
              {confirm === a.id ? (
                <div className="case">
                  <span>
                    Remove this submission? {a.counted && 'This also removes its completion.'}
                  </span>
                  <div className="ed-bar-r">
                    <button className="btn" onClick={() => setConfirm('')}>
                      Cancel
                    </button>
                    <button
                      className="btn"
                      onClick={() => {
                        setConfirm('')
                        remove(a)
                      }}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <button
                    className={'sub' + (selected?.id === a.id ? ' on' : '')}
                    onClick={() => select(a)}
                  >
                    <StageIcon stage={a.stage} />
                    <div>
                      <strong style={{ color: accepted ? 'var(--success)' : 'var(--danger-ink)' }}>
                        {result.status}
                        {accepted && !a.counted && ' · Not counted'}
                      </strong>
                      <div className="card-note">{shortDateTime.format(new Date(a.ts))}</div>
                      <div className="card-note">
                        {result.passed} / {result.total} passed · {result.ms} ms
                        {result.mem != null && ' · ' + result.mem + ' MB'}
                      </div>
                    </div>
                    <span className="chip">
                      {STAGES[a.stage].name}
                      {a.counted ? ' after' : ''}
                    </span>
                  </button>
                  <div className="sub-x">
                    <Tooltip label="Remove submission" align="end">
                      <button
                        className="btn ghost icon history-remove"
                        aria-label="Remove submission"
                        onClick={() => setConfirm(a.id)}
                      >
                        <X size={14} />
                      </button>
                    </Tooltip>
                  </div>
                </>
              )}
            </div>
          )
        })}
      {earlier.length > 0 && (
        <>
          <div className="card-note">Earlier completions · No code snapshots</div>
          {earlier.map((c) => (
            <div key={c.id} className="earlier">
              <StageIcon stage={c.stage} />
              {shortDateTime.format(new Date(c.ts))}
              <span className="chip">{STAGES[c.stage].name}</span>
            </div>
          ))}
        </>
      )}
    </div>
  )
})

function Eligibility({ last }: { last?: string }): React.JSX.Element {
  const eligible = last ? Date.parse(last) + COOLDOWN_MS : 0
  const [ready, setReady] = useState(() => Date.now() >= eligible)
  useEffect(() => {
    if (ready) return
    const timer = window.setTimeout(() => setReady(true), eligible - Date.now())
    return () => window.clearTimeout(timer)
  }, [eligible, ready])
  return (
    <div>
      {ready
        ? 'Another solve can count now.'
        : `Next solve counts at ${nextSolveTime(new Date(eligible).toISOString())}.`}
    </div>
  )
}

export const Output = memo(function Output({
  result,
  mode,
  attempt,
  problem,
  preview,
  changed
}: {
  result?: Result
  mode?: Mode
  attempt?: Attempt
  problem: Problem
  preview: boolean
  changed: boolean
}): React.JSX.Element {
  if (!mode)
    return <div className="rp-empty">Run or submit your code and the result shows up here.</div>
  if (!result)
    return (
      <div className="rp-empty" role="status">
        <span className="spinner" />
        {mode === 'run' ? 'Running the examples…' : 'Running all tests…'}
      </div>
    )
  const success = result.status === 'Accepted' || result.status === 'Examples passed'
  const stage = attempt && STAGES[attempt.stage]
  const last = problem.completions.at(-1)?.ts
  return (
    <div className="rp-pad output" role="status">
      {preview && (
        <div className="card-note">Saved result · {new Date(attempt!.ts).toLocaleString()}</div>
      )}
      {changed && <div className="card-note">Your draft has changed since this test.</div>}
      <div
        className="result-title"
        style={{ color: success ? 'var(--success)' : 'var(--danger-ink)' }}
      >
        {success ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
        {result.status}
      </div>
      <div className="muted">
        {result.total > 0 &&
          (success
            ? result.passed + ' / ' + result.total + ' tests passed'
            : mode === 'submit'
              ? result.passed +
                ' / ' +
                result.total +
                ' tests passed · First failure at test ' +
                result.failedAt
              : 'Failed test ' + result.failedAt + ' of ' + result.total)}
        {result.line && (result.total ? ' · Line ' : 'Line ') + result.line}
      </div>
      {success && (
        <div className="metrics">
          <div className="out-tile" title="Time spent in the test calls">
            <span>Runtime</span>
            {result.ms} ms
          </div>
          <div className="out-tile" title="Peak Python process memory including the test harness">
            <span>Memory</span>
            {result.mem == null ? '—' : result.mem + ' MB'}
          </div>
          <div className="out-tile">
            <span>Tests</span>
            {result.total}
          </div>
        </div>
      )}
      {attempt && stage && result.status === 'Accepted' && (
        <div className="logged">
          {attempt.counted ? (
            <>
              Completion logged · {stage.name}
              {attempt.dailyLimit && <div>Daily promotion limit reached on this solve.</div>}
            </>
          ) : attempt.retryAt ? (
            'Not counted. This submission was inside the 60-minute cooldown.'
          ) : (
            'Not counted. All tests must pass.'
          )}
          <Eligibility key={last} last={last} />
        </div>
      )}
      {result.trackingError && (
        <div className="failure" role="alert">
          {result.trackingError}
        </div>
      )}
      {result.trace && <pre className="trace">{result.trace}</pre>}
      {result.failure &&
        (() => {
          const splitAt = result.failure.indexOf('OUTPUT:')
          return (
            <div className="case">
              <pre>
                {splitAt < 0 ? result.failure : result.failure.slice(0, splitAt)}
                <span className="failure">{splitAt < 0 ? '' : result.failure.slice(splitAt)}</span>
              </pre>
            </div>
          )
        })()}
      {result.stdout && (
        <div className="case">
          Console output<pre>{result.stdout}</pre>
        </div>
      )}
      {result.cases.map((c, i) => (
        <div className="case" key={i}>
          <span>Example {i + 1}</span>
          <div className="kv">
            Input<code>{c.input}</code>Expected
            <code>
              {c.expected}
              {c.note ? ' (' + c.note + ')' : ''}
            </code>
            Output<code>{c.output}</code>
          </div>
        </div>
      ))}
    </div>
  )
})
