import { app, ipcMain } from 'electron'
import { statSync, existsSync, readdirSync, readFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { join, resolve, dirname } from 'node:path'
import { scanRepo, DOC_FILES } from '../../../../../modules/leetcode/dashboard/server/repo'
import {
  appendAction,
  readProgress
} from '../../../../../modules/leetcode/dashboard/server/progress'
import type { StageChange } from '../composer/practice'
import { STAGE_VALUES, dayNumber } from '../../../../../modules/leetcode/dashboard/src/lib/model'
import type { AppState, CodingBridge } from '../../shared/coding'
import { Library } from './library'
import { generator } from '../composer/generation'
import { languageService } from './language'
import { Archive, type ArchiveChange } from './archive'
import { protectedDraft, rememberProtectedSubmissions } from './provenance'
import { protectedJudge } from './isolation'
import { Notice } from '../composer/storage'
import { judge } from './judge'
import { readSource } from './source'

const customRoot = process.env.OFFLINE_CODING_LEETCODE
// Existing installations can retain a private starter catalog across bundle swaps.
// Its tracker, interpreter, verified exercises and backups still belong to the profile.
const personal = join(app.getPath('userData'), 'personal-practice')
const bundled = join(app.isPackaged ? process.resourcesPath : __dirname, 'practice')
export const practiceRoot = resolve(
  customRoot || (app.isPackaged && existsSync(join(personal, '.stubs')) ? personal : bundled)
)
const root = practiceRoot
const events = join(
  process.env.TRACKER_DIR || join(customRoot ? root : app.getPath('userData'), '.tracker'),
  'events.jsonl'
)
function practicePython(): string {
  if (process.env.OFFLINE_CODING_PYTHON) return process.env.OFFLINE_CODING_PYTHON
  const executable = process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python'
  if (customRoot) return join(root, '.venv', executable)
  if (!app.isPackaged) return join(app.getAppPath(), '../../modules/leetcode/.venv', executable)
  const local = join(app.getPath('userData'), 'python', executable)
  // Older local installations may still use the checkout's virtual environment.
  return existsSync(local)
    ? local
    : join(app.getPath('home'), 'dev/offline-coding/modules/leetcode/.venv', executable)
}
const python = practicePython()
const runner = join(
  app.getAppPath().replace(/app\.asar$/, 'app.asar.unpacked'),
  'resources/coding_runner.py'
)

type Catalog = ReturnType<typeof scanRepo>
type ProgressMap = ReturnType<typeof readProgress>

let library: Library | undefined
function desktop(): Library {
  return (library ??= new Library(app.getPath('userData'), root))
}
let installed = new Map<string, string>()
let unavailablePackages = 0
function libraryFor(key: string): string {
  const path = installed.get(key)
  return path ? desktop().checkedRoot(path, key) : root
}
let catalog: Catalog | undefined
let catalogStamp = ''
let companies: Record<string, string> = {}
function companyShortcuts(): Record<string, string> {
  const dir = join(root, 'oa-prep')
  if (!existsSync(dir)) return {}
  const result: Record<string, string> = {}
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory() || !/^[a-z0-9-]+$/.test(entry.name)) continue
    try {
      const record: unknown = JSON.parse(
        readFileSync(join(dir, entry.name, 'company.json'), 'utf8')
      )
      if (
        record &&
        typeof record === 'object' &&
        'acronym' in record &&
        typeof record.acronym === 'string'
      )
        result[entry.name] = record.acronym.trim().toLowerCase()
    } catch {
      /* A missing or unconfigured company cannot supply a shortcut. */
    }
  }
  return result
}
let folderByKey = new Map<string, string>()

let cachedProgress: ProgressMap | undefined
let progressStamp = ''

function mtimeOf(path: string): number {
  try {
    return statSync(path).mtimeMs
  } catch {
    return -1
  }
}

function repoFingerprint(current?: Catalog): string {
  const parts = [
    mtimeOf(desktop().directory),
    mtimeOf(join(root, 'leetcode')),
    mtimeOf(join(root, 'oa-prep')),
    mtimeOf(join(root, 'project-based'))
  ]
  if (current) {
    for (const t of current.topics) {
      const base = t.collection === 'leetcode' ? 'leetcode' : t.collection === 'oa' ? 'oa-prep' : ''
      if (base) parts.push(mtimeOf(join(root, base, t.slug)))
    }
  }
  return parts.join(':')
}

function ensureCatalog(checkChanges = false): Catalog {
  if (!catalog || (checkChanges && repoFingerprint(catalog) !== catalogStamp)) {
    const scanned = desktop().scan(scanRepo(root))
    catalog = scanned.catalog
    installed = scanned.roots
    unavailablePackages = scanned.unavailable
    companies = companyShortcuts()
    folderByKey = new Map(catalog.problems.map((p) => [p.key, p.folder]))
    catalogStamp = repoFingerprint(catalog)
  }
  return catalog
}

function getProgress(): ProgressMap {
  let stamp = 'missing'
  try {
    const stat = statSync(events)
    stamp = `${stat.mtimeMs}:${stat.size}`
  } catch {
    /* file does not exist yet */
  }
  if (!cachedProgress || stamp !== progressStamp) {
    const latest = readProgress(events)
    rememberProtectedSubmissions(app.getPath('userData'), latest)
    cachedProgress = latest
    progressStamp = stamp
  }
  return cachedProgress
}

function archives(): Archive {
  return new Archive(app.getPath('userData'))
}

