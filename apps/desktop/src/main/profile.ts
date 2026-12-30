import { app } from 'electron'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'

// Choose the profile before any service resolves paths or requests the instance lock.
if (!app.isPackaged && !app.commandLine.hasSwitch('user-data-dir')) {
  const name = 'Offline Coding Dev'
  const profile = join(app.getPath('appData'), name)
  mkdirSync(profile, { recursive: true, mode: 0o700 })
  app.setName(name)
  app.setPath('userData', profile)
  app.setPath('sessionData', profile)
}
