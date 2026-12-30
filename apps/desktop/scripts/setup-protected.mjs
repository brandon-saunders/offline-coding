import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const resources = resolve(import.meta.dirname, '../resources')
const manifest = JSON.parse(readFileSync(join(resources, 'python-runtime.json'), 'utf8'))
const directory = join(resources, 'protected')
mkdirSync(directory, { recursive: true })
// eslint-disable-next-line @typescript-eslint/explicit-function-return-type -- Node setup script, run before the TypeScript build.
const hash = (data) => createHash('sha256').update(data).digest('hex')
try {
  for (const [name, [url, digest]] of Object.entries(manifest)) {
    const dest = join(directory, name)
    if (existsSync(dest) && hash(readFileSync(dest)) === digest) continue
    if (
      process.env.npm_config_offline === 'true' ||
      process.env.OFFLINE_CODING_SKIP_DOWNLOAD === '1'
    )
      throw new Error('Offline installation')
    const response = await fetch(url, { signal: AbortSignal.timeout(60000), credentials: 'omit' })
    if (!response.ok) throw new Error('Download failed for ' + name)
    const bytes = new Uint8Array(await response.arrayBuffer())
    if (hash(bytes) !== digest) throw new Error('Checksum failed for ' + name)
    const temp = dest + '.' + process.pid + '.download'
    try {
      writeFileSync(temp, bytes)
      renameSync(temp, dest)
    } finally {
      rmSync(temp, { force: true })
    }
  }
  console.log('Verified isolated CPython and pytest runtime.')
} catch (error) {
  console.warn(
    'Protected execution unavailable. Run pnpm setup:protected to try again.',
    error.message
  )
  if (!process.argv.includes('--optional')) process.exitCode = 1
}
