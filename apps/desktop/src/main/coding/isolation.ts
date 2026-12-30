import { Worker } from 'node:worker_threads'
import { join, resolve } from 'node:path'
import { constants, realpathSync, statSync } from 'node:fs'
import { open } from 'node:fs/promises'
import { z } from 'zod'
import { editorResult, newlineCount } from '../../shared/practice.ts'
import type { Mode, Result } from '../../shared/coding.ts'
import { Notice } from '../composer/storage.ts'
import { readStarter } from './source.ts'

export interface Snapshots {
  'problem.py': string
  'test_problem.py': string
  'testinfo.py': string
  'conftest.py': string
  'debug_helpers.py': string
}
const size = 2 * 1024 * 1024
const resultSchema = z
  .strictObject({
    status: z.string().min(1).max(128),
    passed: z.int().nonnegative(),
    total: z.int().nonnegative().max(100000),
    ms: z.number().nonnegative(),
    line: z.int().positive().nullish(),
    failedAt: z.int().positive().optional(),
    // Python slices count Unicode code points. JS strings use up to two units per point.
    failure: z.string().max(32000).optional(),
    trace: z.string().max(16000).optional(),
    stdout: z.string().max(32000).optional(),
    cases: z
      .array(
        z.strictObject({
          input: z.string(),
          expected: z.string(),
          note: z.string().nullish(),
          output: z.string()
        })
      )
      .max(40),
    suiteMs: z.number().nonnegative().optional(),
    recorded: z.int().nonnegative().optional()
  })
  .refine((r) => r.passed <= r.total)
export type Evaluation = Result & { recorded?: number; suiteMs?: number }
const unavailable =
  'Protected Python is unavailable. Run pnpm setup:protected from the project or reinstall the complete desktop build. No trusted runner was used.'
const failure = (status: string): Evaluation => ({ status, passed: 0, total: 0, ms: 0, cases: [] })

async function snapshot(root: string, path: string): Promise<string> {
  const base = realpathSync(root)
  const file = resolve(base, path)
  if (
    !file.startsWith(base + (process.platform === 'win32' ? '\\' : '/')) ||
    realpathSync(file) !== file
  )
    throw new Notice('Unsafe practice snapshot.')
  const fd = await open(file, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK)
  try {
    const stat = await fd.stat()
    if (!stat.isFile() || stat.size > size) throw new Notice('Invalid practice snapshot.')
    const bytes = Buffer.alloc(stat.size)
    if ((await fd.read(bytes)).bytesRead !== bytes.length)
      throw new Notice('Incomplete practice snapshot.')
    return bytes.toString('utf8')
  } finally {
    await fd.close()
  }
}
export async function helpers(
  root: string
): Promise<Pick<Snapshots, 'testinfo.py' | 'conftest.py' | 'debug_helpers.py'>> {
  return {
    'testinfo.py': await snapshot(root, 'testinfo.py'),
    'conftest.py': await snapshot(root, 'conftest.py'),
    'debug_helpers.py': await snapshot(root, 'debug_helpers.py')
  }
}

// Cap total guest memory even if several chats ask to verify at once.
let guests = 0

// Only app-owned callers construct snapshots. Provider output cannot choose
// assets, host paths, bounds or a command. Each job gets a fresh virtual filesystem.
export async function isolated(
  assets: string,
  inputs: Snapshots,
  mode: Mode,
  signal: AbortSignal
): Promise<Evaluation> {
  signal.throwIfAborted()
  if (
    !['submit', 'run'].includes(mode) ||
    Object.keys(inputs).sort().join(',') !==
      'conftest.py,debug_helpers.py,problem.py,test_problem.py,testinfo.py' ||
    Object.values(inputs).some((v) => typeof v !== 'string' || Buffer.byteLength(v) > size)
  )
    throw new Notice('Invalid or oversized practice snapshot.')
  const script = join(assets, 'wasi-worker.mjs')
  const runtime = join(assets, 'protected', 'python.zip')
  if (
    !statSync(script, { throwIfNoEntry: false })?.isFile() ||
    !statSync(runtime, { throwIfNoEntry: false })?.isFile()
  )
    throw new Notice(unavailable)
  if (guests >= 2)
    throw new Notice('Two protected jobs are already running. Wait for one to finish.')
  const worker = new Worker(script, {
    env: {},
    execArgv: [],
    stdout: true,
    stderr: true,
    resourceLimits: { maxOldGenerationSizeMb: 192, maxYoungGenerationSizeMb: 32, stackSizeMb: 8 },
    workerData: {
      inputs,
      mode,
      assets,
      entry: join(assets, '..', 'package.json').replace('app.asar.unpacked', 'app.asar')
    }
  })
  guests++
  worker.stdout.resume()
  worker.stderr.resume()
  let timeout: ReturnType<typeof setTimeout> | undefined
  let cpu: ReturnType<typeof setInterval> | undefined
  let stop: (() => void) | undefined
  try {
    return await new Promise<Evaluation>((resolve, reject) => {
      stop = () => resolve(failure('Stopped'))
      signal.addEventListener('abort', stop, { once: true })
      timeout = setTimeout(() => resolve(failure('Time limit exceeded')), 12000)
      // A single, non-threaded guest. The wall deadline bounds CPU even during a blocked host sample.
      if (typeof worker.cpuUsage === 'function')
        cpu = setInterval(() => {
          void worker.cpuUsage().then(
            ({ user, system }) => {
              if (user + system > 8_000_000) resolve(failure('Time limit exceeded'))
            },
            () => {}
          )
        }, 125)
      worker.once('error', (error) => {
        const outOfMemory =
          error instanceof Error && 'code' in error && error.code === 'ERR_WORKER_OUT_OF_MEMORY'
        resolve(failure(outOfMemory ? 'Memory limit exceeded' : 'Python worker stopped'))
      })
      worker.once('exit', () => resolve(failure('Python exited')))
      worker.once('message', (data) => {
        if (data.error === 'unavailable') return reject(new Notice(unavailable))
        if (data.error)
          return resolve(
            failure(data.error === 'output' ? 'Output limit exceeded' : 'Python exited')
          )
        try {
          const value = resultSchema.parse(JSON.parse(data.json))
          if (
            (value.status === 'Accepted' || value.status === 'Examples passed') &&
            (value.status !== (mode === 'run' ? 'Examples passed' : 'Accepted') ||
              value.total === 0 ||
              value.passed !== value.total ||
              value.failedAt ||
              value.failure ||
              value.suiteMs === undefined)
          )
            throw new Error()
          resolve({
            ...value,
            line: value.line ?? undefined,
            mem: Math.round(data.memory / 1048576),
            cases: value.cases.map((c) => ({ ...c, note: c.note ?? undefined }))
          })
        } catch {
          resolve(failure('Invalid test output'))
        }
      })
    })
  } finally {
    if (stop) signal.removeEventListener('abort', stop)
    clearTimeout(timeout)
    clearInterval(cpu)
    try {
      await worker.terminate()
    } finally {
      guests--
    }
  }
}
export async function protectedJudge(
  assets: string,
  root: string,
  library: string,
  folder: string,
  code: string,
  mode: Mode,
  signal: AbortSignal
): Promise<Result> {
  const { provided } = readStarter(library, folder)
  const inputs: Snapshots = {
    ...(await helpers(root)),
    'test_problem.py': await snapshot(library, join(folder, 'test_problem.py')),
    'problem.py': provided + code
  }
  const result = await isolated(assets, inputs, mode, signal)
  return editorResult(result, newlineCount(provided))
}
