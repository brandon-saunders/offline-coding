import { useState } from 'react'
import { ArrowLeft, Pencil, Pin, PinOff, Trash2 } from 'lucide-react'
import type { Chat, Command } from '../../../shared/composer'

export function History({
  chats,
  select,
  call,
  back
}: {
  chats: Chat[]
  select: (id: string) => void
  call: (cmd: Command) => void
  back: () => void
}): React.JSX.Element {
  const [query, setQuery] = useState('')
  const [rename, setRename] = useState('')
  const [title, setTitle] = useState('')
  const [confirm, setConfirm] = useState('')
  const matches = chats.filter((chat) =>
    [chat.title, ...chat.turns.flatMap((t) => [t.page.label ?? '', t.prompt, t.answer])].some((s) =>
      s.toLowerCase().includes(query.toLowerCase())
    )
  )
  return (
    <section className="chat-history">
      <header>
        <button className="btn ghost icon" aria-label="Back to chat" onClick={back}>
          <ArrowLeft size={16} />
        </button>
        <strong>History</strong>
        {!!chats.length && (
          <button className="btn ghost" onClick={() => setConfirm('all')}>
            Clear all
          </button>
        )}
      </header>
      <input
        type="search"
        placeholder="Search chats"
        aria-label="Search chats"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {confirm && (
        <div role="alert" className="chat-confirm">
          Delete {confirm === 'all' ? 'all chats' : chats.find((c) => c.id === confirm)?.title}?
          Practice changes stay in place.
          <div>
            <button className="btn" onClick={() => setConfirm('')}>
              Cancel
            </button>
            <button
              className="btn"
              onClick={() => {
                call(confirm === 'all' ? { type: 'clear' } : { type: 'delete', id: confirm })
                setConfirm('')
              }}
            >
              Delete
            </button>
          </div>
        </div>
      )}
      <div className="chat-list">
        {!matches.length && <p>{query ? 'No matches' : 'No conversations yet'}</p>}
        {matches
          .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updated - a.updated)
          .map((c) =>
            rename === c.id ? (
              <form
                key={c.id}
                onSubmit={(e) => {
                  e.preventDefault()
                  if (title.trim()) {
                    call({ type: 'rename', id: c.id, title })
                    setRename('')
                  }
                }}
              >
                <input
                  aria-label="Chat title"
                  value={title}
                  maxLength={100}
                  onChange={(e) => setTitle(e.target.value)}
                />
                <button className="btn">Save</button>
                <button type="button" className="btn" onClick={() => setRename('')}>
                  Cancel
                </button>
              </form>
            ) : (
              <div key={c.id}>
                <button className="chat-title" onClick={() => select(c.id)}>
                  <strong>{c.title}</strong>
                  <span>
                    {c.session ? 'Session only · ' : ''}
                    {c.turns.at(-1)?.page.label ?? c.turns.at(-1)?.page.page ?? 'Draft'}
                  </span>
                </button>
                <button
                  aria-label={c.pinned ? 'Unpin' : 'Pin'}
                  className="btn ghost icon"
                  onClick={() => call({ type: 'pin', id: c.id })}
                >
                  {c.pinned ? <PinOff size={14} /> : <Pin size={14} />}
                </button>
                <button
                  aria-label="Rename"
                  className="btn ghost icon"
                  onClick={() => {
                    setRename(c.id)
                    setTitle(c.title)
                  }}
                >
                  <Pencil size={14} />
                </button>
                <button
                  aria-label="Delete chat"
                  className="btn ghost icon"
                  onClick={() => setConfirm(c.id)}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            )
          )}
      </div>
    </section>
  )
}
