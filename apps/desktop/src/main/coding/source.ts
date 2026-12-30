import { readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { editorCode, providedCode } from '../../shared/practice.ts'
import type { Source } from '../../shared/coding'

interface CachedStarter {
  mtimeMs: number
  code: string
  provided: string
  starter: string
}

const starterCache = new Map<string, CachedStarter>()

// Keep CLI instructions and the standalone debug harness outside the editor.
function readCode(file: string): string {
  return (
    readFileSync(file, 'utf8')
      .replace(/\r\n/g, '\n')
      .replace(
        /^# Protected exercise in Offline Coding\.[\s\S]*?^# Use the desktop Run and Submit controls for protected Python\.\n\s*/m,
        ''
      )
      .replace(/^# Run the tests from the repo root:[\s\S]*?^# Without .*?\n\s*/m, '')
      .split(/^if __name__ == ["']__main__["']:/m)[0]
      .trimEnd() + '\n'
  )
}

function loadStarter(root: string, folder: string): CachedStarter {
  const file = join(root, '.stubs', folder + '.py')
  const mtimeMs = statSync(file).mtimeMs
  const cached = starterCache.get(file)
  if (cached && cached.mtimeMs === mtimeMs) return cached
  const code = readCode(file)
  const provided = providedCode(code)
  const starter = editorCode(code, provided)
  const entry: CachedStarter = { mtimeMs, code, provided, starter }
  starterCache.set(file, entry)
  return entry
}

export function readStarter(root: string, folder: string): { code: string; provided: string } {
  const { code, provided } = loadStarter(root, folder)
  return { code, provided }
}

export function readSource(
  root: string,
  folder: string
): Pick<Source, 'initial' | 'starter' | 'provided'> {
  const { starter, provided } = loadStarter(root, folder)
  const initial = editorCode(readCode(join(root, folder, 'problem.py')), provided)
  return { initial, starter, provided }
}
