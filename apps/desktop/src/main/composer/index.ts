import { join } from 'node:path'
import { z } from 'zod'
import { Attachments } from './files'
import { app, dialog, MessageChannelMain, safeStorage, shell, type BrowserWindow } from 'electron'
import { chatgptProvider } from './providers/chatgpt'
import { ollamaProvider } from './providers/ollama'
import { claudeProvider } from './providers/claude'
import { Connections } from './providers/connections'
import { Conversations, Declined } from './chat'
import { protectedDraft } from '../coding/provenance'
import { coding, move, changeArchive, examples, generate } from '../coding'
import { attachWorkspace } from './workspace'
import { lookup } from './lookup'
import { respond } from './coordinator'
import { Agents } from './agents'
import { privateDir, Notice, message } from './storage'
import { fileLimits } from '../../shared/files'
import type { ChatEvent } from '../../shared/composer'
import { providerCommand } from '../../shared/providers'

export function attachComposer(win: BrowserWindow, page: string): () => void {
  const hub = win.webContents
  const url = new URL(page).href.split('#')[0]
  const trusted = (event: Electron.IpcMainInvokeEvent): void => {
    if (
      event.sender !== hub ||
      event.senderFrame !== hub.mainFrame ||
      event.senderFrame.url.split('#')[0] !== url
    )
      throw new Error('Untrusted Composer request.')
  }
  const workspace = {
    send: attachWorkspace(hub, trusted),
    load: coding.load,
    statement: async (key: string) => (await coding.source(key)).problem
  }
  const files = new Attachments(
    join(app.getAppPath().replace(/app\.asar$/, 'app.asar.unpacked'), 'resources/pdf-worker.mjs'),
    // Electron's nativeImage decoder only handles a subset of Chromium's
    // image formats. Use a private reply port and the sandboxed preload.
    (bytes) =>
      new Promise<Buffer>((resolve, reject) => {
        if (hub.isDestroyed() || hub.getURL().split('#')[0] !== url) {
          reject(new Error('Image decoder unavailable.'))
          return
        }
        const { port1, port2 } = new MessageChannelMain()
        const timer = setTimeout(() => finish(), 12000)
        function finish(data?: unknown): void {
          clearTimeout(timer)
          port1.removeAllListeners()
          port1.close()
          if (data === 'oversize') reject(new Notice('Prepared image is larger than 5 MiB.'))
          else if (
            data instanceof ArrayBuffer &&
            data.byteLength > 0 &&
            data.byteLength <= fileLimits.bytes
          )
            resolve(Buffer.from(data))
          else reject(new Error('Image decoding failed.'))
        }
        port1.once('message', ({ data }) => finish(data))
        port1.once('close', () => finish())
        port1.start()
        try {
          hub.postMessage('composer:decode-image', bytes, [port2])
        } catch {
          finish()
        }
      })
  )
  const emit = (event: ChatEvent): void => {
    if (event.type === 'files-cleared') files.remove(event.id)
    if (event.type === 'removed') for (const id of event.ids) files.remove(id)
    if (!hub.isDestroyed() && hub.getURL().split('#')[0] === url) hub.send('composer:event', event)
  }
  const base = (): string => privateDir(app.getPath('userData'), 'composer')
  let providers: Connections | undefined
  const connections = (): Connections =>
    (providers ??= new Connections(
      base(),
      {
        ollama: ollamaProvider(),
        claude: claudeProvider(),
        chatgpt: chatgptProvider(base(), {
          open: (url) => shell.openExternal(url),
          protect(value) {
            if (
              !safeStorage.isEncryptionAvailable() ||
              (process.platform === 'linux' &&
                safeStorage.getSelectedStorageBackend() === 'basic_text')
            )
              throw new Notice('Enable protected system credential storage before connecting.')
            return safeStorage.encryptString(value).toString('base64')
          },
          reveal: (value) => safeStorage.decryptString(Buffer.from(value, 'base64'))
        })
      },
      (list) => emit({ type: 'connections', connections: list })
    ))
  hub.ipc.handle('composer:connections', (event) => {
    trusted(event)
    return connections().list
  })
  hub.ipc.handle('composer:provider', (event, input: unknown) => {
    trusted(event)
    const cmd = providerCommand.safeParse(input)
    if (
      cmd.success &&
      ['disable', 'disconnect', 'connect', 'refresh', 'enable'].includes(cmd.data.type)
    )
      history?.invalidate()
    return connections().call(input)
  })
  let profiles: Agents | undefined
  const agents = (): Agents => (profiles ??= new Agents(base()))
  hub.ipc.handle('composer:agents', (event) => {
    trusted(event)
    return agents().snapshot()
  })
  hub.ipc.handle('composer:saveAgents', (event, input: unknown) => {
    trusted(event)
    try {
      const settings = agents().change(input, connections().list)
      history?.invalidate()
      emit({ type: 'agents', settings })
      return { ok: true }
    } catch (error) {
      return { ok: false, error: message(error) }
    }
  })
  let history: Conversations | undefined
  const conversations = (): Conversations => {
    history ??= new Conversations(
      privateDir(app.getPath('userData'), 'composer'),
      emit,
      async (context) => {
        const approvingFiles =
          !!context.chat.clarification?.usedFiles && context.request.spec?.action === 'approve'
        let clear = approvingFiles
        try {
          await respond(
            {
              ...context,
              sharingFiles: () => {
                clear = true
              }
            },
            {
              files,
              move,
              examples,
              generate,
              lookup,
              changeArchive,
              protect: (key) => protectedDraft(app.getPath('userData'), key, true),
              connections: connections(),
              agents: () => agents().snapshot(),
              workspace
            }
          )
          if (context.chat.clarification) clear = false
        } catch (error) {
          if (error instanceof Declined || context.signal.aborted) clear = true
          else if (context.chat.clarification?.usedFiles) clear = false
          throw error
        } finally {
          if (clear && (context.request.files.length || approvingFiles))
            emit({ type: 'files-cleared', id: context.chat.id })
        }
      }
    )
    return history
  }
  hub.ipc.handle('composer:attach', async (event, id: unknown, input: unknown) => {
    trusted(event)
    if (typeof id !== 'string' || !history?.chats.has(id) || history.active.has(id))
      return { files: [], errors: ['Select an idle chat.'] }
    try {
      const paths =
        input === undefined
          ? (
              await dialog.showOpenDialog(win, {
                title: 'Attach files',
                properties: ['openFile', 'multiSelections']
              })
            ).filePaths
          : z.array(z.string().min(1).max(4096)).max(100).parse(input)
      if (!history?.chats.has(id) || history.active.has(id)) return { files: [], errors: [] }
      return await files.select(id, paths)
    } catch (error) {
      return { files: [], errors: [message(error)] }
    }
  })
  hub.ipc.handle('composer:removeFile', (event, id: unknown, item: unknown) => {
    trusted(event)
    if (
      typeof id === 'string' &&
      typeof item === 'string' &&
      history?.chats.has(id) &&
      !history.active.has(id)
    )
      files.remove(id, item)
  })
  hub.ipc.handle('composer:chats', (event) => {
    trusted(event)
    return [...conversations().chats.values()]
  })
  hub.ipc.handle('composer:call', (event, input: unknown) => {
    trusted(event)
    return conversations().call(input)
  })
  const close = (): void => {
    files.clear()
    providers?.close()
    providers = undefined
    history?.close()
    history = undefined
    profiles = undefined
  }
  hub.on('did-navigate', close)
  hub.once('destroyed', close)
  return () => {
    if (history?.active.size) throw new Notice('Finish or stop the active reply first.')
    history?.flushDrafts()
  }
}
