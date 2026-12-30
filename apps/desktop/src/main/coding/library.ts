import { createHash, randomUUID } from 'node:crypto'
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  realpathSync,
  renameSync,
  rmSync,
  writeFileSync
} from 'node:fs'
import { dirname, join, sep } from 'node:path'
import { z } from 'zod'
import { scanRepo } from '../../../../../modules/leetcode/dashboard/server/repo.ts'
import type { AppState } from '../../shared/coding.ts'
import { destination } from '../composer/destination.ts'
import type { Verified } from '../composer/generation.ts'
import { Notice, readValidated } from '../composer/storage.ts'
import { readSource } from './source.ts'
import { protectedDraft } from './provenance.ts'

export const packageRecord = z.strictObject({
  version: z.literal(1),
  id: z.uuid(),
  key: z.string().max(300),
  folder: z.string().max(300),
  count: z.int().positive(),
  hashes: z.record(z.string(), z.string().regex(/^[a-f0-9]{64}$/))
})
const hash = (value: string): string => createHash('sha256').update(value).digest('hex')
const slot = (shortcut: string): string => 'package-' + hash(shortcut)
const marker = 'verified.json'
export function packageFiles(folder: string): string[] {
  if (
    !/^(?:(?:leetcode\/[a-z0-9-]+\/\d{4})|(?:oa-prep\/[a-z0-9-]+\/\d{2})|(?:project-based\/\d{2}))-[a-z0-9-]+$/.test(
      folder
    )
  )
    throw new Notice('Invalid package identity.')
  return ['problem.py', 'test_problem.py', 'problem-description.md', 'preface.md', 'solution.md']
    .map((name) => folder + '/' + name)
    .concat(
      '.stubs/' + folder + '.py',
      folder.startsWith('oa-prep/')
        ? [folder.split('/').slice(0, 2).join('/') + '/company.json']
        : []
    )
}
function check(root: string): ReturnType<typeof scanRepo> {
  const physical = realpathSync(root)
  const recordFile = join(physical, marker)
  const stat = lstatSync(recordFile)
  if (!stat.isFile() || stat.size > 65536) throw new Notice('Missing or invalid package record.')
  const metadata = readValidated(recordFile, packageRecord)
  const paths = packageFiles(metadata.folder)
  if (paths.length !== Object.keys(metadata.hashes).length)
    throw new Notice('Incomplete problem package.')
  for (const name of paths) {
    const file = join(physical, name)
    const stat = lstatSync(file)
    if (
      !stat.isFile() ||
      stat.size > 2 * 1024 * 1024 ||
      realpathSync(file) !== file ||
      hash(readFileSync(file, 'utf8')) !== metadata.hashes[name]
    )
      throw new Notice('A verified package changed. Restore the original package.')
  }
  const scanned = scanRepo(root)
  const item = scanned.problems[0]
  if (
    scanned.problems.length !== 1 ||
    item.key !== metadata.key ||
    item.folder !== metadata.folder ||
    metadata.hashes[item.folder + '/problem.py'] !==
      metadata.hashes['.stubs/' + item.folder + '.py']
  )
    throw new Notice('The exercise did not match its approved reset snapshot.')
  return scanned
}

