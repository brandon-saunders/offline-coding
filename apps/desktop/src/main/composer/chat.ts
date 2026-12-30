import { randomUUID } from 'node:crypto'
import { readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import {
  chatSchema,
  preferencesSchema,
  samePolicy,
  chatId,
  commandSchema,
  type Chat,
  type Turn,
  type ChatEvent,
  type Review,
  type Reply,
  type Send
} from '../../shared/composer.ts'
import { matchesPublished } from '../../shared/problemSpec.ts'
import { message, Notice, privateDir, readValidated, writePrivate } from './storage.ts'

export class Declined extends Notice {}

export interface Conversation {
  sharingFiles?: () => void
  chat: Chat
  turn: Turn
  request: Send
  signal: AbortSignal
  notify: () => void
  review: (card: Omit<Review, 'id' | 'expires'>) => Promise<void>
  checkpoint: () => void
}
export type Respond = (context: Conversation) => Promise<void>

export class Conversations {
  readonly chats = new Map<string, Chat>()
  readonly active = new Map<string, AbortController>()
  private reviews = new Map<string, (accept: boolean) => void>()
  private timers = new Map<string, ReturnType<typeof setTimeout>>()
  private readonly dir: string
  private readonly emit: (event: ChatEvent) => void
  private readonly respond: Respond

  constructor(base: string, emit: (event: ChatEvent) => void, respond: Respond) {
    this.dir = privateDir(base, 'chats')
    this.emit = emit
    this.respond = respond
    for (const file of readdirSync(this.dir)) {
      if (!file.endsWith('.json') || !chatId.safeParse(file.slice(0, -5)).success) continue
      try {
        const chat = readValidated(join(this.dir, file), chatSchema)
        delete chat.review
        // Editor revisions are scoped to the live workspace. Never revive a stale edit.
        delete chat.patch
        if (chat.id + '.json' !== file || chat.session) continue
        for (const turn of chat.turns) {
          if (turn.status === 'working' || turn.status === 'waiting') {
            turn.status = 'stopped'
            turn.error = 'Interrupted. Check completed actions before continuing.'
          }
        }
        this.chats.set(chat.id, chat)
      } catch {
        emit({
          type: 'error',
          error: 'A saved conversation could not be opened. Its file has been kept.'
        })
      }
    }
  }

  private path(id: string): string {
    return join(this.dir, id + '.json')
  }
  private save(chat: Chat): void {
    clearTimeout(this.timers.get(chat.id))
    this.timers.delete(chat.id)
    if (chat.session || !this.chats.has(chat.id)) return
    try {
      writePrivate(this.path(chat.id), { ...chat, review: undefined, patch: undefined })
    } catch {
      this.emit({
        type: 'error',
        error: 'Could not save this chat. Copy your work before closing.'
      })
    }
  }
  update(chat: Chat, persist = true): void {
    if (!this.chats.has(chat.id)) return
    if (persist) this.save(chat)
    this.emit({ type: 'update', chat })
  }
  private remove(id: string): void {
    rmSync(this.path(id), { force: true })
    this.active.get(id)?.abort()
    clearTimeout(this.timers.get(id))
    this.timers.delete(id)
    this.chats.delete(id)
    this.emit({ type: 'removed', ids: [id] })
  }
  invalidate(): void {
    for (const decide of this.reviews.values()) decide(false)
    for (const chat of this.chats.values()) {
      if (chat.patch?.status !== 'preview') continue
      delete chat.patch
      this.update(chat, false)
    }
  }

  private confirm(
    chat: Chat,
    turn: Turn,
    signal: AbortSignal,
    card: Omit<Review, 'id' | 'expires'>
  ): Promise<void> {
    signal.throwIfAborted()
    const id = randomUUID(),
      expires = Date.now() + 300000
    return new Promise<void>((resolve, reject) => {
      const finish = (accept: boolean): void => {
        if (!this.reviews.delete(id)) return
        clearTimeout(timer)
        signal.removeEventListener('abort', cancel)
        delete chat.review
        turn.status = 'working'
        this.update(chat, false)
        if (accept && Date.now() < expires && !signal.aborted) resolve()
        else reject(new Declined('Canceled or expired. This step was not approved.'))
      }
      const cancel = (): void => finish(false)
      const timer = setTimeout(cancel, 300000)
      this.reviews.set(id, finish)
      signal.addEventListener('abort', cancel, { once: true })
      turn.status = 'waiting'
      chat.review = { ...card, id, expires }
      this.update(chat, false)
    })
  }
  flushDrafts(): void {
    for (const id of this.timers.keys()) {
      const chat = this.chats.get(id)
      if (!chat) continue
      writePrivate(this.path(id), { ...chat, review: undefined, patch: undefined })
      clearTimeout(this.timers.get(id))
      this.timers.delete(id)
    }
  }
  close(): void {
    for (const controller of this.active.values()) controller.abort()
    for (const chat of this.chats.values()) this.save(chat)
  }
  call(input: unknown): Reply {
    const parsed = commandSchema.safeParse(input)
    if (!parsed.success)
      return { ok: false, error: 'Invalid Composer request. Check the input and try again.' }
    const command = parsed.data
    try {
      if (command.type === 'new') {
        const chat: Chat = {
          id: randomUUID(),
          title: 'New chat',
          updated: Date.now(),
          draft: '',
          session: command.session,
          pinned: false,
          preferences: preferencesSchema.parse({}),
          turns: []
        }
        this.chats.set(chat.id, chat)
        this.update(chat, false)
        return { ok: true, id: chat.id }
      }
      if (command.type === 'clear') {
        for (const id of this.chats.keys()) this.remove(id)
        return { ok: true }
      }
      const chat = this.chats.get(command.id)
      if (!chat) throw new Notice('This chat is no longer available.')
      switch (command.type) {
        case 'cancelSpec':
          if (this.active.has(chat.id) || chat.intake?.id !== command.spec)
            throw new Notice('This specification is no longer active.')
          delete chat.intake
          this.emit({ type: 'files-cleared', id: chat.id })
          delete chat.clarification
          break
        case 'saveSpec': {
          const spec = chat.intake
          if (
            !spec ||
            this.active.has(chat.id) ||
            command.spec !== spec.id ||
            command.revision !== spec.revisions.length ||
            spec.revisions.length >= 30 ||
            spec.revisions[0].source !== command.value.source
          )
            throw new Notice(
              'The specification changed or reached 30 revisions. Reopen it before trying again.'
            )
          if (spec.published && !matchesPublished(command.value, spec.published))
            throw new Notice(
              'This entry must match the public LeetCode identity. Start a new problem to change it.'
            )
          if (chat.clarification?.usedFiles) this.emit({ type: 'files-cleared', id: chat.id })
          delete chat.clarification
          chat.intake = {
            id: spec.id,
            published: spec.published,
            revisions: [...spec.revisions, command.value]
          }
          break
        }
        case 'discardPatch':
          if (chat.patch?.id !== command.patch || this.active.has(chat.id))
            throw new Notice('This edit is no longer active.')
          delete chat.patch
          break
        case 'review': {
          const decide = this.reviews.get(command.review)
          if (!decide || chat.review?.id !== command.review)
            throw new Notice('This approval is no longer active.')
          decide(command.accept)
          return { ok: true }
        }
        case 'preferences':
          if (!samePolicy(chat.preferences, command.value)) {
            if (chat.review) this.reviews.get(chat.review.id)?.(false)
            if (chat.patch?.status === 'preview') delete chat.patch
          }
          chat.preferences = command.value
          break
        case 'rename':
          chat.title = command.title
          break
        case 'pin':
          chat.pinned = !chat.pinned
          break
        case 'stop':
          this.active.get(chat.id)?.abort()
          return { ok: true }
        case 'delete':
          this.remove(chat.id)
          return { ok: true }
        case 'draft': {
          chat.draft = command.text
          clearTimeout(this.timers.get(chat.id))
          if (!chat.session)
            this.timers.set(
              chat.id,
              setTimeout(() => this.save(chat), 300)
            )
          return { ok: true }
        }
        case 'send': {
          if (this.active.has(chat.id)) throw new Notice('Stop the current reply first.')
          const previous = chat.turns.at(-1)
          if (
            command.retry &&
            (!previous ||
              previous.id !== command.retry ||
              previous.prompt !== command.text ||
              previous.receipts.length ||
              previous.resend ||
              command.files.length ||
              command.patch ||
              command.spec ||
              previous.status === 'done')
          )
            throw new Notice('A completed action cannot be retried. Send a new request.')
          if (command.retry && previous) {
            if (previous.page.page !== command.page.page || previous.page.key !== command.page.key)
              throw new Notice('Reopen the original page or send a new question for this page.')
            command.omit = [...new Set([...(previous.omit ?? []), ...command.omit])]
          }
          if (!chat.turns.length && chat.title === 'New chat')
            chat.title = command.text.replace(/\s+/g, ' ').slice(0, 65)
          if (
            command.spec &&
            (command.patch ||
              !chat.intake ||
              command.spec.id !== chat.intake.id ||
              command.spec.revision !== chat.intake.revisions.length)
          )
            throw new Notice('Review the current specification before continuing.')
          if (
            (!command.retry || chat.draft === command.text) &&
            !command.patch &&
            (!command.spec || command.spec.action === 'refine')
          )
            chat.draft = ''
          const turn: Turn = {
            id: randomUUID(),
            at: Date.now(),
            page: command.page,
            prompt: command.text,
            omit: command.omit,
            resend: command.files.length
              ? 'files'
              : command.patch
                ? 'patch'
                : command.spec
                  ? 'spec'
                  : undefined,
            answer: '',
            status: 'working',
            activity: [],
            providers: [],
            included: [],
            contextKeys: [],
            receipts: []
          }
          chat.turns.push(turn)
          chat.updated = turn.at
          const controller = new AbortController()
          this.active.set(chat.id, controller)
          this.update(chat)
          void this.stream(chat, turn, command, controller)
          return { ok: true }
        }
      }
      this.update(chat)
      return { ok: true }
    } catch (error) {
      return { ok: false, error: message(error) }
    }
  }

  private async stream(
    chat: Chat,
    turn: Turn,
    request: Send,
    controller: AbortController
  ): Promise<void> {
    const { signal } = controller
    let timer: ReturnType<typeof setTimeout> | undefined
    const notify = (): void => {
      timer ??= setTimeout(() => {
        timer = undefined
        this.update(chat, false)
      }, 35)
    }
    try {
      await this.respond({
        chat,
        turn,
        request,
        signal,
        notify,
        review: (card) => this.confirm(chat, turn, signal, card),
        checkpoint: () => this.update(chat)
      })
      turn.status = signal.aborted ? 'stopped' : 'done'
    } catch (error) {
      turn.status = signal.aborted ? 'stopped' : 'failed'
      if (!signal.aborted) turn.error = message(error)
      if (
        !turn.receipts.length &&
        !chat.draft &&
        !request.patch &&
        (!request.spec || request.spec.action === 'refine') &&
        (!signal.aborted || turn.resend === 'files')
      )
        chat.draft = request.text
    } finally {
      clearTimeout(timer)
      for (const detail of turn.activity) {
        if (detail.status === 'working' || detail.status === 'waiting')
          detail.status = signal.aborted ? 'stopped' : 'blocked'
      }
      this.active.delete(chat.id)
      this.update(chat)
    }
  }
}
