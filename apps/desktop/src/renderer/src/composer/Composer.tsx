import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Attachment } from '../../../shared/files'
import {
  ChevronsDown,
  ChevronsUp,
  Paperclip,
  ArrowUp,
  Clock3,
  Plus,
  Settings2,
  Shield,
  Square,
  X
} from 'lucide-react'
import type {
  Preferences,
  Chat,
  ChatEvent,
  Command,
  Page,
  Reply,
  Turn
} from '../../../shared/composer'
import type { Problem } from '../apps/coding/model'
import type { Section } from '../hub/layout'
import { Tooltip } from '../ui/Tooltip'
import { ChatRules, ModelPicker } from './ModelPicker'
import { useAgents } from './useAgents'
import { useConnections } from './useConnections'
import { SpecCard, type SpecEdit } from './SpecCard'
import { PatchCard } from './PatchCard'
import { ReviewCard } from './ReviewCard'
import { ChatTabs } from './ChatTabs'
import { removeTabs, restoreTabs, saveTabs, type Tabs } from './tabs'
import { History } from './History'
import { Transcript } from './Transcript'
import './composer.css'

interface Props {
  page: Page
  problems: Problem[]
  session: boolean
  settings: (section: Section) => void
}
export default function Composer({ page, problems, session, settings }: Props): React.JSX.Element {
  const bridge = window.hub!.composer
  const [initialSession] = useState(session)
  const [chats, setChats] = useState<Chat[]>([])
  const [tabs, setTabs] = useState<Tabs>({ ids: [], active: '' })
  const { active } = tabs
  const [history, setHistory] = useState(false)
  const select = useCallback((id: string) => {
    setTabs((old) => ({ ids: old.ids.includes(id) ? old.ids : [...old.ids, id], active: id }))
    setHistory(false)
  }, [])
  const [error, setError] = useState('')
  const [edits, setEdits] = useState<Record<string, SpecEdit | undefined>>({})
  const [files, setFiles] = useState<Record<string, Attachment[]>>({})
  const [preparing, setPreparing] = useState('')
  const attached = files[active] ?? []
  const [loaded, setLoaded] = useState(false)
  const input = useRef<HTMLTextAreaElement>(null)
  // An in-flight stream update can contain the draft from just before the latest keystroke.
  const pendingDrafts = useRef(new Map<string, string>())
  const chat = chats.find((c) => c.id === active)
  const connections = useConnections()
  const agents = useAgents()
  const orchestrator = agents?.profiles[0].choice
  const last = chat?.turns.at(-1)
  const busy = last?.status === 'working' || last?.status === 'waiting'

  const call = useCallback(
    async (command: Command): Promise<Reply> => {
      const result = await bridge.call(command).catch(() => ({
        ok: false as const,
        error: 'Could not reach Composer. Your draft is still here.'
      }))
      if (!result.ok) setError(result.error)
      return result
    },
    [bridge]
  )
  const start = useCallback(
    async (temporary: boolean): Promise<void> => {
      const result = await call({ type: 'new', session: temporary })
      if (result.ok && result.id) {
        select(result.id)
      }
    },
    [call, select]
  )
  useEffect(() => {
    let live = true
    const off = bridge.onEvent((event: ChatEvent) => {
      switch (event.type) {
        case 'update': {
          const { id, intake } = event.chat
          setEdits((old) => {
            const edit = old[id]
            if (!edit || (edit.id === intake?.id && edit.revision === intake.revisions.length))
              return old
            const next = { ...old }
            delete next[id]
            return next
          })
          const draft = pendingDrafts.current.get(event.chat.id) ?? event.chat.draft
          setChats((old) => [
            { ...event.chat, draft },
            ...old.filter((c) => c.id !== event.chat.id)
          ])
          break
        }
        case 'files-cleared':
          setFiles((old) => ({ ...old, [event.id]: [] }))
          break
        case 'removed':
          setTabs((old) => removeTabs(old, event.ids))
          for (const id of event.ids) pendingDrafts.current.delete(id)
          setEdits((old) =>
            Object.fromEntries(Object.entries(old).filter(([id]) => !event.ids.includes(id)))
          )
          setFiles((old) =>
            Object.fromEntries(Object.entries(old).filter(([id]) => !event.ids.includes(id)))
          )
          setChats((old) => old.filter((c) => !event.ids.includes(c.id)))
          break
        case 'error':
          setError(event.error)
      }
    })
    void bridge
      .chats()
      .then((saved) => {
        if (!live) return
        setChats(saved)
        setLoaded(true)
        const restored = restoreTabs(saved, initialSession)
        if (restored.active) setTabs(restored)
        else void start(initialSession)
      })
      .catch(() => setError('Could not open chat history.'))
    return () => {
      live = false
      off()
    }
  }, [bridge, initialSession, start])
  const savedLayout = useRef<Tabs | null>(null)
  useEffect(() => {
    if (!loaded || savedLayout.current === tabs || (active && !chat)) return
    savedLayout.current = tabs
    saveTabs(tabs, chats)
  }, [loaded, tabs, chats, active, chat])
  useEffect(() => {
    if (!history && active && !document.activeElement?.matches('[role=tab]')) input.current?.focus()
  }, [history, active, chat?.id])

  const [canCollapse, setCanCollapse] = useState(false)
  const [collapsedChats, setCollapsedChats] = useState<Set<string>>(() => new Set())
  const collapsed = collapsedChats.has(active)
  useLayoutEffect(() => {
    const field = input.current
    if (!field) return
    function measure(): void {
      if (!field || !field.clientWidth) return
      // scrollHeight includes soft wraps even when only two rows are visible.
      const lines = Math.round(field.scrollHeight / parseFloat(getComputedStyle(field).lineHeight))
      setCanCollapse(lines >= 6)
      if (lines < 6 && collapsed) {
        setCollapsedChats((old) => {
          const next = new Set(old)
          next.delete(active)
          return next
        })
      }
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(field)
    return () => observer.disconnect()
  }, [active, chat?.draft, collapsed, history])

  async function attach(dropped?: File[]): Promise<void> {
    if (!chat || busy || preparing) return
    setError('')
    setPreparing(chat.id)
    try {
      const result = await bridge.attach(chat.id, dropped)
      setFiles((old) => ({ ...old, [chat.id]: result.files }))
      setError(result.errors.join(' '))
    } catch {
      setError('Unable to open the selected files.')
    } finally {
      setPreparing('')
    }
  }
  function send(retry?: Turn): void {
    const text = retry?.prompt ?? chat?.draft.trim()
    if (!chat || !text || busy || preparing === active) return
    setError('')
    if (!retry) pendingDrafts.current.delete(chat.id)
    void call({
      type: 'send',
      id: chat.id,
      text,
      page,
      omit: [],
      files: retry ? [] : attached.map((f) => f.id),
      spec:
        !retry &&
        chat.intake &&
        /^(?:refine|revise|adjust|(?:add|remove|include|replace|update|change) (?:\w+ ){0,4}(?:examples?|inputs?|outputs?|assumptions?|constraints?|rules?|edge cases?|tests?|signature|specification)|change the (?:spec|example|order|rule|input|output|constraint)|instead|make (?:it|the problem)|update (?:it|the spec)|for (?:the |this )?spec)\b/i.test(
          text
        )
          ? { id: chat.intake.id, action: 'refine', revision: chat.intake.revisions.length }
          : undefined,
      retry: retry?.id
    })
  }
  function configure(patch: Partial<Preferences>): void {
    if (chat)
      void call({ type: 'preferences', id: chat.id, value: { ...chat.preferences, ...patch } })
  }
  function change(text: string): void {
    if (!chat) return
    setChats((old) => old.map((c) => (c.id === chat.id ? { ...c, draft: text } : c)))
    pendingDrafts.current.set(chat.id, text)
    void call({ type: 'draft', id: chat.id, text }).then((result) => {
      if (result.ok && pendingDrafts.current.get(chat.id) === text)
        pendingDrafts.current.delete(chat.id)
    })
  }
  return (
    <div
      className="composer"
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('Files')) e.preventDefault()
      }}
      onDrop={(e) => {
        e.preventDefault()
        if (e.dataTransfer.files.length) void attach(Array.from(e.dataTransfer.files))
      }}
    >
      {error && (
        <div className="chat-warning" role="alert">
          {error}
          <button aria-label="Dismiss" className="btn ghost icon" onClick={() => setError('')}>
            <X size={14} />
          </button>
        </div>
      )}
      {history ? (
        <History
          chats={chats}
          select={select}
          call={call}
          back={() => {
            setHistory(false)
            if (!chat) void start(session)
          }}
        />
      ) : (
        <>
          <header className="chat-head">
            <ChatTabs
              tabs={tabs}
              chats={chats}
              select={select}
              close={(id) => {
                const remaining = removeTabs(tabs, [id])
                setTabs(remaining)
                if (!remaining.active) void start(session)
              }}
            />
            <Tooltip label="New chat" align="end">
              <button
                className="btn ghost icon"
                aria-label="New chat"
                onClick={() => start(session)}
              >
                <Plus size={16} />
              </button>
            </Tooltip>
            {!session && (
              <Tooltip label="New session-only chat" align="end">
                <button
                  className="btn ghost icon"
                  aria-label="New session-only chat"
                  onClick={() => start(true)}
                >
                  <Shield size={15} />
                </button>
              </Tooltip>
            )}
            <Tooltip label="History" align="end">
              <button
                className="btn ghost icon"
                aria-label="History"
                onClick={() => setHistory(true)}
              >
                <Clock3 size={16} />
              </button>
            </Tooltip>
            <Tooltip label="Agent settings" align="end">
              <button
                className="btn ghost icon"
                aria-label="Agent settings"
                onClick={() => settings('Agents')}
              >
                <Settings2 size={16} />
              </button>
            </Tooltip>
          </header>
          {!chat ? (
            <div className="chat-empty">{!error && 'Opening…'}</div>
          ) : (
            <>
              {!chat.turns.length ? (
                <div className="chat-empty">
                  {!connections.some((c) => c.enabled && c.models.length) && (
                    <button className="btn" onClick={() => settings('Providers')}>
                      Connect a provider
                    </button>
                  )}
                </div>
              ) : (
                <Transcript
                  key={chat.id}
                  chat={chat}
                  problems={problems}
                  retry={send}
                  hasFiles={!!attached.length}
                >
                  {chat.patch &&
                    !chat.review &&
                    chat.patch.location === page.location &&
                    chat.patch.key === page.key && (
                      <PatchCard
                        patch={chat.patch}
                        disabled={busy}
                        discard={() =>
                          chat.patch &&
                          call({ type: 'discardPatch', id: chat.id, patch: chat.patch.id })
                        }
                        accept={() =>
                          chat.patch &&
                          call({
                            type: 'send',
                            id: chat.id,
                            page,
                            omit: [],
                            files: [],
                            text: chat.patch.status === 'preview' ? 'Apply it' : 'Undo',
                            patch: chat.patch.id
                          })
                        }
                      />
                    )}
                  {chat.intake && (
                    <div hidden={!!chat.review}>
                      <SpecCard
                        key={chat.intake.id + chat.intake.revisions.length}
                        intake={chat.intake}
                        edit={edits[chat.id]}
                        setEdit={(value) => setEdits((old) => ({ ...old, [chat.id]: value }))}
                        chat={chat}
                        call={call}
                        page={page}
                        files={attached.map((f) => f.id)}
                        busy={busy || preparing === active}
                      />
                    </div>
                  )}
                  {chat.clarification && !chat.review && !chat.intake && (
                    <button
                      className="btn ghost"
                      disabled={busy}
                      onClick={() => call({ type: 'cancelSpec', id: chat.id })}
                    >
                      Cancel problem setup
                    </button>
                  )}
                  <ReviewCard chat={chat} call={call} />
                </Transcript>
              )}
              <div className="chat-compose">
                <div className="chat-extras">
                  {preparing === active && <div role="status">Preparing files…</div>}
                  {attached.map((f) => (
                    <div className="chat-file" key={f.id}>
                      <details>
                        <summary>
                          {f.name} · {Math.ceil(f.size / 1024)} KB
                          {f.pages ? ' · ' + f.pages + (f.pages === 1 ? ' page' : ' pages') : ''}
                        </summary>
                        {f.kind === 'image' ? (
                          <img src={f.preview} alt={f.name} />
                        ) : (
                          <pre>{f.preview}</pre>
                        )}
                      </details>
                      <button
                        className="btn ghost icon"
                        disabled={busy || !!preparing}
                        aria-label={'Remove ' + f.name}
                        onClick={() => {
                          void bridge.removeFile(active, f.id)
                          setFiles((old) => ({ ...old, [active]: attached.filter((a) => a !== f) }))
                        }}
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
                {canCollapse && (
                  <button
                    className="btn ghost draft-toggle"
                    aria-expanded={!collapsed}
                    aria-controls="composer-message"
                    onClick={() => {
                      setCollapsedChats((old) => {
                        const next = new Set(old)
                        if (collapsed) next.delete(active)
                        else next.add(active)
                        return next
                      })
                      input.current?.focus({ preventScroll: true })
                    }}
                  >
                    {collapsed ? <ChevronsUp size={14} /> : <ChevronsDown size={14} />}
                    {collapsed ? 'Expand' : 'Collapse'}
                  </button>
                )}
                <div className="chat-box">
                  <textarea
                    id="composer-message"
                    data-collapsed={collapsed}
                    ref={input}
                    rows={2}
                    aria-label="Message Composer"
                    placeholder="Message…"
                    maxLength={48000}
                    value={chat.draft}
                    onChange={(e) => change(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                        e.preventDefault()
                        send()
                      }
                    }}
                  />
                  <div className="chat-toolbar">
                    <Tooltip label="Attach files" align="start" side="above">
                      <button
                        className="btn ghost icon"
                        aria-label="Attach files"
                        disabled={busy || !!preparing}
                        onClick={() => attach()}
                      >
                        <Paperclip size={15} />
                      </button>
                    </Tooltip>
                    <ModelPicker
                      key={chat.id}
                      connections={connections}
                      value={chat.preferences.override ?? orchestrator}
                      defaultChoice={orchestrator}
                      local={chat.preferences.local}
                      preferences={chat.preferences}
                      change={(override) => configure({ override })}
                      resetLabel={chat.preferences.override ? 'Use agent default' : undefined}
                      providers={() => settings('Providers')}
                    >
                      <ChatRules preferences={chat.preferences} busy={busy} change={configure} />
                    </ModelPicker>
                    {busy ? (
                      <button
                        aria-label="Stop"
                        className="btn icon"
                        onClick={() => call({ type: 'stop', id: chat.id })}
                      >
                        <Square size={12} fill="currentColor" />
                      </button>
                    ) : (
                      <button
                        aria-label="Send"
                        className="btn primary icon"
                        disabled={!chat.draft.trim() || preparing === active}
                        onClick={() => send()}
                      >
                        <ArrowUp size={16} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}
        </>
      )}
    </div>
  )
}