export interface DesktopLibrary {
  catalog: ReturnType<typeof scanRepo>
  roots: Map<string, string>
  unavailable: number
}
// Each publication is a complete, private miniature library. Neither the normal
// practice scanner nor the CLI walks this directory. One rename publishes every asset.
export class Library {
  readonly directory: string
  private readonly base: string
  constructor(base: string, practice: string) {
    this.base = base
    this.directory = join(base, 'verified-library')
    if (this.directory === practice || this.directory.startsWith(practice + sep))
      throw new Notice('Use a desktop profile outside the shared practice folders.')
  }
  // A directory timestamp need not change when an existing file is edited.
  // Validate again before serving any installed source or executing its tests.
  checkedRoot(path: string, key: string): string {
    try {
      if (
        dirname(path) !== this.directory ||
        lstatSync(this.directory).isSymbolicLink() ||
        !lstatSync(path).isDirectory()
      )
        throw new Error()
      const item = check(path).problems[0]
      if (item.key !== key || path !== join(this.directory, slot(item.runCommand)))
        throw new Error()
      return path
    } catch {
      throw new Notice(
        'This package changed or is missing. Restore the verified package before opening it.'
      )
    }
  }
  scan(original: ReturnType<typeof scanRepo>): DesktopLibrary {
    const roots = new Map<string, string>()
    const catalog = { problems: [...original.problems], topics: [...original.topics] }
    let unavailable = 0
    if (existsSync(this.directory)) {
      if (lstatSync(this.directory).isSymbolicLink()) return { roots, catalog, unavailable: 1 }
      for (const dir of readdirSync(this.directory, { withFileTypes: true })) {
        if (!dir.isDirectory()) continue
        const path = join(this.directory, dir.name)
        const staging = dir.name.match(/^\.staging-(\d+)-[a-f0-9-]{36}$/)
        if (staging) {
          try {
            process.kill(Number(staging[1]), 0)
          } catch (error) {
            if ((error as NodeJS.ErrnoException).code === 'ESRCH')
              try {
                rmSync(path, { recursive: true, force: true })
              } catch {
                /* Incomplete packages stay hidden. */
              }
          }
          continue
        }
        if (!/^package-[a-f0-9]{64}$/.test(dir.name)) continue
        try {
          const next = check(path)
          const p = next.problems[0]
          if (
            slot(p.runCommand) !== dir.name ||
            catalog.problems.some(
              (other) => other.key === p.key || other.runCommand === p.runCommand
            )
          ) {
            unavailable++
            continue
          }
          roots.set(p.key, path)
          catalog.problems.push(p)
          for (const topic of next.topics)
            if (
              !catalog.topics.some(
                (t) => t.slug === topic.slug && t.collection === topic.collection
              )
            )
              catalog.topics.push(topic)
        } catch {
          unavailable++
        }
      }
    }
    return { roots, catalog, unavailable }
  }

  install(ready: Verified, read: () => AppState): AppState {
    const { spec, dest, files, count } = ready
    const validate = (): void => {
      const next = destination(read(), spec)
      if (JSON.stringify(next) !== JSON.stringify(dest))
        throw new Notice('The library changed. Review a new destination.')
    }
    validate()
    const id = randomUUID()
    const target = join(this.directory, slot(dest.shortcut))
    const stage = join(this.directory, '.staging-' + process.pid + '-' + id)
    const paths = packageFiles(dest.folder)
    if (
      !Number.isFinite(ready.ms) ||
      ready.ms >= 5000 ||
      count < 7 ||
      paths.length !== Object.keys(files).length
    )
      throw new Notice('Incomplete checks. Verify the package again.')
    mkdirSync(this.directory, { recursive: true, mode: 0o700 })
    if (lstatSync(this.directory).isSymbolicLink()) throw new Notice('Use a local desktop library.')
    mkdirSync(stage, { mode: 0o700 })
    let published = false
    try {
      const hashes: Record<string, string> = {}
      for (const name of paths) {
        const path = join(stage, name)
        if (!files[name] || Buffer.byteLength(files[name]) > 2 * 1024 * 1024)
          throw new Notice('Invalid package contents.')
        mkdirSync(dirname(path), { recursive: true, mode: 0o700 })
        writeFileSync(path, files[name], { flag: 'wx', mode: 0o600, flush: true })
        hashes[name] = hash(files[name])
      }
      writeFileSync(
        join(stage, marker),
        JSON.stringify({ version: 1, id, key: dest.key, folder: dest.folder, count, hashes }),
        { flag: 'wx', mode: 0o600, flush: true }
      )
      const preview = check(stage).problems[0]
      const draft = readSource(stage, dest.folder)
      if (
        preview.runCommand !== dest.shortcut ||
        preview.title !== spec.title ||
        preview.difficulty !== spec.difficulty ||
        draft.initial !== draft.starter ||
        !draft.starter.includes('raise NotImplementedError')
      )
        throw new Notice('Package metadata or starter failed readback.')
      validate()
      if (existsSync(target))
        throw new Notice('This shortcut is already reserved. No files were replaced.')
      renameSync(stage, target)
      published = true
      const installed = read()
      if (
        !installed.problems.some(
          (p) => p.key === dest.key && p.folder === dest.folder && p.runCommand === dest.shortcut
        )
      )
        throw new Notice('The installed entry failed readback.')
      if (!protectedDraft(this.base, dest.key, true))
        throw new Notice('Unable to persist execution protection.')
      return installed
    } catch (error) {
      if (published && readValidated(join(target, marker), packageRecord).id === id)
        renameSync(target, stage)
      throw error instanceof Notice
        ? error
        : new Notice('Could not install this package. Check disk space and retry.')
    } finally {
      rmSync(stage, { recursive: true, force: true })
    }
  }
}
