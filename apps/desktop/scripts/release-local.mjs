import { homedir } from 'node:os'
import { join } from 'node:path'
import { prepareRelease } from './local-build.mts'

const support = join(homedir(), 'Library/Application Support')
if (process.argv.length > 3) throw new Error('Usage: pnpm release:local [patch|minor|major|X.Y.Z]')
const { version, installedVersion, path } = prepareRelease({
  profile: join(support, 'Offline Coding'),
  keys: join(support, 'Offline Coding Releases'),
  installed: '/Applications/Offline Coding.app',
  request: process.argv[2],
  saveVersion: true
})
if (!installedVersion) {
  console.log('Install the first build by copying this app to Applications', path)
} else {
  console.log(
    'Prepared version ' + version + '. Open Settings → Updates and click Install and restart.'
  )
}
