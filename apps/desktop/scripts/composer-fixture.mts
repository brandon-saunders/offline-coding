import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { TestContext } from 'node:test'
import { setTimeout as wait } from 'node:timers/promises'
import type { AppState } from '../src/shared/coding.ts'
import type { View, ViewCommand } from '../src/shared/workspace.ts'
import { defaults } from '../src/shared/agents.ts'
import { Connections } from '../src/main/composer/providers/connections.ts'
import { Conversations } from '../src/main/composer/chat.ts'
import { respond, type Services } from '../src/main/composer/coordinator.ts'
import type { Chat, Send, Turn } from '../src/shared/composer.ts'
import { readProgress, appendAction } from '../../../modules/leetcode/dashboard/server/progress.ts'
import { dayNumber } from '../../../modules/leetcode/dashboard/src/lib/model.ts'

export function sample(): AppState {
  const problems = ['Two Sum', 'Two Sum II', 'Binary Search', 'Orange', 'Sum of Squares'].map(
    (title, i) => {
      const slug = title.toLowerCase().replaceAll(' ', '-')
      const topic = i < 2 ? 'Arrays' : 'Math'
      const key = 'leetcode/000' + (i + 1) + '-' + slug
      const id = String(i + 1)
      return {
        id,
        key,
        title,
        collection: 'leetcode' as const,
        topic,
        topicSlug: topic.toLowerCase(),
        difficulty: i === 2 ? ('Medium' as const) : ('Easy' as const),
        folder: key.replace('leetcode/', 'leetcode/' + topic.toLowerCase() + '/'),
        runCommand: id,
        num: i + 1
      }
    }
  )
  return {
    problems,
    topics: ['Arrays', 'Math'].map((name) => ({
      name,
      slug: name.toLowerCase(),
      collection: 'leetcode'
    })),
    repoPath: '',
    progress: {}
  }
}
interface ComposerFixture {
  base: string
  events: string
  state: AppState
  services: Services
  asked: string[]
  model: { respond: (input: string) => string; target?: string }
  settings: ReturnType<typeof defaults>
  view: View
  sent: ViewCommand[]
  load: () => AppState
  history: Conversations
  id: string
  chat: Chat
  send: (text: string, extra?: Partial<Send>) => Promise<Turn>
  review: (accept?: boolean) => Promise<Turn>
  settle: () => Promise<Turn>
}
export async function fixture(t: TestContext): Promise<ComposerFixture> {
  const base = mkdtempSync(join(tmpdir(), 'composer-fixture-'))
  t.after(() => rmSync(base, { recursive: true, force: true }))
  const events = join(base, 'tracker', 'events.jsonl')
  const state = sample()
  const settings = defaults()
  for (const p of settings.profiles) p.choice = { provider: 'ollama', model: 'example' }
  const asked: string[] = []
  const model: ComposerFixture['model'] = {
    respond: (): string => {
      throw new Error('Unexpected inference')
    }
  }
  const connections = new Connections(
    base,
    {
      ollama: {
        discover: async () => ({
          state: 'ready',
          detail: '',
          models: [{ id: 'example', efforts: [], structured: true, vision: true }]
        }),
        stream: async (req, _signal, delta) => {
          asked.push(req.input)
          delta(
            req.instructions.startsWith('Identify a single')
              ? JSON.stringify({ target: model.target ?? null })
              : model.respond(req.input)
          )
        }
      }
    },
    () => {}
  )
  await connections.call({ type: 'enable', id: 'ollama' })
  const view: View = {
    page: 'Tracker',
    location: 'initial',
    busy: false,
    filters: { q: '', topic: '', diff: 'All', stage: null, sort: 'id' }
  }
  const load = (): AppState => ({ ...structuredClone(state), progress: readProgress(events) })
  const sent: ViewCommand[] = []
  const services: Services = {
    connections,
    agents: () => structuredClone(settings),
    workspace: {
      load: async () => load(),
      statement: async () => null,
      send: async (cmd) => {
        sent.push(cmd)
        if (cmd.type === 'filters') {
          if (view.page !== 'Tracker') view.location = crypto.randomUUID()
          view.page = 'Tracker'
          delete view.editor
          view.filters = cmd.value
        }
        if (cmd.type === 'open') {
          view.page = 'Problem'
          view.location = crypto.randomUUID()
          view.editor = { key: cmd.key, revision: crypto.randomUUID(), code: 'pass' }
        }
        if (cmd.type === 'result' && view.editor?.key === cmd.key) {
          const { status, passed, total } = cmd.result
          view.editor.result = { status, passed, total, stale: cmd.code !== view.editor.code }
        }
        if (cmd.type === 'refresh' && cmd.tracker) {
          view.page = 'Tracker'
          view.location = crypto.randomUUID()
          delete view.editor
        }
        return structuredClone(view)
      }
    },
    move: ({ problem, stage, day, expected }) => {
      appendAction(
        { type: 'stage', stage, problem },
        events,
        undefined,
        (current) =>
          day === dayNumber(new Date()) && JSON.stringify(current) === JSON.stringify(expected)
      )
      return load()
    }
  }
  const history = new Conversations(
    base,
    () => {},
    (ctx) => respond(ctx, services)
  )
  const created = history.call({ type: 'new', session: true })
  assert.ok(created.ok && created.id)
  const id = created.id
  const chat = history.chats.get(id)!
  t.after(() => history.close())
  const settle = async (): Promise<Turn> => {
    for (let i = 0; i < 2000 && history.active.has(id) && !chat.review; i++) await wait(5)
    assert.ok(!history.active.has(id) || chat.review, 'Request failed to settle')
    return chat.turns.at(-1)!
  }
  const send = async (text: string, extra: Partial<Send> = {}): Promise<Turn> => {
    const result = history.call({
      type: 'send',
      id,
      text,
      page: { page: view.page, location: view.location, key: view.editor?.key },
      ...extra
    })
    assert.ok(result.ok, result.ok ? '' : result.error)
    return settle()
  }
  const review = async (accept = true): Promise<Turn> => {
    assert.ok(chat.review, JSON.stringify(chat.turns.at(-1)))
    const action = { type: 'review', id, review: chat.review.id, accept }
    assert.equal(history.call(action).ok, true)
    assert.equal(history.call(action).ok, false)
    return settle()
  }
  return {
    base,
    events,
    state,
    services,
    asked,
    model,
    settings,
    view,
    sent,
    load,
    history,
    id,
    chat,
    send,
    review,
    settle
  }
}