export function changeArchive(change: ArchiveChange): AppState {
  if (running) throw new Notice('Finish the current run first.')
  const cat = ensureCatalog(true)
  if (
    !Array.isArray(change.keys) ||
    change.keys.some(
      (key) =>
        !folderByKey.has(key) || !existsSync(join(libraryFor(key), folder(key), 'problem.py'))
    )
  )
    throw new Notice(
      'The source folder is missing. Restore it to its original location and refresh Tracker.'
    )
  archives().change(cat, change)
  return state()
}

function state(checkCatalog = false): AppState {
  const cat = ensureCatalog(checkCatalog)
  return {
    ...archives().active(cat),
    unavailablePackages,
    companies,
    leetTopics: cat.topics.filter((t) => t.collection !== 'oa').map((t) => t.slug),
    repoPath: '',
    progress: getProgress()
  }
}

function folder(key: string): string {
  const dir = folderByKey.get(key)
  if (!dir) throw new Error('Unknown problem')
  return dir
}

export function move({ problem, stage, expected, day }: StageChange): AppState {
  const before = state(true)
  if (running) throw new Notice('Finish the current run first.')
  if (!STAGE_VALUES.includes(stage) || !before.problems.some((p) => p.key === problem))
    throw new Notice('Problem unavailable. Refresh Tracker and choose an active exercise.')
  appendAction(
    { type: 'stage', problem, stage },
    events,
    undefined,
    (current) =>
      dayNumber(new Date()) === day && JSON.stringify(current) === JSON.stringify(expected)
  )
  progressStamp = ''
  return state()
}

let language: ReturnType<typeof languageService> | undefined
let running: AbortController | undefined
export const generate = generator(dirname(runner), root, (ready) => {
  if (running) throw new Notice('Finish the active run before installing.')
  return desktop().install(ready, () => {
    catalog = undefined
    return state(true)
  })
})

export async function examples(
  key: string,
  code: string,
  signal: AbortSignal
): Promise<import('../../shared/coding').Result> {
  if (running) throw new Notice('A test is already running.')
  if (!state(true).problems.some((p) => p.key === key))
    throw new Notice('This problem is no longer available.')
  signal.throwIfAborted()
  running = new AbortController()
  try {
    return await protectedJudge(
      dirname(runner),
      root,
      libraryFor(key),
      folder(key),
      code,
      'run',
      AbortSignal.any([running.signal, signal])
    )
  } finally {
    running = undefined
  }
}

export const coding: CodingBridge = {
  async load() {
    return state(true)
  },
  async archive(key, archive, revision) {
    return changeArchive({ keys: [key], archive, revision })
  },
  async source(key) {
    const dir = folder(key)
    const libraryRoot = libraryFor(key)
    const read = (kind: keyof typeof DOC_FILES): Promise<string | null> =>
      readFile(join(libraryRoot, dir, DOC_FILES[kind]), 'utf8').catch(() => null)
    const [problem, preface, solution] = await Promise.all([
      read('problem'),
      read('preface'),
      read('solution')
    ])
    return {
      problem,
      preface,
      solution,
      ...readSource(libraryRoot, dir)
    }
  },
  async change(action) {
    if (!state(true).problems.some((p) => p.key === action.problem))
      throw new Error('Inactive problem')
    folder(action.problem)
    if (
      action.type === 'stage'
        ? !STAGE_VALUES.includes(action.stage)
        : action.type !== 'remove' ||
          !getProgress()[action.problem]?.attempts.some((c) => c.id === action.completion)
    )
      throw new Error('Invalid progress change')
    appendAction(action, events)
    progressStamp = ''
    return state()
  },
  async judge(key, code, mode) {
    if (running) throw new Error('A test is already running.')
    if (!state(true).problems.some((p) => p.key === key)) throw new Error('Inactive problem')
    const dir = folder(key)
    if (typeof code !== 'string' || !['run', 'submit'].includes(mode))
      throw new Error('Invalid test request')
    const protectedRun = installed.has(key) || protectedDraft(app.getPath('userData'), key)
    running = new AbortController()
    try {
      const result = protectedRun
        ? await protectedJudge(
            dirname(runner),
            root,
            libraryFor(key),
            dir,
            code,
            mode,
            running.signal
          )
        : await judge(root, python, runner, dir, code, mode, running.signal)
      if (mode === 'submit') {
        let eventId: string | null
        try {
          eventId = appendAction(
            {
              type: 'submit',
              problem: key,
              submission: { code, result, protected: protectedRun ? true : undefined }
            },
            events
          ).eventId
        } catch {
          return {
            result: {
              ...result,
              trackingError: 'Could not save this submission. Check the tracker and submit again.'
            }
          }
        }
        progressStamp = ''
        return { result, eventId: eventId ?? undefined, state: state() }
      }
      return { result }
    } finally {
      running = undefined
    }
  },
  async stop() {
    running?.abort()
  },
  async documentation(id) {
    return language?.documentation(id) ?? ''
  },
  async suggest(code, line, character) {
    language ??= languageService(root, python, () => {
      language = undefined
    })
    try {
      return await language.suggest(code, line, character)
    } catch (error) {
      language?.close()
      language = undefined
      throw error
    }
  }
}

export function resetPractice(): void {
  if (running) throw new Notice('Finish the active practice run first.')
  catalog = undefined
  cachedProgress = undefined
  language?.close()
  language = undefined
}

export function registerCoding(page: string): void {
  const expectedPage = new URL(page).href.split('#')[0]
  for (const [name, method] of Object.entries(coding)) {
    ipcMain.handle('coding:' + name, (event, ...args) => {
      const frame = event.senderFrame
      if (
        !frame ||
        frame !== event.sender.mainFrame ||
        new URL(frame.url).href.split('#')[0] !== expectedPage
      )
        throw new Error('Coding is only available in the desktop window.')
      return method(...args)
    })
  }
  app.on('before-quit', () => {
    language?.close()
    running?.abort()
  })
}
