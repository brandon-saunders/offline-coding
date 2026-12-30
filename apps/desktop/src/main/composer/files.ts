import { randomUUID } from 'node:crypto'
import { constants } from 'node:fs'
import { open } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { basename, extname } from 'node:path'
import { Worker } from 'node:worker_threads'
import { imageSize } from 'image-size'
import { z } from 'zod'
import { fileLimits as limits, type Attachment, type FileSelection } from '../../shared/files.ts'
import { Notice } from './storage.ts'

const textFile =
  /^\.(?:txt|md|mdx|markdown|py|pyi|java|js|ts|jsx|tsx|mjs|cjs|go|rs|rb|c|cpp|cc|h|hpp|cs|kt|swift|sql|sh|json|csv|log|yaml|yml|toml|ipynb|html|css|scala|r|php|dart|lua|xml)$/i
const library = createRequire(import.meta.url)
async function pdfContent(script: string, bytes: Buffer): Promise<{ text: string; pages: number }> {
  const worker = new Worker(script, {
    workerData: { bytes, loader: library.resolve('unpdf'), limits },
    resourceLimits: { maxOldGenerationSizeMb: 192 },
    env: {},
    stdout: true,
    stderr: true
  })
  worker.stdout.resume()
  worker.stderr.resume()
  const result = z.object({ text: z.string(), pages: z.int().positive() })
  return new Promise((resolve, reject) => {
    const fail = (): void =>
      reject(new Notice('Could not read this PDF safely. Paste its text instead.'))
    const timer = setTimeout(() => {
      void worker.terminate()
      fail()
    }, 12000)
    worker.once('message', (data) => {
      clearTimeout(timer)
      void worker.terminate()
      const parsed = result.safeParse(data)
      if (parsed.success) resolve(parsed.data)
      else reject(new Notice(String(data?.error ?? 'Could not extract PDF text.')))
    })
    worker.once('error', fail)
    worker.once('exit', () => {
      clearTimeout(timer)
      fail()
    })
  })
}

type Decode = (bytes: Buffer) => Buffer | Promise<Buffer>
async function prepare(path: string, pdfWorker: string, decode: Decode): Promise<Attachment> {
  const file = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK)
  try {
    const stat = await file.stat()
    if (!stat.isFile() || !stat.size) throw new Notice('Choose a non-empty regular file.')
    if (stat.size > limits.bytes) throw new Notice('Larger than 5 MiB.')
    const bytes = Buffer.alloc(stat.size)
    const { bytesRead } = await file.read(bytes)
    const after = await file.stat()
    if (bytesRead !== stat.size || after.mtimeMs !== stat.mtimeMs || after.size !== stat.size)
      throw new Notice('File changed. Select it again.')
    const base = { id: randomUUID(), name: basename(path), size: stat.size }
    const ext = extname(path).toLowerCase()
    if (ext === '.pdf') {
      if (!bytes.subarray(0, 5).equals(Buffer.from('%PDF-'))) throw new Notice('Invalid PDF.')
      const pdf = await pdfContent(pdfWorker, bytes)
      return { ...base, kind: 'pdf', preview: pdf.text, pages: pdf.pages }
    }
    if (['.png', '.jpeg', '.jpg', '.webp', '.gif', '.bmp'].includes(ext)) {
      try {
        const size = imageSize(bytes)
        if (!['png', 'jpg', 'webp', 'gif', 'bmp'].includes(size.type ?? '')) throw new Error()
        if (size.width * size.height > limits.pixels)
          throw new Notice('Image exceeds 16 megapixels.')
        const png = await decode(bytes)
        if (!png.length) throw new Error()
        if (png.length > limits.bytes) throw new Notice('Prepared image is larger than 5 MiB.')
        return {
          ...base,
          kind: 'image',
          preview: 'data:image/png;base64,' + png.toString('base64')
        }
      } catch (error) {
        if (error instanceof Notice) throw error
        throw new Notice('Invalid or unsupported image. Try PNG or JPEG.')
      }
    }
    if (!textFile.test(ext))
      throw new Notice('Choose source code, plain text, Markdown, PDF or an image.')
    let preview: string
    try {
      preview = new TextDecoder('utf8', { fatal: true }).decode(bytes)
      if (preview.includes('\0')) throw new Error()
    } catch {
      throw new Notice('Choose UTF-8 text, not a binary file.')
    }
    if (preview.length > limits.text)
      throw new Notice('More than 60,000 characters. Attach a smaller excerpt.')
    return { ...base, kind: 'text', preview }
  } finally {
    await file.close()
  }
}

export class Attachments {
  private readonly worker: string
  private readonly decode: Decode
  private readonly byChat = new Map<string, Attachment[]>()
  private readonly preparing = new Set<string>()
  constructor(worker: string, decode: Decode) {
    this.worker = worker
    this.decode = decode
  }
  async select(chat: string, paths: string[]): Promise<FileSelection> {
    if (this.preparing.has(chat)) throw new Notice('Wait for the current files to finish.')
    this.preparing.add(chat)
    const files = this.byChat.get(chat) ?? []
    this.byChat.set(chat, files)
    const errors: string[] = []
    try {
      for (const path of paths) {
        if (files.length >= limits.count) {
          errors.push('Attach up to five files.')
          break
        }
        try {
          const item = await prepare(path, this.worker, this.decode)
          if (this.byChat.get(chat) !== files) return { files: [], errors: [] }
          if (files.reduce((n, f) => n + f.size, 0) + item.size > limits.total)
            throw new Notice('Total exceeds 12 MiB.')
          if (
            files.reduce((n, f) => n + (f.kind === 'image' ? 0 : f.preview.length), 0) +
              (item.kind === 'image' ? 0 : item.preview.length) >
            limits.text
          )
            throw new Notice('Combined text exceeds 60,000 characters.')
          files.push(item)
        } catch (error) {
          errors.push(
            basename(path) +
              ' · ' +
              (error instanceof Notice ? error.message : 'Unavailable. Choose the file again.')
          )
        }
      }
      return { files, errors }
    } finally {
      this.preparing.delete(chat)
    }
  }
  get(chat: string, ids: string[]): Attachment[] {
    const files = this.byChat.get(chat) ?? []
    if (new Set(ids).size !== ids.length) throw new Notice('Duplicate attachment request.')
    return ids.map((id) => {
      const item = files.find((f) => f.id === id)
      if (!item) throw new Notice('An attachment is missing. Select it again.')
      return item
    })
  }
  remove(chat: string, id?: string): void {
    if (!id) this.byChat.delete(chat)
    else
      this.byChat.set(
        chat,
        (this.byChat.get(chat) ?? []).filter((f) => f.id !== id)
      )
  }
  clear(): void {
    this.byChat.clear()
  }
}
