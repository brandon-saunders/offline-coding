import { execFile } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { editorResult, newlineCount } from '../../shared/practice.ts'
import { readStarter } from './source.ts'
import type { Mode, Result } from '../../shared/coding'

export async function judge(
  root: string,
  python: string,
  runner: string,
  folder: string,
  code: string,
  mode: Mode,
  signal: AbortSignal
): Promise<Result> {
  const { provided } = readStarter(root, folder)
  const cwd = await mkdtemp(join(tmpdir(), 'offline-coding-'))
  try {
    return await new Promise<Result>((resolve, reject) => {
      const child = execFile(
        python,
        ['-B', runner, root, folder, mode],
        {
          cwd,
          signal,
          timeout: 60000,
          killSignal: 'SIGKILL',
          maxBuffer: 1024 * 1024,
          env: {
            ...process.env,
            PYTEST_DISABLE_PLUGIN_AUTOLOAD: '1',
            PYTHONIOENCODING: 'utf-8',
            PYTHONUTF8: '1',
            PYTEST_ADDOPTS: ''
          }
        },
        (error, stdout, stderr) => {
          if (error) {
            if (error.code === 'ENOENT' || stderr.includes("No module named 'pytest'")) {
              reject(
                new Error(
                  'Python or pytest is missing. Set up the practice environment and try again.'
                )
              )
              return
            }
            const status = signal.aborted
              ? 'Stopped'
              : error.killed
                ? 'Time limit exceeded'
                : 'Python exited'
            resolve({
              status,
              ms: 0,
              total: 0,
              passed: 0,
              cases: [],
              trace: stderr.slice(-2000) || undefined
            })
            return
          }
          try {
            const result = JSON.parse(stdout) as Result
            if (!result.status || !Array.isArray(result.cases)) throw new Error()
            // Native Python represents an absent source line or case note as null.
            // Keep the same optional fields as the protected runner and saved attempts.
            resolve(
              editorResult(
                {
                  ...result,
                  line: result.line ?? undefined,
                  cases: result.cases.map((item) => ({ ...item, note: item.note ?? undefined }))
                },
                newlineCount(provided)
              )
            )
          } catch {
            reject(new Error('Could not read the test result.'))
          }
        }
      )
      child.stdin?.on('error', () => {
        /* Python may exit before reading the draft. */
      })
      child.stdin?.end(provided + code)
    })
  } finally {
    await rm(cwd, { recursive: true, force: true })
  }
}
