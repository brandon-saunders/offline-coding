/* eslint-disable @typescript-eslint/explicit-function-return-type -- Disposable Electron integration test. */
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync, realpathSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { _electron } from 'playwright-core'
import { createRequire } from 'node:module'

const desktop = resolve(import.meta.dirname, '..')
const temp = mkdtempSync(join(tmpdir(), 'backup-ui-'))
const profile = join(temp, 'profile')
const file = join(temp, 'sample.ocbackup')
const env = { ...process.env }
for (const key of [
  'OFFLINE_CODING_LEETCODE',
  'TRACKER_DIR',
  'ELECTRON_RENDERER_URL',
  'ELECTRON_RUN_AS_NODE'
])
  delete env[key]
const auth = join(profile, 'composer/chatgpt-profile.json')
mkdirSync(join(profile, 'composer'), { recursive: true })
writeFileSync(auth, 'mock-session')
const app = await _electron.launch({
  executablePath: createRequire(import.meta.url)('electron'),
  args: [
    '--user-data-dir=' + profile,
    '--disable-background-networking',
    '--host-resolver-rules=MAP * ~NOTFOUND',
    desktop
  ],
  env
})
try {
  assert.equal(
    realpathSync(await app.evaluate(({ app }) => app.getPath('userData'))),
    realpathSync(profile)
  )
  await app.evaluate(({ dialog }, path) => {
    dialog.showOpenDialogSync = () => [path]
    dialog.showSaveDialogSync = () => path
    dialog.showMessageBoxSync = () => 0
  }, file)
  const page = await app.firstWindow()
  page.setDefaultTimeout(9000)
  const press = async (name) => page.getByRole('button', { name, exact: true }).click()
  const open = async () => {
    await page.locator('.side-footer [aria-label="Settings"]').click()
    await press('Backups')
    await page.locator('.backup-panel:enabled').waitFor()
  }
  const shot = async (name) => {
    if (process.env.SETTINGS_TEST_SHOTS)
      await page
        .locator('.settings')
        .screenshot({ path: join(process.env.SETTINGS_TEST_SHOTS, name + '.png') })
  }
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setSize(960, 620))
  await open()
  await page.getByText('Daily ·', { exact: false }).waitFor()
  await page.evaluate(() =>
    localStorage.setItem('coding.draft.project-based/03-peak-minutes', 'first')
  )
  await press('Back up now')
  await page.getByText('Backup saved on this device.').waitFor()
  await shot('backups')
  await press('Export backup')
  await page.getByText('Backup exported.').waitFor()
  await page.evaluate(() =>
    localStorage.setItem('coding.draft.project-based/03-peak-minutes', 'second')
  )
  await press('Import backup')
  await page.getByText('Personal problems', { exact: true }).waitFor()
  await shot('preview')
  await press('Restore backup…')
  await page.waitForSelector('.backup-panel:enabled')
  const draft = () =>
    page.evaluate(() => localStorage.getItem('coding.draft.project-based/03-peak-minutes'))
  assert.equal(await draft(), 'second')
  await app.evaluate(({ dialog }) => {
    dialog.showMessageBoxSync = () => 1
  })
  async function restore() {
    await Promise.all([page.waitForEvent('load'), press('Restore backup…')])
    await page.locator('.side-footer [aria-label="Settings"]').waitFor()
  }
  await restore()
  assert.equal(await draft(), 'first')
  await open()
  await page.getByRole('button', { name: /^Review Before restore/ }).click()
  await restore()
  assert.equal(await draft(), 'second')
  assert.equal(readFileSync(auth, 'utf8'), 'mock-session')
  await open()
  assert.equal(await page.getByText('Daily ·', { exact: false }).count(), 1)
  const toggle = page.locator('.backup-panel input')
  await toggle.uncheck()
  await page.waitForSelector('.backup-panel:enabled')
  await page.reload()
  await open()
  assert.equal(await toggle.isChecked(), false)
  console.log(
    'Daily, manual, export, preview, cancel, import, undo, credentials and preferences passed.'
  )
} finally {
  await app.close()
  rmSync(temp, { recursive: true, force: true })
}
