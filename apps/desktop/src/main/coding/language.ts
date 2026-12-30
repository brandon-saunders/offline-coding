import { spawn } from 'node:child_process'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import {
  createMessageConnection,
  StreamMessageReader,
  StreamMessageWriter
} from 'vscode-jsonrpc/node'
import type { Suggestion } from '../../shared/coding'

type Item = Omit<Suggestion, 'id'> & { documentation?: string | { value: string } }

const IDLE_MS = 5 * 60_000

// A single virtual document follows the editor. No language-server writes to problem.py.
export function languageService(
  root: string,
  pythonPath: string,
  onIdle?: () => void
): {
  close(): void
  documentation(id: string): Promise<string>
  suggest(text: string, line: number, character: number): Promise<Suggestion[]>
} {
  const rootUri = pathToFileURL(root).href
  const uri = pathToFileURL(join(root, 'practice.py')).href
  const server = spawn(
    process.execPath,
    [
      require.resolve('pyright/langserver.index.js').replace('/app.asar/', '/app.asar.unpacked/'),
      '--stdio'
    ],
    {
      cwd: root,
      env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' },
      stdio: ['pipe', 'pipe', 'ignore']
    }
  )
  const rpc = createMessageConnection(
    new StreamMessageReader(server.stdout),
    new StreamMessageWriter(server.stdin)
  )
  const analysis = {
    diagnosticMode: 'openFilesOnly',
    autoSearchPaths: true,
    useLibraryCodeForTypes: true,
    autoImportCompletions: false
  }
  const python = { pythonPath, analysis }
  rpc.onRequest('workspace/configuration', ({ items }: { items: { section: string }[] }) =>
    items.map(({ section }) =>
      section === 'python' ? python : section === 'python.analysis' ? analysis : {}
    )
  )
  rpc.onRequest('client/registerCapability', () => null)
  let idleTimer: NodeJS.Timeout | undefined
  const close = (): void => {
    clearTimeout(idleTimer)
    rpc.dispose()
    server.kill()
  }
  const touch = (): void => {
    if (!onIdle) return
    clearTimeout(idleTimer)
    idleTimer = setTimeout(() => {
      close()
      onIdle()
    }, IDLE_MS)
  }
  server.on('exit', () => {
    clearTimeout(idleTimer)
    rpc.dispose()
  })
  server.on('error', () => {
    clearTimeout(idleTimer)
    rpc.dispose()
  })
  rpc.listen()
  const ready = rpc
    .sendRequest('initialize', {
      processId: process.pid,
      rootUri,
      capabilities: {
        workspace: { configuration: true },
        textDocument: {
          completion: {
            completionItem: { snippetSupport: false, documentationFormat: ['plaintext'] }
          }
        }
      }
    })
    .then(async () => {
      await rpc.sendNotification('initialized', {})
      await rpc.sendNotification('workspace/didChangeConfiguration', { settings: { python } })
    })
  let version = 0
  let lastText: string | undefined
  let requestSeq = 0
  const items = new Map<string, Item>()
  touch()
  return {
    close,
    async documentation(id: string) {
      touch()
      const item = items.get(id)
      if (!item) return ''
      const resolved = await rpc.sendRequest<Item>('completionItem/resolve', item)
      const doc = resolved.documentation
      return (typeof doc === 'string' ? doc : doc?.value) ?? resolved.detail ?? ''
    },
    async suggest(text: string, line: number, character: number) {
      touch()
      const seq = ++requestSeq
      await ready
      if (seq !== requestSeq) return []
      if (text !== lastText) {
        const textDocument = { uri, version: ++version }
        lastText = text
        if (version === 1)
          await rpc.sendNotification('textDocument/didOpen', {
            textDocument: { ...textDocument, languageId: 'python', text }
          })
        else
          await rpc.sendNotification('textDocument/didChange', {
            textDocument,
            contentChanges: [{ text }]
          })
      }
      if (seq !== requestSeq) return []
      const response = await rpc.sendRequest<{ items: Item[] } | null>('textDocument/completion', {
        textDocument: { uri },
        position: { line, character },
        context: { triggerKind: 1 }
      })
      if (seq !== requestSeq) return []
      items.clear()
      return (response?.items ?? []).map((item, i) => {
        const id = seq + '-' + i
        items.set(id, item)
        const { label, kind, detail } = item
        return { id, label, kind, detail }
      })
    }
  }
}
