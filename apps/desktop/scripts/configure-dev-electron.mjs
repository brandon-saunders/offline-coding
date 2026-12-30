// Set the name and icon on the development bundle so macOS can apply the
// user's Dock appearance. Electron Builder handles the packaged app.
//
// Info.plist keeps "Electron" as its name on purpose. macOS shows a bundle's
// localized name only when the folder name (Electron.app) matches the name in
// Info.plist. Otherwise it treats the bundle as renamed by the user and shows
// the folder name.
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'

// Keep in sync with productName in electron-builder.yml.
const APP_NAME = 'Offline Coding'

const LSREGISTER =
  '/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister'

if (process.platform === 'darwin') {
  // require('electron') returns the path to Electron.app/Contents/MacOS/Electron.
  const executable = createRequire(import.meta.url)('electron')
  const bundle = resolve(dirname(executable), '..', '..')
  const plist = join(bundle, 'Contents', 'Info.plist')
  const resources = join(bundle, 'Contents', 'Resources')
  const strings = join(resources, 'en.lproj', 'InfoPlist.strings')
  const contents = `"CFBundleDisplayName" = "${APP_NAME}";\n"CFBundleName" = "${APP_NAME}";\n`
  const icon = join(resources, 'electron.icns')
  const artwork = readFileSync(new URL('../build/icon.icns', import.meta.url))
  const nameChanged = !existsSync(strings) || readFileSync(strings, 'utf8') !== contents
  const iconChanged = !existsSync(icon) || !readFileSync(icon).equals(artwork)

  if (nameChanged) {
    writeFileSync(strings, contents)
    execFileSync('plutil', ['-replace', 'LSHasLocalizedDisplayName', '-bool', 'true', plist])
  }
  if (iconChanged) writeFileSync(icon, artwork)

  if (nameChanged || iconChanged) {
    // Editing the bundle breaks its ad-hoc signature, so sign it again.
    execFileSync('codesign', ['--force', '--sign', '-', bundle])
    execFileSync(LSREGISTER, ['-f', bundle])
    console.log(`Updated the development bundle for ${APP_NAME}`)
  }
}
