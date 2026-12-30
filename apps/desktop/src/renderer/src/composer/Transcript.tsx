import { memo, useCallback, useLayoutEffect, useRef, useState } from 'react'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { useNavigate } from 'react-router-dom'
import type { Chat, Turn } from '../../../shared/composer'
import { problemPath, type Problem } from '../apps/coding/model'

function Copy({ children }: { children?: React.ReactNode }): React.JSX.Element {
  const ref = useRef<HTMLPreElement>(null)
  const [label, setLabel] = useState('Copy')
  return (
    <div className="chat-code">
      <button
        className="btn ghost"
        onClick={() =>
          void navigator.clipboard.writeText(ref.current?.innerText ?? '').then(
            () => setLabel('Copied'),
            () => setLabel('Copy failed')
          )
        }
      >
        {label}
      </button>
      <pre ref={ref} tabIndex={0}>
        {children}
      </pre>
    </div>
  )
}

const Answer = memo(function Answer({
  text,
  problems,
  problem
}: {
  text: string
  problems: Problem[]
  problem?: string
}): React.JSX.Element {
  const navigate = useNavigate()
  return (
    <div className="chat-answer">
      <Markdown
        skipHtml
        remarkPlugins={[remarkGfm]}
        components={{
          img: ({ alt }) => <span>{alt}</span>,
          pre: ({ children }) => <Copy>{children}</Copy>,
          a: ({ href, children }) => {
            const target = problems.find((p) => href === '#problem/' + p.key)
            const line = href?.match(/^#L(\d{1,6})$/)
            if (target)
              return (
                <button className="chat-link" onClick={() => navigate(problemPath(target.key))}>
                  {children}
                </button>
              )
            if (line && problem && problems.some((p) => p.key === problem))
              return (
                <button
                  className="chat-link"
                  onClick={() =>
                    navigate(problemPath(problem), { state: { line: Number(line[1]) } })
                  }
                >
                  {children}
                </button>
              )
            return <span>{children}</span>
          }
        }}
      >
        {text}
      </Markdown>
    </div>
  )
})

const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' })

// Pace only the active reply. IPC still delivers the complete answer for
// persistence, cancellation and switching chats.
function LiveAnswer({
  turn,
  problems,
  follow
}: {
  turn: Turn
  problems: Problem[]
  follow: () => void
}): React.JSX.Element | null {
  const { answer, status, replyKind } = turn
  const [shown, setShown] = useState(answer.length)
  const previous = useRef(0)
  const pending =
    shown < answer.length &&
    !!replyKind &&
    (status === 'working' || status === 'done') &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches

  useLayoutEffect(() => {
    if (!pending) {
      previous.current = 0
      return
    }
    // Bound Markdown parsing work on high-refresh displays and long replies.
    const interval = answer.length > 8000 ? 32 : 15
    let frame: number
    function advance(now: number): void {
      const elapsed = previous.current ? now - previous.current : interval
      if (elapsed < interval) {
        frame = requestAnimationFrame(advance)
        return
      }
      previous.current = now
      // Drain bursts faster as the buffer grows. Finish the last few
      // characters quickly and catch up immediately after a suspended frame.
      const remaining = answer.length - shown
      const count = Math.ceil(Math.max(0.14, remaining / (status === 'done' ? 32 : 55)) * elapsed)
      const end = Math.min(answer.length, shown + count)
      const segment =
        end < answer.length ? graphemes.segment(answer).containing(end - 1) : undefined
      setShown(segment ? segment.index + segment.segment.length : end)
    }
    frame = requestAnimationFrame(advance)
    return () => cancelAnimationFrame(frame)
  }, [pending, answer, shown, status])
  const visible = pending ? answer.slice(0, shown) : answer
  useLayoutEffect(() => follow(), [visible, follow])
  return visible ? <Answer text={visible} problems={problems} problem={turn.page.key} /> : null
}

export function Transcript({
  chat,
  problems,
  retry,
  hasFiles,
  children
}: {
  chat: Chat
  problems: Problem[]
  retry: (turn: Turn) => void
  hasFiles: boolean
  children?: React.ReactNode
}): React.JSX.Element {
  const scroll = useRef<HTMLDivElement>(null)
  const following = useRef(true)
  const last = chat.turns.at(-1)
  const follow = useCallback(() => {
    const el = scroll.current
    if (el && following.current) el.scrollTop = el.scrollHeight
  }, [])
  useLayoutEffect(follow, [last, follow])
  return (
    <div
      className="chat-log"
      ref={scroll}
      onScroll={(e) => {
        const el = e.currentTarget
        following.current = el.scrollHeight - el.clientHeight - el.scrollTop < 40
      }}
    >
      {chat.turns.map((turn) => (
        <article key={turn.id}>
          <div className="chat-prompt">{turn.prompt}</div>
          <div className="chat-meta">
            {turn.replyKind !== 'direct' && (turn.page.label ?? turn.page.page) + ' · '}
            {new Date(turn.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
          </div>
          {!!turn.activity.length && (
            <details className="chat-activity">
              <summary>
                {turn.activity.at(-1)?.name} · {turn.activity.at(-1)?.status}
              </summary>
              {!!turn.included.length && <div>Context · {turn.included.join(', ')}</div>}
              {turn.activity.map((item, i) => (
                <div key={i}>
                  <strong>{item.name}</strong> · {item.status}
                  <br />
                  {item.details}
                </div>
              ))}
            </details>
          )}
          {turn === last ? (
            <LiveAnswer turn={turn} problems={problems} follow={follow} />
          ) : (
            turn.answer && <Answer text={turn.answer} problems={problems} problem={turn.page.key} />
          )}
          {turn.receipts.map((receipt, i) => (
            <details className="chat-receipt" key={i}>
              <summary>{receipt.split('\n')[0]}</summary>
              {receipt.includes('\n') && receipt.slice(receipt.indexOf('\n') + 1)}
            </details>
          ))}
          <div role="status" className="chat-status">
            {turn.status === 'working'
              ? turn.replyKind === 'direct' && turn.answer
                ? null
                : 'Working…'
              : turn.status === 'waiting'
                ? 'Waiting for you'
                : turn.status === 'stopped'
                  ? 'Stopped'
                  : null}
            {turn.error && <span>{turn.error}</span>}
            {turn === last &&
              ['failed', 'stopped'].includes(turn.status) &&
              !turn.receipts.length &&
              (turn.resend === 'files' ? (
                <span>
                  {hasFiles
                    ? 'Review the attached files before resending.'
                    : 'Files cleared. Attach them again to resend.'}
                </span>
              ) : (
                !turn.resend && (
                  <button className="btn" onClick={() => retry(turn)}>
                    Retry
                  </button>
                )
              ))}
          </div>
        </article>
      ))}
      {children}
    </div>
  )
}
