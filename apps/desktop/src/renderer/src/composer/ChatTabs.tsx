import { useEffect, useRef } from 'react'
import { Shield, X } from 'lucide-react'
import type { Chat } from '../../../shared/composer'
import type { Tabs } from './tabs'

export function ChatTabs({
  tabs,
  chats,
  select,
  close
}: {
  tabs: Tabs
  chats: Chat[]
  select: (id: string) => void
  close: (id: string) => void
}): React.JSX.Element {
  const selected = useRef<HTMLButtonElement>(null)
  const activeChat = chats.find((chat) => chat.id === tabs.active)
  useEffect(() => {
    if (document.activeElement?.matches('[role=tab]'))
      selected.current?.focus({ preventScroll: true })
    selected.current?.parentElement?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [tabs.active, activeChat?.title])
  return (
    <div
      className="chat-tabs"
      role="tablist"
      aria-label="Open chats"
      onWheel={(e) => {
        if (!e.deltaX) e.currentTarget.scrollLeft += e.deltaY
      }}
      onKeyDown={(e) => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return
        e.preventDefault()
        const i = tabs.ids.indexOf(tabs.active)
        const n = tabs.ids.length
        select(
          tabs.ids[
            e.key === 'Home'
              ? 0
              : e.key === 'End'
                ? n - 1
                : (i + n + (e.key === 'ArrowRight' ? 1 : -1)) % n
          ]
        )
      }}
    >
      {tabs.ids.map((id) => {
        const chat = chats.find((c) => c.id === id)
        if (!chat) return null
        const active = id === tabs.active
        const state = chat.turns.at(-1)?.status
        const busy = state === 'working' || state === 'waiting'
        return (
          <div className="chat-tab" key={id}>
            <button
              role="tab"
              ref={active ? selected : undefined}
              aria-selected={active}
              tabIndex={active ? 0 : -1}
              title={chat.title}
              onClick={() => select(id)}
            >
              {chat.session && <Shield size={12} aria-label="Session only" />}
              <span className="ellipsis">{chat.title}</span>
              {busy && (
                <i
                  data-state={state}
                  aria-label={state === 'waiting' ? 'Waiting for you' : 'Working'}
                />
              )}
            </button>
            {!busy && (
              <button
                className="tab-close"
                aria-label={'Close ' + chat.title}
                title="Close tab"
                onClick={() => close(id)}
              >
                <X size={12} />
              </button>
            )}
          </div>
        )
      })}
    </div>
  )
}
